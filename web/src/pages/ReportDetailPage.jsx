import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Bookmark, BookmarkCheck, Pencil, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { useLoad, useTitle } from '../lib/hooks';
import { formatDay, formatTime } from '../lib/format';
import { Button, Confirm, Loading, LoadError, Photo, StatusChip, TypeTag } from '../components/ui';

// DSH-4: the status changes an admin may make, by current status.
const STATUS_ACTIONS = {
  OPEN: {
    next: 'CLOSED', label: 'Close report', done: 'Report closed',
    message: 'The report leaves the student feed and stops receiving claims.',
    info: 'Open. A report becomes Claimed when you approve a claim.',
  },
  CLOSED: {
    next: 'OPEN', label: 'Reopen report', done: 'Report reopened',
    message: 'The report becomes visible and can receive claims again.',
    info: 'Closed. It is not in the student feed and cannot be claimed.',
  },
  CLAIMED: {
    next: 'RETURNED', label: 'Mark as returned', done: 'Item returned',
    message: 'Confirm that the item was handed to its owner. This finishes the case.',
    info: 'Claimed. Mark it as returned after the owner collects the item.',
  },
  RETURNED: { info: 'Returned. The case is finished.' },
};

export function Details({ rows }) {
  return (
    <dl className="details">
      {rows.filter(([, value]) => value).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  );
}

function SaveButton({ reportId }) {
  const toast = useToast();
  const { data, setData } = useLoad(`/api/saved-items?reportId=${reportId}`);
  const [busy, setBusy] = useState(false);
  const saved = data?.savedItems[0];

  const toggle = async () => {
    setBusy(true);
    try {
      if (saved) {
        await api(`/api/saved-items/${saved.id}`, { method: 'DELETE' });
        setData({ savedItems: [] });
        toast('Removed from saved items');
      } else {
        const { savedItem } = await api('/api/saved-items', { method: 'POST', body: { reportId } });
        setData({ savedItems: [savedItem] });
        toast('Saved. You can add a note on the Saved page.');
      }
    } catch (err) {
      toast(err.message);
    } finally {
      setBusy(false);
    }
  };
  const Icon = saved ? BookmarkCheck : Bookmark;
  return (
    <Button variant="secondary" aria-pressed={Boolean(saved)} disabled={!data || busy} onClick={toggle}>
      <Icon size={18} aria-hidden="true" />{saved ? 'Saved' : 'Save'}
    </Button>
  );
}

export default function ReportDetailPage() {
  const { id } = useParams();
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const { data, error, reload, setData } = useLoad(`/api/reports/${id}`);
  const [dialog, setDialog] = useState(null);
  const report = data?.report;
  useTitle(report?.title || 'Report');

  if (error) return <div className="page"><LoadError error={error} onRetry={reload} /></div>;
  if (!report) return <div className="page"><Loading /></div>;

  const isLost = report.type === 'LOST';
  const canEdit = isAdmin || (report.isOwner && report.status === 'OPEN');
  const canDelete = isAdmin || (report.isOwner && report.approvedClaimCount === 0);
  const canClaim = !isAdmin && !isLost && report.status === 'OPEN' && !report.isOwner;
  const action = STATUS_ACTIONS[report.status];
  const extra = report.category.customFields.map((f) => [f.label, report.attributes[f.key]]);

  const remove = async () => {
    await api(`/api/reports/${id}`, { method: 'DELETE' });
    toast('Report deleted');
    navigate(isAdmin ? '/admin/reports' : '/my-reports', { replace: true });
  };
  const changeStatus = async () => {
    setData(await api(`/api/reports/${id}/status`, { method: 'PATCH', body: { status: action.next } }));
    setDialog(null);
    toast(action.done);
  };

  return (
    <div className="page split">
      <div className="card media-large"><Photo url={report.photoUrl} icon={report.category.icon} alt={`Photo of ${report.title}`} /></div>
      <div className="stack">
        <header className="stack small">
          <div className="row"><TypeTag type={report.type} /><StatusChip status={report.status} /></div>
          <h1>{report.title}</h1>
          {report.description && <p className="prose">{report.description}</p>}
        </header>
        <div className="row wrap">
          {canClaim && <Link className="button accent" to={`/reports/${id}/claim`}>This is mine</Link>}
          {!isAdmin && <SaveButton reportId={report.id} />}
          {canEdit && <Link className="button secondary" to={`/reports/${id}/edit`}><Pencil size={18} aria-hidden="true" />Edit</Link>}
          {canDelete && <Button variant="text danger-text" onClick={() => setDialog('delete')}><Trash2 size={18} aria-hidden="true" />Delete</Button>}
        </div>
        {report.isOwner && report.status !== 'OPEN' && !isAdmin && <p className="notice">Only open reports can be edited.</p>}

        {isAdmin && (
          <section className="card pad stack small">
            <h2>Report status</h2>
            <p className="muted">{action.info}</p>
            <div className="row wrap">
              {action.next && <Button variant="secondary" onClick={() => setDialog('status')}>{action.label}</Button>}
              {report.claimCount > 0 && <Link to={`/admin/claims?reportId=${report.id}`}>View claims ({report.claimCount})</Link>}
            </div>
          </section>
        )}

        <Details rows={[
          ['Category', report.category.name],
          [isLost ? 'Last seen at' : 'Found at', report.location],
          [isLost ? 'Date lost' : 'Date found', formatDay(report.eventDate)],
          ['Kept at', !isLost && report.storageLocation],
          ...extra,
          ['Reported by', report.isOwner ? `${report.reporter.fullName} (you)` : report.reporter.fullName],
          ['Phone', report.reporter.phone],
          ['Ownership claims', report.isOwner && !isLost && String(report.claimCount)],
          ['Posted', formatTime(report.createdAt)],
          ['Last updated', formatTime(report.updatedAt)],
        ]} />
      </div>

      {dialog === 'delete' && (
        <Confirm danger title="Delete this report?" message="The report, its photo and its claims will be removed for everyone. This cannot be undone." confirmLabel="Delete" onConfirm={remove} onClose={() => setDialog(null)} />
      )}
      {dialog === 'status' && (
        <Confirm title={`${action.label}?`} message={action.message} confirmLabel={action.label} onConfirm={changeStatus} onClose={() => setDialog(null)} />
      )}
    </div>
  );
}
