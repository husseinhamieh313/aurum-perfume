import React, { useEffect, useRef, useState } from 'react';
import api from '../api';
import Icon from '../components/Icon';
import ScentBloom from '../components/ScentBloom';
import { hasProfile } from '../lib/product';
import { count, useAdmin } from './shop';
import ScentScores, { EVEN, SCORES } from './ScentScores';
import { Choice, Empty, PageHead, Search, Thumb } from './ui';

const ALL = SCORES.flatMap(([, rows]) => rows);

/* The scores in words, for screens too narrow for seven labelled numbers. */
function inWords(s) {
  const seasons = SCORES[1][1], top = Math.max(...seasons.map(([k]) => s[k]));
  const best = seasons.filter(([k]) => s[k] >= top - 1).map(([, l]) => l.toLowerCase());
  const when = s.day === s.night ? 'day or night' : s.day > s.night ? 'by day' : 'at night';
  return `${best.length > 2 ? 'Most of the year' : `Best in ${best.join(' and ')}`}, ${when}`;
}

function Row({ product: p, open, onOpen, onNext }) {
  const { act } = useAdmin();
  const [scores, setScores] = useState({ ...EVEN, ...p.scent_profile });
  const [busy, setBusy] = useState(false);
  const ref = useRef(null);
  useEffect(() => { if (open) { setScores({ ...EVEN, ...p.scent_profile }); ref.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async then => {
    setBusy(true);
    const ok = await act(() => api.patch(`/products/${p.id}/scent`, scores), `${p.name}'s scent profile is saved`);
    setBusy(false);
    if (ok) then();
  };
  const now = { ...EVEN, ...p.scent_profile };
  return (
    <li className={`a-scent ${open ? 'is-open' : ''}`} ref={ref}>
      <button type="button" className="a-scent-head" aria-expanded={open} onClick={() => onOpen(open ? null : p.id)}>
        <Thumb product={p} />
        <span className="a-two-line"><b>{p.name}</b><small>{p.brand_name}</small></span>
        {hasProfile(p)
          ? <><span className="a-scent-words">{inWords(now)}</span><span className="a-scent-now">{ALL.map(([k, l]) => <span key={k}><small>{l}</small>{now[k]}</span>)}</span></>
          : <span className="a-scent-none">Not set, so customers do not see it</span>}
        <Icon name="chevron" size={20} />
      </button>
      {open && (
        <form className="a-scent-body" onSubmit={e => { e.preventDefault(); save(() => onOpen(null)); }}>
          <div><ScentScores value={scores} onChange={setScores} /></div>
          <div className="a-scent-seen"><ScentBloom profile={scores} /><p className="muted">{hasProfile({ scent_profile: scores }) ? "As customers see it on the perfume's page" : 'With every score at 5, the shop leaves this out'}</p></div>
          <div className="row"><button className="btn btn-gold" disabled={busy}>Save</button>{onNext && <button type="button" className="btn" disabled={busy} onClick={() => save(onNext)}>Save and open the next</button>}</div>
        </form>
      )}
    </li>
  );
}

export default function Scents() {
  const { products } = useAdmin();
  const [search, setSearch] = useState('');
  const [show, setShow] = useState('all');
  const [open, setOpen] = useState(null);
  const unset = products.filter(p => !hasProfile(p)).length;
  const q = search.trim().toLowerCase();
  const list = products.filter(p => (show === 'all' || !hasProfile(p) || p.id === open) && (!q || `${p.name} ${p.brand_name || ''}`.toLowerCase().includes(q)));
  return (
    <>
      <PageHead title="Scent profiles" note="From 0, not at all, to 10, perfect. Customers see them on each perfume's page, and the scent finder ranks the shelf by them." />
      <div className="a-tools">
        <Search label="Search perfumes" value={search} onChange={setSearch} />
        <Choice name="scents" legend="Which perfumes" value={show} onChange={setShow} options={[['all', 'All', products.length], ['unset', 'Not set', unset]]} />
      </div>
      {list.length === 0 ? <Empty title={q ? 'No perfume matches' : `All ${count(products.length, 'perfume')} have a scent profile`} /> : (
        <ul className="a-list">{list.map((p, i) => <Row key={p.id} product={p} open={open === p.id} onOpen={setOpen} onNext={list[i + 1] && (() => setOpen(list[i + 1].id))} />)}</ul>
      )}
    </>
  );
}
