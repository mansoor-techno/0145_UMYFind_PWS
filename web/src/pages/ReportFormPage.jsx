import { useCallback, useEffect, useRef, useState } from 'react';
import { useBlocker, useNavigate, useParams } from 'react-router-dom';
import { api, toFormData } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { useForm, useLoad, useTitle } from '../lib/hooks';
import { clearDraft, readDraft, saveDraft } from '../lib/draft';
import { today } from '../lib/format';
import { Button, Choice, Dialog, Field, FormError, Loading, LoadError, Switch } from '../components/ui';
import PhotoInput from '../components/PhotoInput';
import AiFill from '../components/AiFill';

const EMPTY = {
  type: 'LOST', title: '', categoryId: '', attributes: {}, description: '', location: '', eventDate: '',
  storageLocation: '', showContact: false,
};
const fromReport = (report) => ({
  type: report.type,
  title: report.title,
  categoryId: String(report.category.id),
  attributes: report.attributes,
  description: report.description || '',
  location: report.location,
  eventDate: report.eventDate,
  storageLocation: report.storageLocation || '',
  showContact: report.showContact,
});

// Loads what the form needs, then shows it: categories, and the report or the saved draft.
export default function ReportFormPage() {
  const { id } = useParams();
  const { user } = useAuth();
  useTitle(id ? 'Edit report' : 'Report an item');
  const categories = useLoad('/api/categories');
  const existing = useLoad(id ? `/api/reports/${id}` : null);
  const [draft, setDraft] = useState(undefined);

  useEffect(() => {
    if (id) setDraft(null);
    else readDraft(user.id).then(setDraft);
  }, [id, user.id]);

  const error = categories.error || existing.error;
  if (error) return <div className="page"><LoadError error={error} onRetry={() => { categories.reload(); existing.reload(); }} /></div>;
  if (!categories.data || draft === undefined || (id && !existing.data)) return <div className="page"><Loading /></div>;
  return <ReportForm key={id || 'new'} categories={categories.data.categories} report={existing.data?.report} draft={draft} />;
}

