import React, { useCallback, useEffect, useState } from 'react';
import api from '../api';
import { Stars } from '../components/Stars';
import { count, day, useAdmin } from './shop';
import { Confirm, Empty, PageHead } from './ui';

export default function SiteReviews() {
  const { act } = useAdmin();
  const [reviews, setReviews] = useState(null);
  const [failed, setFailed] = useState(false);
  const [leaving, setLeaving] = useState(null);
  const load = useCallback(() => { setFailed(false); return api.get('/site-reviews/all').then(r => setReviews(r.data)).catch(() => setFailed(true)); }, []);
  useEffect(() => { load(); }, [load]);
  const change = async (work, done) => { if (await act(work, done)) load(); };

  if (failed) return <><PageHead title="Site reviews" /><Empty title="The reviews did not load" /><button type="button" className="btn" onClick={load}>Try again</button></>;
  if (!reviews) return <><PageHead title="Site reviews" /><p className="muted">Loading</p></>;
  const visible = reviews.filter(r => r.is_approved).length;
  const avg = reviews.length ? (reviews.reduce((s, r) => s + Number(r.rating), 0) / reviews.length).toFixed(1) : null;
  return (
    <>
      {leaving && <Confirm title="Delete this review?" action="Delete review" onClose={() => setLeaving(null)} onConfirm={() => change(() => api.delete(`/site-reviews/${leaving.id}`), 'The review is deleted')}>{leaving.name}'s review will be gone for good. To take it off the site and keep it here, hide it instead.</Confirm>}
      <PageHead title="Site reviews" note={avg ? `${count(reviews.length, 'review')}, ${visible} on the site, ${avg} out of 5 on average` : undefined} />
      {reviews.length === 0 ? <Empty title="No reviews yet">What customers write about the shop appears here and on the site.</Empty> : (
        <ul className="a-list a-letters">
          {reviews.map(r => (
            <li key={r.id} className={r.is_approved ? '' : 'is-hidden'}>
              <div className="a-two-line"><b>{r.name}</b>{r.email && <small>{r.email}</small>}<small>{day(r.created)}</small></div>
              <div className="a-letter">
                <Stars rating={r.rating} />{!r.is_approved && <span className="a-hidden-mark">Hidden from the site</span>}
                {r.title && <h2>{r.title}</h2>}
                <p>{r.body}</p>
                <div className="row">
                  <button type="button" className="btn" onClick={() => change(() => api.patch(`/site-reviews/${r.id}/approve`, { is_approved: r.is_approved ? 0 : 1 }), r.is_approved ? 'The review is hidden from the site' : 'The review is on the site')}>{r.is_approved ? 'Hide from the site' : 'Show on the site'}</button>
                  <button type="button" className="text-btn a-out" onClick={() => setLeaving(r)}>Delete</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
