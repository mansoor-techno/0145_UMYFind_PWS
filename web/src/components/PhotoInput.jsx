import { useEffect, useId, useState } from 'react';
import { Camera, ImagePlus } from 'lucide-react';
import { shrinkPhoto } from '../lib/photo';
import CameraDialog from './CameraDialog';
import { Button } from './ui';

// photo: a new photo (Blob) or null. existingUrl: the photo already on the server.
export default function PhotoInput({ label, photo, existingUrl, error, onChange, onRemove }) {
  const id = useId();
  const [preview, setPreview] = useState(null);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [camera, setCamera] = useState(false);

  useEffect(() => {
    if (!photo) return setPreview(null);
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const prepare = async (file) => {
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

  const choose = (event) => {
    const [file] = event.target.files;
    event.target.value = ''; // choosing the same file again still counts as a change
    if (file) prepare(file);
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
      <div className="row wrap">
        <Button variant="secondary" disabled={busy} onClick={() => setCamera(true)}><Camera size={18} aria-hidden="true" />Take a photo</Button>
        {shown && onRemove && <Button variant="text" onClick={onRemove}>Remove photo</Button>}
      </div>
      {note && <p className="note" id={`${id}-note`}>{note}</p>}
      {camera && <CameraDialog onClose={() => setCamera(false)} onPhoto={(blob) => { setCamera(false); prepare(blob); }} />}
    </div>
  );
}
