import React, { useEffect, useRef, useState } from 'react';
import api from '../api';
import { PageHead } from './ui';

const IDEAS = ['What products are low on stock?', "Summarize today's orders", 'Draft a reply to a customer asking about shipping times', 'Suggest a product description for a new oud fragrance'];

export default function Assistant() {
  const [talk, setTalk] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef(null);
  useEffect(() => { if (talk.length) end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }); }, [talk, busy]);

  const send = async e => {
    e?.preventDefault();
    const message = text.trim();
    if (!message || busy) return;
    const history = talk.filter(m => !m.bad).map(({ role, content }) => ({ role, content }));
    setTalk(t => [...t, { role: 'user', content: message }]); setText(''); setBusy(true);
    try {
      const { data } = await api.post('/ai/ask', { message, history });
      setTalk(t => [...t, { role: 'assistant', content: data.reply }]);
    } catch (x) {
      setTalk(t => [...t, { role: 'assistant', bad: true, content: x.response?.data?.error || 'The assistant could not be reached. Try again.' }]);
    } finally { setBusy(false); }
  };

  return (
    <div className="a-chat">
      <PageHead title="AI assistant" note="It can see your products, stock and orders." />
      <div className="a-talk" role="log">
        {talk.length === 0 && <div className="a-ideas"><p className="lead">What do you want to know?</p>{IDEAS.map(q => <button key={q} type="button" onClick={() => setText(q)}>{q}</button>)}</div>}
        {talk.map((m, i) => <p key={i} className={`a-say ${m.role === 'user' ? 'is-me' : ''} ${m.bad ? 'note-bad' : ''}`}>{m.content}</p>)}
        {busy && <p className="a-say muted">Thinking</p>}
        <span ref={end} />
      </div>
      <form className="a-ask" onSubmit={send}>
        <textarea rows={1} aria-label="Your question" placeholder="Ask about sales, stock or orders" value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) send(e); }} />
        <button className="btn btn-gold" disabled={busy || !text.trim()}>Send</button>
      </form>
    </div>
  );
}