function ReportForm({ categories, report, draft }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [start] = useState(() => (report ? fromReport(report) : { ...EMPTY, eventDate: today() }));
  const form = useForm(draft ? { ...start, ...draft.values } : start);
  const [photo, setPhoto] = useState(draft?.photo || null);
  const { values, errors, set } = form;
  const isFound = values.type === 'FOUND';
  const category = categories.find((c) => String(c.id) === values.categoryId);

  // FILE-2: leaving with unsaved input offers to keep it.
  const leaving = useRef(false);
  const isDirty = Boolean(photo) || JSON.stringify(values) !== JSON.stringify(start);
  const blocker = useBlocker(useCallback(() => isDirty && !leaving.current, [isDirty]));
  useEffect(() => {
    if (!isDirty) return undefined;
    const warn = (event) => { if (!leaving.current) event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);

  // AI-2: fills empty fields and earlier AI text. What the student typed stays.
  const lastSuggestion = useRef({ attributes: {} });
  const applySuggestion = (suggestion) => {
    const next = { ...suggestion, categoryId: suggestion.categoryId ? String(suggestion.categoryId) : '' };
    const last = lastSuggestion.current;
    lastSuggestion.current = next;
    const pick = (current, before, after) => (!current || current === before ? after || '' : current);
    form.setValues((v) => {
      const categoryId = pick(v.categoryId, last.categoryId, next.categoryId);
      const attributes = { ...v.attributes };
      const suggested = categoryId === next.categoryId ? next.attributes : {};
      new Set([...Object.keys(last.attributes), ...Object.keys(suggested)]).forEach((key) => {
        attributes[key] = pick(attributes[key], last.attributes[key], suggested[key]);
      });
      return {
        ...v,
        categoryId,
        attributes,
        title: pick(v.title, last.title, next.title),
        description: pick(v.description, last.description, next.description),
      };
    });
    form.setErrors({});
  };

  const submit = async ({ attributes, ...fields }) => {
    const body = toFormData({ ...fields, attributes: JSON.stringify(attributes) }, photo);
    const saved = await api(report ? `/api/reports/${report.id}` : '/api/reports', { method: report ? 'PUT' : 'POST', body });
    if (!report) clearDraft(user.id);
    leaving.current = true;
    toast(report ? 'Changes saved' : 'Report posted');
    navigate(`/reports/${saved.report.id}`, { replace: true });
  };

  const keepDraft = async () => {
    toast((await saveDraft(user.id, values, photo)) ? 'Draft saved in this browser' : 'The draft could not be saved in this browser');
    blocker.proceed?.();
  };
  const discard = () => {
    if (!report) clearDraft(user.id);
    blocker.proceed();
  };

  return (
    <div className="page narrow">
      <h1>{report ? 'Edit report' : 'Report an item'}</h1>
      {draft && <p className="notice" role="status">Your draft was restored.</p>}
      <form noValidate className="stack" onSubmit={form.submit(submit)}>
        <Choice legend="What happened?" style="segments wide" options={[['LOST', 'I lost something'], ['FOUND', 'I found something']]} value={values.type} onChange={(v) => set('type', v)} />
        <PhotoInput label={isFound ? 'Add a photo (required)' : 'Add a photo (optional)'} photo={photo} existingUrl={report?.photoUrl} error={errors.photo} onChange={setPhoto} onRemove={photo ? () => setPhoto(null) : undefined} />
        {photo && <AiFill photo={photo} onSuggestion={applySuggestion} />}
        <Field label="Title" placeholder="Black leather wallet" maxLength={100} {...form.bind('title')} />
        <Field as="select" label="Category" {...form.bind('categoryId')}>
          <option value="">Choose a category</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Field>
        {category?.customFields.map((f) => (
          <Field
            key={f.key}
            label={f.required ? f.label : `${f.label} (optional)`}
            inputMode={f.type === 'number' ? 'decimal' : undefined}
            maxLength={100}
            value={values.attributes[f.key] || ''}
            error={errors[`attributes.${f.key}`]}
            onChange={(e) => set('attributes', { ...values.attributes, [f.key]: e.target.value })}
          />
        ))}
        <Field as="textarea" rows={4} label="Description (optional)" maxLength={500} hint={`${values.description.length}/500`} {...form.bind('description')} />
        <Field label={isFound ? 'Where did you find it?' : 'Where did you lose it?'} maxLength={150} {...form.bind('location')} />
        <Field label={isFound ? 'Date found' : 'Date lost'} type="date" max={today()} {...form.bind('eventDate')} />
        {isFound && <Field label="Where is it kept now?" placeholder="Security post, AR Fachruddin" maxLength={150} {...form.bind('storageLocation')} />}
        <Switch label="Show my phone number" hint="Other students can contact you directly" checked={values.showContact} onChange={(v) => set('showContact', v)} />
        <FormError>{form.message}</FormError>
        <div className="row wrap">
          <Button type="submit" busy={form.busy}>{report ? 'Save changes' : 'Post report'}</Button>
          {!report && <Button variant="text" disabled={!isDirty} onClick={keepDraft}>Save as draft</Button>}
        </div>
      </form>

      {blocker.state === 'blocked' && (
        <Dialog
          title="Leave this form?"
          onClose={() => blocker.reset()}
          actions={(
            <>
              <Button variant="text" onClick={() => blocker.reset()}>Keep editing</Button>
              <Button variant="secondary" onClick={discard}>Discard</Button>
              {!report && <Button onClick={keepDraft}>Save draft</Button>}
            </>
          )}
        >
          <p>{report ? 'Your changes are not saved.' : 'Save a draft to finish this report later in this browser.'}</p>
        </Dialog>
      )}
    </div>
  );
}
