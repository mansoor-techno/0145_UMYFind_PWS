import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useLoad, usePagedList, useTitle } from '../lib/hooks';
import { REPORT_STATUS, plural } from '../lib/format';
import { Button, Choice, Empty, Field, PagedList, SearchBox } from '../components/ui';
import ReportCard from '../components/ReportCard';

const TYPE_OPTIONS = [['', 'All'], ['LOST', 'Lost'], ['FOUND', 'Found']];
const FILTERS = ['status', 'categoryId', 'from', 'to'];

// Filters live in the address, so a search can be shared and survives going back.
function useFilters() {
  const [params, setParams] = useSearchParams();
  const get = (name) => params.get(name) || '';
  const set = (changes) => setParams((current) => {
    const next = new URLSearchParams(current);
    Object.entries(changes).forEach(([name, value]) => (value ? next.set(name, value) : next.delete(name)));
    return next;
  }, { replace: true });
  return { get, set, all: Object.fromEntries(params) };
}

function FilterPanel({ filters }) {
  const { data } = useLoad('/api/categories');
  const change = (name) => (e) => filters.set({ [name]: e.target.value });
  return (
    <div className="filters card">
      <Field as="select" label="Category" value={filters.get('categoryId')} onChange={change('categoryId')}>
        <option value="">Any category</option>
        {data?.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </Field>
      <Field as="select" label="Status" value={filters.get('status')} onChange={change('status')}>
        <option value="">Any status</option>
        {Object.entries(REPORT_STATUS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </Field>
      <Field label="From" type="date" value={filters.get('from')} onChange={change('from')} />
      <Field label="To" type="date" value={filters.get('to')} onChange={change('to')} />
      <Button variant="text" onClick={() => filters.set(Object.fromEntries(FILTERS.map((f) => [f, ''])))}>Clear filters</Button>
    </div>
  );
}

function ReportList({ path, searchLabel, empty, showClaims }) {
  const filters = useFilters();
  const active = FILTERS.filter((name) => filters.get(name)).length;
  const [open, setOpen] = useState(active > 0);
  const { q, type, status, categoryId, from, to } = filters.all;
  const list = usePagedList(path, 'reports', { q, type, status, categoryId, from, to });
  const isFiltered = active > 0 || q || type;
  return (
    <>
      <div className="toolbar">
        <SearchBox label={searchLabel} value={filters.get('q')} onSearch={(text) => filters.set({ q: text })} />
        <Choice legend="Type" hideLegend style="segments" options={TYPE_OPTIONS} value={filters.get('type')} onChange={(value) => filters.set({ type: value })} />
        <Button variant="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
          <SlidersHorizontal size={18} aria-hidden="true" />Filters{active > 0 && ` (${active})`}
        </Button>
      </div>
      {open && <FilterPanel filters={filters} />}
      <PagedList list={list} empty={isFiltered ? <Empty title="No matching reports">Try other words or clear the filters.</Empty> : empty}>
        {(reports) => (
          <>
            <p className="muted count">{plural(list.total, 'report')}</p>
            <div className="grid">{reports.map((r) => <ReportCard key={r.id} report={r} showClaims={showClaims} />)}</div>
          </>
        )}
      </PagedList>
    </>
  );
}

export function BrowsePage() {
  const { user } = useAuth();
  useTitle('Browse');
  return (
    <div className="page">
      <div className="hero">
        <h1>Hi {user.fullName.split(' ')[0]}, what are you looking for?</h1>
        <p>Search what others found, or report something so it can get home.</p>
      </div>
      <ReportList
        path="/api/reports"
        searchLabel="Search title, description or location"
        empty={<Empty title="No reports yet">Lost or found something? <Link to="/reports/new">Report it</Link> so others can help.</Empty>}
      />
    </div>
  );
}

export function MyReportsPage() {
  useTitle('My reports');
  return (
    <div className="page">
      <h1>My reports</h1>
      <ReportList
        path="/api/reports/mine"
        searchLabel="Search my reports"
        showClaims
        empty={<Empty title="You have not reported anything"><Link to="/reports/new">Report an item</Link> you lost or found.</Empty>}
      />
    </div>
  );
}

export function AdminReportsPage() {
  useTitle('Manage reports');
  return (
    <div className="page">
      <h1>Manage reports</h1>
      <ReportList path="/api/reports" searchLabel="Search title, description or location" showClaims empty={<Empty title="No reports yet">Reports from students appear here.</Empty>} />
    </div>
  );
}
