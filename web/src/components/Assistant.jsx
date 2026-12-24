import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, SendHorizontal, X } from 'lucide-react';
import { api } from '../lib/api';
import { Button } from './ui';

const EXAMPLES = ['Which claims are waiting for review?', 'Show the open found items', 'How do I return an item to its owner?'];
const PAGES = { report: '/reports/', claim: '/claims/', student: '/admin/users/', category: '/admin/categories/' };

// "claim #5" becomes a link to that claim
const withLinks = (text) => text.split(/((?:report|claim|student|category) #\d+)/i).map((part, i) => {
  if (i % 2 === 0) return part;
  const [kind, id] = part.toLowerCase().split(' #');
  return <Link key={i} to={PAGES[kind] + id}>{part}</Link>;
});

function Message({ message, busy, onConfirm, onCancel }) {
  const { from, text, action, failed } = message;
  return (
    <li className={`message from-${from} ${failed ? 'failed' : ''}`}>
      <p dir="auto">{withLinks(text)}</p>
      {action && (
        <div className="proposal">
          <p>{action.message}</p>
          <div className="row wrap">
            <Button variant={action.danger ? 'danger' : 'primary'} disabled={busy} onClick={onConfirm}>{action.label}</Button>
            <Button variant="secondary" disabled={busy} onClick={onCancel}>Cancel</Button>
          </div>
        </div>
      )}
    </li>
  );
}

// AST-1 to AST-6: the admin's chat. onChanged runs after a confirmed change.
export default function Assistant({ onChanged }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef(null);
  const list = useRef(null);

  useEffect(() => { if (open) input.current.focus(); }, [open]);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [messages, busy, open]);

  // Adds messages; an older proposal can no longer be confirmed.
  const add = (...added) => setMessages((all) => [...all.map(({ action, ...message }) => message), ...added]);

  const send = async (question) => {
    if (!question.trim() || busy) return;
    const asked = { from: 'admin', text: question.trim() };
    const chat = [...messages.filter((m) => !m.failed), asked].map((m) => ({ from: m.from, text: m.text }));
    setText('');
    setBusy(true);
    add(asked);
    try {
      const { reply, action } = await api('/api/admin/assistant', { method: 'POST', body: { messages: chat } });
      add({ from: 'assistant', text: reply, action });
    } catch (err) {
      add({ from: 'assistant', text: err.message, failed: true });
      setText(question); // ready to send again
    } finally {
      setBusy(false);
    }
  };

  // AST-3: only this button changes data, through the same endpoint as the admin pages.
  const confirm = async ({ method, path, body, label }) => {
    setBusy(true);
    try {
      await api(path, { method, body: body || undefined });
      add({ from: 'assistant', text: `Done: ${label}.` });
      onChanged();
    } catch (err) {
      add({ from: 'assistant', text: `Not done: ${err.message}` });
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button type="button" className="assistant-open" onClick={() => setOpen(true)}>
        <MessageCircle size={22} aria-hidden="true" />Assistant
      </button>
    );
  }
  return (
    <section className="assistant card" aria-label="Admin assistant" onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}>
      <header className="row between">
        <h2>Assistant</h2>
        <button type="button" className="icon-button" aria-label="Close assistant" onClick={() => setOpen(false)}><X size={20} /></button>
      </header>
      <ul ref={list} role="log" aria-label="Messages">
        {messages.length === 0 && (
          <li className="stack small">
            <p>Ask about reports, claims, students and categories, or ask me to change one. You confirm every change.</p>
            {EXAMPLES.map((example) => <button key={example} type="button" className="example" onClick={() => send(example)}>{example}</button>)}
          </li>
        )}
        {messages.map((message, i) => (
          <Message
            key={i}
            message={message}
            busy={busy}
            onConfirm={() => confirm(message.action)}
            onCancel={() => add({ from: 'assistant', text: 'Cancelled. Nothing was changed.' })}
          />
        ))}
        {busy && <li className="message from-assistant" role="status"><p className="muted">One moment...</p></li>}
      </ul>
      <form onSubmit={(e) => { e.preventDefault(); send(text); }}>
        <input ref={input} aria-label="Message" placeholder="Write a message" dir="auto" maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" className="button" aria-label="Send" disabled={busy || !text.trim()}><SendHorizontal size={20} aria-hidden="true" /></button>
      </form>
      <p className="note">Google AI reads your messages, item details and student names. Do not write passwords here.</p>
    </section>
  );
}
