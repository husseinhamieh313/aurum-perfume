import React, { useState } from 'react';
import api from '../api';
import { count, day, useAdmin } from './shop';
import { Confirm, Empty, PageHead } from './ui';

export default function Messages() {
  const { messages, act } = useAdmin();
  const [leaving, setLeaving] = useState(null);
  const unread = messages.filter(m => !m.is_read).length;
  return (
    <>
      {leaving && <Confirm title="Delete this message?" action="Delete message" onClose={() => setLeaving(null)} onConfirm={() => act(() => api.delete(`/messages/${leaving.id}`), 'The message is deleted')}>{leaving.name}'s message will be gone for good.</Confirm>}
      <PageHead title="Messages" note={messages.length ? `${count(messages.length, 'message')}, ${unread} new` : undefined}>
        {unread > 0 && <button type="button" className="btn" onClick={() => act(() => api.put('/messages/read-all'), 'All messages are marked as read')}>Mark all as read</button>}
      </PageHead>
      {messages.length === 0 ? <Empty title="No messages yet">What customers write on the contact page arrives here.</Empty> : (
        <ul className="a-list a-letters">
          {messages.map(m => (
            <li key={m.id} className={m.is_read ? '' : 'is-new'}>
              <div className="a-two-line"><b>{m.name}</b><small>{m.email}</small><small>{day(m.created)}</small></div>
              <div className="a-letter">
                <h2>{m.subject || 'No subject'}</h2>
                <p>{m.message}</p>
                <div className="row">
                  {m.email && <a className="btn" href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject || 'Your message to AURUM'}`)}`}>Reply by email</a>}
                  {!m.is_read && <button type="button" className="text-btn" onClick={() => act(() => api.put(`/messages/${m.id}/read`), 'Marked as read')}>Mark as read</button>}
                  <button type="button" className="text-btn a-out" onClick={() => setLeaving(m)}>Delete</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
