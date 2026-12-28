import React, { useState } from 'react';
import api from '../api';
import { cash, count, day, sold, useAdmin } from './shop';
import { Confirm, Empty, PageHead, Search } from './ui';

export default function Users() {
  const { users, orders, act } = useAdmin();
  const [search, setSearch] = useState('');
  const [leaving, setLeaving] = useState(null);
  const q = search.trim().toLowerCase();
  const list = users.filter(u => !q || `${u.name} ${u.email}`.toLowerCase().includes(q));
  return (
    <>
      {leaving && <Confirm title={`Remove ${leaving.name}?`} action="Remove account" onClose={() => setLeaving(null)} onConfirm={() => act(() => api.delete(`/users/${leaving.id}`), `${leaving.name}'s account is removed`)}>They will no longer be able to sign in. Their orders stay in Orders.</Confirm>}
      <PageHead title="Users" note={count(users.length, 'account')} />
      {users.length > 5 && <div className="a-tools"><Search label="Search by name or email" value={search} onChange={setSearch} /></div>}
      {list.length === 0 ? <Empty title="No account matches" /> : (
        <ul className="a-list a-users">
          {list.map(u => {
            const own = sold(orders).filter(o => o.email?.toLowerCase() === u.email.toLowerCase());
            return (
              <li key={u.id}>
                <span className="a-initial" aria-hidden="true">{u.name?.[0]}</span>
                <span className="a-two-line"><b>{u.name}</b><small>{u.email}</small></span>
                <span>{own.length ? `${count(own.length, 'order')}, ${cash(own.reduce((s, o) => s + Number(o.total || 0), 0))}` : 'No orders'}</span>
                <span className="muted">Joined {day(u.joined)}</span>
                {u.role === 'admin' ? <span className="a-role">Admin</span> : <button type="button" className="text-btn a-out" onClick={() => setLeaving(u)}>Remove<span className="sr-only"> {u.name}</span></button>}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
