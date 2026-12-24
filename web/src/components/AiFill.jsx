import { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { api, toFormData } from '../lib/api';
import { Button } from './ui';

// AI-1 to AI-3: sends the photo to the AI helper and hands its suggestion to the form.
export default function AiFill({ photo, onSuggestion }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const request = useRef(null);

  // An answer about an earlier photo must not reach the form.
  useEffect(() => () => {
    request.current?.abort();
    setBusy(false);
    setResult(null);
  }, [photo]);

  const fill = async () => {
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setResult(null);
    try {
      const body = toFormData({}, photo);
      const { suggestion } = await api('/api/reports/suggest', { method: 'POST', body, signal: controller.signal });
      if (controller.signal.aborted) return;
      onSuggestion(suggestion);
      setResult({ text: 'Filled from your photo. Check every field before you post. Text you typed was not changed.' });
    } catch (err) {
      if (!controller.signal.aborted) setResult({ text: err.message, failed: true });
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  };

  return (
    <div className="ai-help">
      <Button variant="secondary" disabled={busy} onClick={fill}>
        <Sparkles size={18} aria-hidden="true" />{busy ? 'Looking at the photo...' : 'Fill with AI'}
      </Button>
      <p className="note">The photo is sent to Google AI. Do not use this for ID cards or documents.</p>
      <p role="status" className={result ? (result.failed ? 'form-error' : 'notice') : 'sr-only'}>{result?.text}</p>
    </div>
  );
}
