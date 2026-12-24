import { useEffect, useId, useRef, useState } from 'react';
import {
  Backpack, BookOpen, CircleAlert, FileText, KeyRound, Laptop, Package, SearchX, Search, Shirt, WalletCards,
} from 'lucide-react';
import { CLAIM_STATUS, REPORT_STATUS, TYPES } from '../lib/format';

const ICONS = {
  electronics: Laptop, wallet: WalletCards, key: KeyRound, bag: Backpack, book: BookOpen, clothing: Shirt,
  document: FileText, other: Package,
};
export const ICON_NAMES = Object.keys(ICONS);
export function CategoryIcon({ name, size = 20 }) {
  const Icon = ICONS[name] || Package;
  return <Icon size={size} aria-hidden="true" />;
}

export function Button({ variant = 'primary', busy = false, className = '', children, ...props }) {
  return (
    <button type="button" {...props} className={`button ${variant} ${className}`} disabled={busy || props.disabled}>
      {busy ? 'Please wait...' : children}
    </button>
  );
}

// A labelled input. "as" can be "textarea" or "select"; "hint" shows under it until there is an error.
export function Field({ label, error, hint, as: Input = 'input', children, className = '', ...props }) {
  const id = useId();
  const note = error || hint;
  return (
    <div className={`field ${error ? 'invalid' : ''} ${className}`}>
      <label htmlFor={id}>{label}</label>
      <Input id={id} aria-invalid={Boolean(error)} aria-describedby={note ? `${id}-note` : undefined} {...props}>{children}</Input>
      {note && <p className="note" id={`${id}-note`}>{note}</p>}
    </div>
  );
}

export function Switch({ label, hint, checked, onChange }) {
  return (
    <label className="switch">
      <span><strong>{label}</strong>{hint && <small>{hint}</small>}</span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

// One choice from a short list. options: [[value, label], ...]
export function Choice({ legend, options, value, onChange, hideLegend = false, style = 'chips' }) {
  const name = useId();
  return (
    <fieldset className={`choice ${style}`}>
      <legend className={hideLegend ? 'sr-only' : ''}>{legend}</legend>
      {options.map(([option, label]) => (
        <label key={option}>
          <input type="radio" name={name} checked={value === option} onChange={() => onChange(option)} />
          <span>{label}</span>
        </label>
      ))}
    </fieldset>
  );
}

// REP-10: calls onSearch 400 ms after typing stops.
export function SearchBox({ label, value, onSearch }) {
  const [text, setText] = useState(value);
  const latest = useRef(onSearch);
  latest.current = onSearch;
  useEffect(() => setText(value), [value]);
  useEffect(() => {
    if (text.trim() === value) return undefined;
    const timer = setTimeout(() => latest.current(text.trim()), 400);
    return () => clearTimeout(timer);
  }, [text, value]);
  return (
    <div className="search" role="search">
      <Search size={20} aria-hidden="true" />
      <input type="search" aria-label={label} placeholder={label} value={text} onChange={(e) => setText(e.target.value)} />
    </div>
  );
}

export const TypeTag = ({ type }) => <span className={`tag ${type.toLowerCase()}`}>{TYPES[type]}</span>;
export const StatusChip = ({ status }) => (
  <span className={`chip ${status.toLowerCase()}`}>{REPORT_STATUS[status] || CLAIM_STATUS[status]}</span>
);

export function Photo({ url, icon, alt = '' }) {
  return url
    ? <img className="photo" src={url} alt={alt} loading="lazy" />
    : <div className="photo empty"><CategoryIcon name={icon} size={40} /></div>;
}

export const Loading = () => <p className="state" role="status"><span className="spinner" aria-hidden="true" />Loading...</p>;

export function Empty({ title, children }) {
  return <div className="state"><SearchX size={36} aria-hidden="true" /><h2>{title}</h2><p>{children}</p></div>;
}

export function LoadError({ error, onRetry }) {
  return (
    <div className="state" role="alert">
      <CircleAlert size={36} aria-hidden="true" />
      <h2>{error.status === 404 ? 'Not available' : 'Could not load this'}</h2>
      <p>{error.message}</p>
      {error.status !== 404 && <Button variant="secondary" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

export const FormError = ({ children }) => (children ? <p className="form-error" role="alert">{children}</p> : null);

export function PagedList({ list, empty, children }) {
  if (list.error && !list.items.length) return <LoadError error={list.error} onRetry={list.reload} />;
  if (list.loading && !list.items.length) return <Loading />;
  if (!list.items.length) return empty;
  return (
    <div aria-busy={list.loading}>
      {children(list.items)}
      <FormError>{list.error?.message}</FormError>
      {list.hasMore && (
        <div className="more"><Button variant="secondary" busy={list.loading} onClick={list.loadMore}>Load more</Button></div>
      )}
    </div>
  );
}

export function Dialog({ title, onClose, children, actions }) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => { ref.current.showModal(); }, []);
  return (
    <dialog ref={ref} aria-labelledby={titleId} onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <h2 id={titleId}>{title}</h2>
      {children}
      <div className="actions">{actions}</div>
    </dialog>
  );
}

// Asks before an action. onConfirm may return a promise; its error is shown in the dialog.
export function Confirm({ title, message, confirmLabel, danger = false, onConfirm, onClose, children }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      await onConfirm();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return (
    <Dialog
      title={title}
      onClose={onClose}
      actions={(
        <>
          <Button variant="secondary" onClick={onClose}>Go back</Button>
          <Button variant={danger ? 'danger' : 'primary'} busy={busy} onClick={confirm}>{confirmLabel}</Button>
        </>
      )}
    >
      <p>{message}</p>
      {children}
      <FormError>{error}</FormError>
    </Dialog>
  );
}
