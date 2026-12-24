import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Plus, Trash2, X } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { useForm, useLoad, usePagedList, useTitle } from '../lib/hooks';
import { formatDay, plural } from '../lib/format';
import {
  Button, CategoryIcon, Choice, Confirm, Empty, Field, FormError, ICON_NAMES, Loading, LoadError, PagedList, Photo,
  SearchBox, StatusChip, Switch, TypeTag,
} from '../components/ui';

// DSH-1, DSH-2
export function DashboardPage() {
  const { user } = useAuth();
  const { data, error, reload } = useLoad('/api/admin/stats');
  useTitle('Dashboard');
  if (error) return <div className="page"><LoadError error={error} onRetry={reload} /></div>;
  if (!data) return <div className="page"><Loading /></div>;
  const tiles = [
    ['Open lost', data.openLost, '/admin/reports?type=LOST&status=OPEN'],
    ['Open found', data.openFound, '/admin/reports?type=FOUND&status=OPEN'],
    ['Returned this month', data.returnedThisMonth, '/admin/reports?status=RETURNED'],
    ['All reports', data.totalReports, '/admin/reports'],
    ['Students', data.totalStudents, '/admin/users'],
  ];
  return (
    <div className="page stack">
      <h1>Welcome, {user.fullName}</h1>
      <Link className="hero pending" to="/admin/claims?status=PENDING">
        <strong>{data.pendingClaims}</strong>
        <span>{data.pendingClaims === 0 ? 'No claims are waiting for review' : `${data.pendingClaims === 1 ? 'claim is' : 'claims are'} waiting for your review`}</span>
      </Link>
      <ul className="tiles">
        {tiles.map(([label, value, to]) => <li key={label}><Link className="card" to={to}><strong>{value}</strong><span>{label}</span></Link></li>)}
      </ul>
      <section className="stack small">
        <h2>Newest reports</h2>
        {data.newestReports.length === 0 ? <p className="muted">No reports yet.</p> : (
          <ul className="rows card">
            {data.newestReports.map((r) => (
              <li key={r.id}>
                <div className="thumb"><Photo url={r.photoUrl} icon={r.category.icon} /></div>
                <div className="grow"><h3><Link to={`/reports/${r.id}`}>{r.title}</Link></h3><p className="muted">{r.reporter.fullName}, {formatDay(r.createdAt)}</p></div>
                <TypeTag type={r.type} /><StatusChip status={r.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

// CAT-2, CAT-5
export function CategoriesPage() {
  const [q, setQ] = useState('');
  const { data, error, reload } = useLoad(`/api/categories${q ? `?q=${encodeURIComponent(q)}` : ''}`);
  useTitle('Categories');
  return (
    <div className="page">
      <div className="row between"><h1>Categories</h1><Link className="button" to="/admin/categories/new"><Plus size={18} aria-hidden="true" />New category</Link></div>
      <div className="toolbar"><SearchBox label="Search categories" value={q} onSearch={setQ} /></div>
      {error && <LoadError error={error} onRetry={reload} />}
      {!error && !data && <Loading />}
      {data?.categories.length === 0 && <Empty title="No categories found">Try a different name.</Empty>}
      {data?.categories.length > 0 && (
        <ul className="rows card">
          {data.categories.map((c) => (
            <li key={c.id}>
              <span className="icon-box"><CategoryIcon name={c.icon} /></span>
              <div className="grow"><h3><Link to={`/admin/categories/${c.id}`}>{c.name}</Link></h3><p className="muted">{plural(c.customFields.length, 'extra field')}, {plural(c.reportCount, 'report')}</p></div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const NEW_CATEGORY = { name: '', icon: 'other', customFields: [], reportCount: 0 };

export function CategoryFormPage() {
  const { id } = useParams();
  const { data, error, reload } = useLoad(id ? `/api/categories/${id}` : null);
  useTitle(id ? 'Edit category' : 'New category');
  if (error) return <div className="page"><LoadError error={error} onRetry={reload} /></div>;
  if (id && !data) return <div className="page"><Loading /></div>;
  return <CategoryForm category={data?.category || NEW_CATEGORY} />;
}

// CAT-1, CAT-3, CAT-4
function CategoryForm({ category }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [deleting, setDeleting] = useState(false);
  // uid keeps each row's input stable while rows are added and removed
  const [nextUid, setNextUid] = useState(category.customFields.length);
  const form = useForm({
    name: category.name, icon: category.icon, customFields: category.customFields.map((f, uid) => ({ ...f, uid })),
  });
  const fields = form.values.customFields;
  const setField = (index, changes) => form.set('customFields', fields.map((f, i) => (i === index ? { ...f, ...changes } : f)));
  const addField = () => {
    form.set('customFields', [...fields, { uid: nextUid, label: '', type: 'text', required: false }]);
    setNextUid(nextUid + 1);
  };

  const finish = (message) => {
    toast(message);
    navigate('/admin/categories', { replace: true });
  };
  const save = async (values) => {
    await api(category.id ? `/api/categories/${category.id}` : '/api/categories', { method: category.id ? 'PUT' : 'POST', body: values });
    finish(category.id ? 'Category updated' : 'Category created');
  };
  const remove = async () => {
    await api(`/api/categories/${category.id}`, { method: 'DELETE' });
    finish('Category deleted');
  };

  return (
    <div className="page narrow">
      <h1>{category.id ? 'Edit category' : 'New category'}</h1>
      <form noValidate className="stack" onSubmit={form.submit(save)}>
        <Field label="Category name" maxLength={40} {...form.bind('name')} />
        <Choice legend="Icon" value={form.values.icon} onChange={(v) => form.set('icon', v)} options={ICON_NAMES.map((name) => [name, <span className="row" key={name}><CategoryIcon name={name} size={18} />{name[0].toUpperCase() + name.slice(1)}</span>])} />
        <section className="stack small">
          <h2>Extra form fields ({fields.length}/5)</h2>
          <p className="muted">Students fill these in when they report an item in this category.</p>
          {fields.map((field, i) => (
            <div className="card pad custom-field" key={field.uid}>
              <Field label="Label" maxLength={40} value={field.label} error={form.errors[`customFields[${i}].label`]} onChange={(e) => setField(i, { label: e.target.value })} />
              <Field as="select" label="Type" value={field.type} onChange={(e) => setField(i, { type: e.target.value })}><option value="text">Text</option><option value="number">Number</option></Field>
              <Switch label="Required" checked={field.required} onChange={(v) => setField(i, { required: v })} />
              <Button variant="text" aria-label={`Remove field ${field.label || i + 1}`} onClick={() => form.set('customFields', fields.filter((_, x) => x !== i))}><X size={20} /></Button>
            </div>
          ))}
          <div><Button variant="secondary" disabled={fields.length >= 5} onClick={addField}><Plus size={18} aria-hidden="true" />Add field</Button></div>
        </section>
        {category.reportCount > 0 && <p className="notice">{plural(category.reportCount, 'report uses', 'reports use')} this category, so it cannot be deleted. Existing reports keep their values.</p>}
        <FormError>{form.message}</FormError>
        <div className="row wrap">
          <Button type="submit" busy={form.busy}>{category.id ? 'Save changes' : 'Create category'}</Button>
          {category.id && category.reportCount === 0 && <Button variant="text danger-text" onClick={() => setDeleting(true)}><Trash2 size={18} aria-hidden="true" />Delete</Button>}
        </div>
      </form>
      {deleting && <Confirm danger title={`Delete ${category.name}?`} message="Students will no longer be able to choose it." confirmLabel="Delete" onConfirm={remove} onClose={() => setDeleting(false)} />}
    </div>
  );
}

// USR-1, USR-5
export function UsersPage() {
  const [q, setQ] = useState('');
  const [active, setActive] = useState('');
  const list = usePagedList('/api/users', 'users', { q, active });
  useTitle('Students');
  return (
    <div className="page">
      <div className="row between"><h1>Students</h1><Link className="button" to="/admin/users/new"><Plus size={18} aria-hidden="true" />Add student</Link></div>
      <div className="toolbar">
        <SearchBox label="Name, NIM or email" value={q} onSearch={setQ} />
        <Choice legend="Account" hideLegend style="segments" options={[['', 'All'], ['true', 'Active'], ['false', 'Inactive']]} value={active} onChange={setActive} />
      </div>
      <PagedList list={list} empty={<Empty title="No students found">Try another name, NIM or email.</Empty>}>
        {(users) => (
          <>
            <p className="muted count">{plural(list.total, 'student')}</p>
            <ul className="rows card">
              {users.map((u) => (
                <li key={u.id}>
                  <div className="grow"><h3><Link to={`/admin/users/${u.id}`}>{u.fullName}</Link></h3><p className="muted">{u.nim}, {u.email}</p></div>
                  <span className="muted wide-only">{plural(u.reportCount, 'report')}, {plural(u.claimCount, 'claim')}</span>
                  <span className={`chip ${u.isActive ? 'approved' : 'closed'}`}>{u.isActive ? 'Active' : 'Inactive'}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </PagedList>
    </div>
  );
}

const NEW_STUDENT = { fullName: '', nim: '', email: '', phone: '', isActive: true, password: '' };

export function UserFormPage() {
  const { id } = useParams();
  const { data, error, reload } = useLoad(id ? `/api/users/${id}` : null);
  useTitle(id ? 'Edit student' : 'Add student');
  if (error) return <div className="page"><LoadError error={error} onRetry={reload} /></div>;
  if (id && !data) return <div className="page"><Loading /></div>;
  return <UserForm user={data?.user} />;
}

// USR-2, USR-3, USR-4
function UserForm({ user }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [deleting, setDeleting] = useState(false);
  const form = useForm(user
    ? { fullName: user.fullName, nim: user.nim, email: user.email, phone: user.phone || '', isActive: user.isActive }
    : NEW_STUDENT);
  const finish = (message) => {
    toast(message);
    navigate('/admin/users', { replace: true });
  };
  const save = async (values) => {
    await api(user ? `/api/users/${user.id}` : '/api/users', { method: user ? 'PUT' : 'POST', body: values });
    finish(user ? 'Student updated' : 'Student account created');
  };
  const remove = async () => {
    await api(`/api/users/${user.id}`, { method: 'DELETE' });
    finish('Student deleted');
  };
  const hasActivity = user && (user.reportCount > 0 || user.claimCount > 0);

  return (
    <div className="page narrow">
      <h1>{user ? 'Edit student' : 'Add student'}</h1>
      <form noValidate className="stack" onSubmit={form.submit(save)}>
        <Field label="Full name" {...form.bind('fullName')} />
        <Field label="NIM" inputMode="numeric" {...form.bind('nim')} />
        <Field label="Email" type="email" {...form.bind('email')} />
        <Field label="Phone (optional)" type="tel" {...form.bind('phone')} />
        {user
          ? <Switch label="Account active" hint={form.values.isActive ? 'The student can log in' : 'The student cannot log in'} checked={form.values.isActive} onChange={(v) => form.set('isActive', v)} />
          : <Field label="Password" type="password" autoComplete="new-password" hint="At least 8 characters, with letters and numbers" {...form.bind('password')} />}
        {hasActivity && <p className="notice">This student has {plural(user.reportCount, 'report')} and {plural(user.claimCount, 'claim')}, so the account cannot be deleted. Turn it off instead.</p>}
        <FormError>{form.message}</FormError>
        <div className="row wrap">
          <Button type="submit" busy={form.busy}>{user ? 'Save changes' : 'Create account'}</Button>
          {user && !hasActivity && <Button variant="text danger-text" onClick={() => setDeleting(true)}><Trash2 size={18} aria-hidden="true" />Delete</Button>}
        </div>
      </form>
      {deleting && <Confirm danger title="Delete this student?" message="The account will be removed permanently. This cannot be undone." confirmLabel="Delete" onConfirm={remove} onClose={() => setDeleting(false)} />}
    </div>
  );
}
