import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, toFormData } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { useForm, useLoad, usePagedList, useTitle } from '../lib/hooks';
import { CLAIM_STATUS, formatDay, formatTime, plural } from '../lib/format';
import {
  Button, Choice, Confirm, Empty, Field, FormError, Loading, LoadError, PagedList, Photo, SearchBox, StatusChip,
} from '../components/ui';
import PhotoInput from '../components/PhotoInput';
import { Details } from './ReportDetailPage';

const STATUS_OPTIONS = [['', 'All'], ...Object.entries(CLAIM_STATUS)];

function ClaimList({ path, searchLabel, showStudent, empty }) {
  const [params, setParams] = useSearchParams();
  const get = (name) => params.get(name) || '';
  const set = (name, value) => setParams((current) => {
    const next = new URLSearchParams(current);
    if (value) next.set(name, value); else next.delete(name);
    return next;
  }, { replace: true });
  const list = usePagedList(path, 'claims', { q: get('q'), status: get('status'), reportId: get('reportId') });
  return (
    <>
      <div className="toolbar">
        <SearchBox label={searchLabel} value={get('q')} onSearch={(text) => set('q', text)} />
        <Choice legend="Status" hideLegend style="segments" options={STATUS_OPTIONS} value={get('status')} onChange={(v) => set('status', v)} />
      </div>
      {get('reportId') && (
        <p className="notice row between">Showing claims for one report.<Button variant="text" onClick={() => set('reportId', '')}>Show all</Button></p>
      )}
      <PagedList list={list} empty={get('q') || get('status') ? <Empty title="No matching claims">Try other words or another status.</Empty> : empty}>
        {(claims) => (
          <>
            <p className="muted count">{plural(list.total, 'claim')}</p>
            <ul className="rows card">
              {claims.map((claim) => (
                <li key={claim.id}>
                  <div className="thumb"><Photo url={claim.report.photoUrl} icon={claim.report.categoryIcon} /></div>
                  <div className="grow">
                    <h3><Link to={`/claims/${claim.id}`}>{claim.report.title}</Link></h3>
                    <p className="muted">{showStudent && `${claim.claimant.fullName}, ${claim.claimant.nim}. `}Submitted {formatDay(claim.createdAt)}</p>
                  </div>
                  <StatusChip status={claim.status} />
                </li>
              ))}
            </ul>
          </>
        )}
      </PagedList>
    </>
  );
}

export function MyClaimsPage() {
  useTitle('My claims');
  return (
    <div className="page">
      <h1>My claims</h1>
      <ClaimList path="/api/claims/mine" searchLabel="Search by report title" empty={<Empty title="No claims yet">When you claim a found item with &quot;This is mine&quot;, it appears here.</Empty>} />
    </div>
  );
}

export function AdminClaimsPage() {
  useTitle('Review claims');
  return (
    <div className="page">
      <h1>Review claims</h1>
      <ClaimList path="/api/claims" searchLabel="Student name, NIM or report title" showStudent empty={<Empty title="No claims yet">Claims from students appear here.</Empty>} />
    </div>
  );
}

function ReviewDialog({ claim, decision, onClose, onDone }) {
  const [note, setNote] = useState('');
  const approve = decision === 'APPROVED';
  const review = async () => {
    if (!approve && !note.trim()) throw new Error('Write why the claim is rejected');
    onDone(await api(`/api/claims/${claim.id}/review`, { method: 'PATCH', body: { decision, note } }));
  };
  return (
    <Confirm
      danger={!approve}
      title={approve ? 'Approve this claim?' : 'Reject this claim?'}
      message={approve ? 'The report becomes Claimed, and other pending claims on it are rejected.' : 'The student will see your note.'}
      confirmLabel={approve ? 'Approve' : 'Reject'}
      onConfirm={review}
      onClose={onClose}
    >
      <Field as="textarea" rows={3} maxLength={255} label={approve ? 'Note (optional)' : 'Reason for rejecting'} value={note} hint={`${note.length}/255`} onChange={(e) => setNote(e.target.value)} />
    </Confirm>
  );
}

