import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useToast } from '../lib/toast';
import { usePagedList, useTitle } from '../lib/hooks';
import { plural } from '../lib/format';
import { Button, Confirm, Empty, Field, PagedList, SearchBox } from '../components/ui';
import ReportCard from '../components/ReportCard';

function NoteDialog({ item, onClose, onSaved }) {
  const [note, setNote] = useState(item.note);
  const save = async () => {
    await api(`/api/saved-items/${item.id}`, { method: 'PUT', body: { note } });
    onSaved();
  };
  return (
    <Confirm title="Personal note" message={`Only you can see this note about ${item.report.title}.`} confirmLabel="Save note" onConfirm={save} onClose={onClose}>
      <Field as="textarea" rows={3} maxLength={200} label="Note" value={note} hint={`${note.length}/200`} onChange={(e) => setNote(e.target.value)} />
    </Confirm>
  );
}

// SAV-2 to SAV-6
export default function SavedPage() {
  const toast = useToast();
  const [q, setQ] = useState('');
  const [dialog, setDialog] = useState(null);
  const list = usePagedList('/api/saved-items', 'savedItems', { q });
  useTitle('Saved');

  const finish = (message) => {
    setDialog(null);
    list.reload();
    toast(message);
  };
  const remove = async (item) => {
    try {
      await api(`/api/saved-items/${item.id}`, { method: 'DELETE' });
      finish('Removed from saved items');
    } catch (err) {
      toast(err.message);
    }
  };
  const clear = async () => {
    await api('/api/saved-items', { method: 'DELETE' });
    finish('Saved items cleared');
  };

  return (
    <div className="page">
      <div className="row between"><h1>Saved</h1>{list.items.length > 0 && <Button variant="text danger-text" onClick={() => setDialog({ clear: true })}>Clear all</Button>}</div>
      <div className="toolbar"><SearchBox label="Search title, note or location" value={q} onSearch={setQ} /></div>
      <PagedList list={list} empty={q ? <Empty title="No matching items">Try other words.</Empty> : <Empty title="Nothing saved yet">Press Save on a report to follow it here. <Link to="/">Browse reports</Link></Empty>}>
        {(items) => (
          <>
            <p className="muted count">{plural(list.total, 'saved item')}</p>
            <div className="grid">
              {items.map((item) => (
                <ReportCard key={item.id} report={item.report}>
                  {item.note && <p className="personal-note">{item.note}</p>}
                  <div className="row card-actions">
                    <Button variant="text" onClick={() => setDialog({ item })}>{item.note ? 'Edit note' : 'Add note'}</Button>
                    <Button variant="text danger-text" onClick={() => remove(item)}>Remove</Button>
                  </div>
                </ReportCard>
              ))}
            </div>
          </>
        )}
      </PagedList>
      {dialog?.item && <NoteDialog item={dialog.item} onClose={() => setDialog(null)} onSaved={() => finish('Note saved')} />}
      {dialog?.clear && <Confirm danger title="Clear all saved items?" message="Every saved item and its note will be removed." confirmLabel="Clear all" onConfirm={clear} onClose={() => setDialog(null)} />}
    </div>
  );
}
