import { useEffect, useRef, useState } from 'react';
import { Button, Dialog, FormError } from './ui';

const PROBLEMS = {
  NotAllowedError: 'The browser may not use the camera. Allow it in the address bar, or choose a photo instead.',
  NotFoundError: 'No camera was found on this device. Choose a photo instead.',
  NotReadableError: 'Another app is using the camera. Close it and try again.',
};

// FILE-6: takes a photo with the phone or laptop camera. onPhoto gets the picture as a Blob.
export default function CameraDialog({ onPhoto, onClose }) {
  const video = useRef(null);
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    let stream;
    let closed = false;
    const stop = () => stream?.getTracks().forEach((track) => track.stop());
    const start = async () => {
      try {
        // The back camera of a phone; a laptop uses the camera it has.
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
        });
        if (closed) stop();
        else video.current.srcObject = stream;
      } catch (err) {
        if (!closed) setProblem(PROBLEMS[err.name] || 'The camera could not be opened. Choose a photo instead.');
      }
    };
    start();
    return () => {
      closed = true;
      stop();
    };
  }, []);

  const take = () => {
    const canvas = document.createElement('canvas');
    canvas.width = video.current.videoWidth;
    canvas.height = video.current.videoHeight;
    canvas.getContext('2d').drawImage(video.current, 0, 0);
    canvas.toBlob((blob) => (blob ? onPhoto(blob) : setProblem('The photo could not be taken. Try again.')), 'image/jpeg', 0.92);
  };

  return (
    <Dialog
      title="Take a photo"
      onClose={onClose}
      actions={(
        <>
          <Button variant="secondary" onClick={onClose}>Go back</Button>
          <Button disabled={!ready} onClick={take}>Take photo</Button>
        </>
      )}
    >
      {!problem && <video ref={video} className="camera" autoPlay playsInline muted aria-label="Camera picture" onLoadedData={() => setReady(true)} />}
      <FormError>{problem}</FormError>
    </Dialog>
  );
}