export function ClaimDetailPage() {
  const { id } = useParams();
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const { data, error, reload, setData } = useLoad(`/api/claims/${id}`);
  const [dialog, setDialog] = useState(null);
  useTitle('Claim');

  if (error) return <div className="page"><LoadError error={error} onRetry={reload} /></div>;
  if (!data) return <div className="page"><Loading /></div>;
  const { claim } = data;
  const isPending = claim.status === 'PENDING';

  const cancel = async () => {
    await api(`/api/claims/${id}`, { method: 'DELETE' });
    toast('Claim cancelled');
    navigate('/my-claims', { replace: true });
  };

  return (
    <div className="page narrow stack">
      <header className="stack small">
        <StatusChip status={claim.status} />
        <h1>Claim for {claim.report.title}</h1>
        {isPending && !isAdmin && <p className="muted">An admin will compare your proof with the item. You can edit or cancel the claim until then.</p>}
      </header>

      {claim.status === 'APPROVED' && claim.pickupLocation && (
        <section className="notice strong">
          <h2>{isAdmin ? 'Handover' : 'Collect your item'}</h2>
          <p>{isAdmin
            ? `The item is kept at ${claim.pickupLocation}. Mark the report as returned after the handover.`
            : `Your claim was approved. Go to ${claim.pickupLocation} and bring your student ID card (KTM).`}</p>
        </section>
      )}
      {!isPending && (
        <section className="card pad stack small">
          <h2>Admin review</h2>
          <p>{claim.adminNote || 'No note was added.'}</p>
          <p className="muted">{[claim.reviewerName, formatTime(claim.reviewedAt)].filter(Boolean).join(', ')}</p>
        </section>
      )}

      <section className="card pad claim-item">
        <div className="thumb large"><Photo url={claim.report.photoUrl} icon={claim.report.categoryIcon} alt={`Photo of ${claim.report.title}`} /></div>
        <div className="stack small">
          <h2>Item</h2>
          <p>{claim.report.categoryName}, found at {claim.report.location} on {formatDay(claim.report.eventDate)}</p>
          <Link to={`/reports/${claim.report.id}`}>View report</Link>
        </div>
      </section>

      <section className="card pad stack small">
        <h2>{isAdmin ? "Claimant's proof" : 'Your proof'}</h2>
        <p className="prose">{claim.proofDescription}</p>
        {claim.proofPhotoUrl && <img className="proof" src={claim.proofPhotoUrl} alt="Proof of ownership" />}
        <Details rows={[
          ['Student', isAdmin && `${claim.claimant.fullName}, ${claim.claimant.nim}`],
          ['Contact phone', claim.contactPhone],
          ['Submitted', formatTime(claim.createdAt)],
          ['Last updated', formatTime(claim.updatedAt)],
        ]} />
      </section>

      {isPending && (
        <div className="row wrap">
          {isAdmin ? (
            <>
              <Button onClick={() => setDialog('APPROVED')}>Approve</Button>
              <Button variant="secondary" onClick={() => setDialog('REJECTED')}>Reject</Button>
            </>
          ) : (
            <>
              <Link className="button secondary" to={`/claims/${id}/edit`}>Edit claim</Link>
              <Button variant="text danger-text" onClick={() => setDialog('cancel')}>Cancel claim</Button>
            </>
          )}
        </div>
      )}

      {dialog === 'cancel' && (
        <Confirm danger title="Cancel this claim?" message="Your claim and its proof will be deleted. You can claim again while the item is open." confirmLabel="Cancel claim" onConfirm={cancel} onClose={() => setDialog(null)} />
      )}
      {dialog && dialog !== 'cancel' && (
        <ReviewDialog
          claim={claim}
          decision={dialog}
          onClose={() => setDialog(null)}
          onDone={(next) => {
            setData(next);
            setDialog(null);
            toast(next.claim.status === 'APPROVED' ? 'Claim approved' : 'Claim rejected');
          }}
        />
      )}
    </div>
  );
}

