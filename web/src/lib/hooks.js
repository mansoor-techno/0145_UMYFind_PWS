import { useCallback, useEffect, useRef, useState } from 'react';
import { api, toQuery } from './api';

// Loads one thing: { data, error, reload, setData }
export function useLoad(path) {
  const [state, setState] = useState({ data: null, error: null, path });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!path) return undefined;
    const controller = new AbortController();
    setState((s) => (s.path === path ? { ...s, error: null } : { data: null, error: null, path }));
    api(path, { signal: controller.signal })
      .then((data) => setState({ data, error: null, path }))
      .catch((error) => { if (error.name !== 'AbortError') setState({ data: null, error, path }); });
    return () => controller.abort();
  }, [path, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const setData = useCallback((data) => setState((s) => ({ ...s, data })), []);
  const current = state.path === path ? state : { data: null, error: null };
  return { data: current.data, error: current.error, reload, setData };
}

// Loads a list page by page. "key" is the list's name in the response, such as "reports".
export function usePagedList(path, key, params = {}) {
  const query = toQuery(params);
  const request = useRef(null);
  const [state, setState] = useState({ items: [], page: 0, total: 0, hasMore: false, loading: true, error: null });

  const load = useCallback(async (page) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const separator = query ? '&' : '?';
      const data = await api(`${path}${query}${separator}page=${page}`, { signal: controller.signal });
      setState((s) => {
        // A new item may have pushed old ones to the next page: show each only once.
        const known = new Set(page === 1 ? [] : s.items.map((item) => item.id));
        const items = [...(page === 1 ? [] : s.items), ...data[key].filter((item) => !known.has(item.id))];
        return { items, page, total: data.total, hasMore: data.hasMore, loading: false, error: null };
      });
    } catch (error) {
      if (error.name !== 'AbortError') setState((s) => ({ ...s, items: page === 1 ? [] : s.items, loading: false, error }));
    }
  }, [path, key, query]);

  useEffect(() => {
    load(1);
    return () => request.current?.abort();
  }, [load]);

  return { ...state, reload: () => load(1), loadMore: () => load(state.page + 1) };
}

export function useTitle(title) {
  useEffect(() => { document.title = title ? `${title} | UMYFind` : 'UMYFind'; }, [title]);
}

// Form values, field errors and submit handling shared by every form.
export function useForm(initial) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors(({ [name]: _, ...rest }) => rest);
  };

  // Props for a text input: <Field {...form.bind('email')} />
  const bind = (name) => ({
    name, value: values[name] ?? '', error: errors[name], onChange: (e) => set(name, e.target.value),
  });

  const submit = (work, check) => async (event) => {
    event.preventDefault();
    if (busy) return;
    const found = check ? check(values) : {};
    setErrors(found);
    setMessage('');
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await work(values);
    } catch (err) {
      setErrors(err.fields || {});
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  };

  return { values, setValues, errors, setErrors, message, busy, set, bind, submit };
}
