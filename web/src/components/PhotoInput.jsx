import { useEffect, useId, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { shrinkPhoto } from '../lib/photo';
import { Button } from './ui';

// photo: a new photo (Blob) or null. existingUrl: the photo already on the server.
export default function PhotoInput({ label, photo, existingUrl, error, onChange, onRemove }) {
  const id = useId();
  const [preview, setPreview] = useState(null);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!photo) return setPreview(null);
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const choose = async (event) => {
    const [file] = event.target.files;
    event.target.value = ''; // choosing the same file again still counts as a change
    if (!file) return;
    setBusy(true);
    setProblem('');
    try {
      onChange(await shrinkPhoto(file));
    } catch (err) {
      setProblem(err.message);
    } finally {
      setBusy(false);
    }
  };

  const shown = preview || existingUrl;
  const note = problem || error;
  return (
    <div className={`field photo-input ${note ? 'invalid' : ''}`}>
      <input id={id} type="file" accept="image/jpeg,image/png" className="sr-only" onChange={choose} aria-describedby={note ? `${id}-note` : undefined} />
      <label htmlFor={id}>
        {shown ? <img src={shown} alt="Selected item" /> : <ImagePlus size={32} aria-hidden="true" />}
        <span>{busy ? 'Preparing photo...' : shown ? 'Change photo' : label}</span>
      </label>
      {shown && onRemove && <Button variant="text" onClick={onRemove}>Remove photo</Button>}
      {note && <p className="note" id={`${id}-note`}>{note}</p>}
    </div>
  );
}