// "This is mine" on a report, or editing a pending claim.
export function NewClaimPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, error, reload } = useLoad(`/api/reports/${id}`);
  useTitle('Claim this item');
  if (error) return <div className="page"><LoadError error={error} onRetry={reload} /></div>;
  if (!data) return <div className="page"><Loading /></div>;
  const { report } = data;
  if (report.type !== 'FOUND' || report.status !== 'OPEN' || report.isOwner) return <Navigate to={`/reports/${id}`} replace />;
  return (
    <ClaimForm
      title="Claim this item"
      report={{ ...report, categoryIcon: report.category.icon }}
      start={{ proofDescription: '', contactPhone: user.phone || '' }}
      path={`/api/reports/${id}/claims`}
      method="POST"
    />
  );
}

export function EditClaimPage() {
  const { id } = useParams();
  const { data, error, reload } = useLoad(`/api/claims/${id}`);
  useTitle('Edit claim');
  if (error) return <div className="page"><LoadError error={error} onRetry={reload} /></div>;
  if (!data) return <div className="page"><Loading /></div>;
  const { claim } = data;
  if (claim.status !== 'PENDING') return <Navigate to={`/claims/${id}`} replace />;
  return (
    <ClaimForm
      title="Edit claim"
      report={claim.report}
      start={{ proofDescription: claim.proofDescription, contactPhone: claim.contactPhone }}
      existingPhotoUrl={claim.proofPhotoUrl}
      path={`/api/claims/${id}`}
      method="PUT"
    />
  );
}

function ClaimForm({ title, report, start, existingPhotoUrl, path, method }) {
  const navigate = useNavigate();
  const toast = useToast();
  const form = useForm(start);
  const [photo, setPhoto] = useState(null);
  const [keepsPhoto, setKeepsPhoto] = useState(true);

  const submit = async (values) => {
    const fields = existingPhotoUrl && !keepsPhoto ? { ...values, removePhoto: true } : values;
    const { claim } = await api(path, { method, body: toFormData(fields, photo) });
    toast(method === 'POST' ? 'Claim submitted' : 'Claim updated');
    navigate(`/claims/${claim.id}`, { replace: true });
  };
  const check = (v) => (v.proofDescription.trim().length < 20
    ? { proofDescription: 'Describe your proof in at least 20 characters' } : {});
  const existing = keepsPhoto ? existingPhotoUrl : null;

  return (
    <div className="page narrow stack">
      <h1>{title}</h1>
      <div className="card pad claim-item">
        <div className="thumb"><Photo url={report.photoUrl} icon={report.categoryIcon} /></div>
        <div><h2>{report.title}</h2><p className="muted">Found at {report.location}</p></div>
      </div>
      <form noValidate className="stack" onSubmit={form.submit(submit, check)}>
        <Field
          as="textarea" rows={5} maxLength={500} label="How can you prove it is yours?"
          placeholder="Describe what only the owner knows: what is inside, scratches, stickers"
          hint={`${form.values.proofDescription.length}/500, at least 20`} {...form.bind('proofDescription')}
        />
        <PhotoInput
          label="Add a proof photo (optional)" photo={photo} existingUrl={existing} error={form.errors.photo} onChange={setPhoto}
          onRemove={() => { setPhoto(null); if (!photo) setKeepsPhoto(false); }}
        />
        <Field label="Contact phone" type="tel" hint="The admin may call you to check your claim" {...form.bind('contactPhone')} />
        <FormError>{form.message}</FormError>
        <div className="row"><Button type="submit" busy={form.busy}>{method === 'POST' ? 'Submit claim' : 'Save changes'}</Button><Button variant="text" onClick={() => navigate(-1)}>Go back</Button></div>
      </form>
    </div>
  );
}
