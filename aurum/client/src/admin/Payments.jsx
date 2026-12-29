import React, { useCallback, useEffect, useState } from 'react';
import api from '../api';
import { useAdmin } from './shop';
import { Choice, Empty, PageHead } from './ui';

/* Card and Wish have no payment provider yet. The checkout can only announce them; see METHODS in CheckoutPage. */
const METHODS = [
  ['cod', 'Cash on delivery', 'Customers pay when the order arrives.', true],
  ['card', 'Credit or debit card', 'Needs a payment provider before customers can use it.', false],
  ['wish', 'Wish Pay', 'Needs a payment provider before customers can use it.', false],
];

export default function Payments() {
  const { act } = useAdmin();
  const [settings, setSettings] = useState(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => { setFailed(false); api.get('/settings').then(r => setSettings(r.data)).catch(() => setFailed(true)); }, []);
  useEffect(() => { load(); }, [load]);
  const stateOf = (k, works) => (settings[`payment_${k}_enabled`] === '0' ? 'off' : works && settings[`payment_${k}_soon`] !== '1' ? 'on' : 'soon');
  const choose = async (k, name, v) => {
    const change = { [`payment_${k}_enabled`]: v === 'off' ? '0' : '1', [`payment_${k}_soon`]: v === 'soon' ? '1' : '0' };
    const before = settings;
    setSettings({ ...settings, ...change });
    if (!await act(() => api.put('/settings', change), `${name}: ${{ on: 'customers can use it', soon: 'shown as coming soon', off: 'hidden' }[v]}`)) setSettings(before);
  };
  return (
    <>
      <PageHead title="Payments" note="What customers see at checkout. Changes are live as soon as you choose." />
      {failed ? <><Empty title="The payment settings did not load" /><button type="button" className="btn" onClick={load}>Try again</button></> : !settings ? <p className="muted">Loading</p> : (
        <>
          <ul className="a-list a-methods">
            {METHODS.map(([k, name, note, works]) => (
              <li key={k}>
                <div className="a-two-line"><h2>{name}</h2><small>{note}</small></div>
                <Choice name={`pay-${k}`} legend={name} value={stateOf(k, works)} onChange={v => choose(k, name, v)} options={[...(works ? [['on', 'Accept']] : []), ['soon', 'Coming soon'], ['off', 'Hide']]} />
              </li>
            ))}
          </ul>
          {stateOf('cod', true) !== 'on' && <p className="note-bad">Nobody can order right now, because no payment method is accepted.</p>}
        </>
      )}
    </>
  );
}
