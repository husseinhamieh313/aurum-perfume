import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useNavigate } from 'react-router-dom';

const query = window.matchMedia('(prefers-reduced-motion: reduce)');
export const prefersStill = () => query.matches;

/* Runs a state change inside a view transition, or plainly where that is not available. */
export function morph(update) {
  if (!document.startViewTransition || prefersStill()) { update(); return; }
  document.startViewTransition(() => flushSync(update));
}

/* Navigate with the clicked photograph growing into the next page. */
export function useGo() {
  const navigate = useNavigate();
  return (to, from) => {
    const jump = () => { navigate(to); window.scrollTo({ top: 0, behavior: 'instant' }); };
    if (!document.startViewTransition || prefersStill()) { jump(); return; }
    if (from) from.style.viewTransitionName = 'bottle';
    const t = document.startViewTransition(() => { if (from) from.style.viewTransitionName = ''; flushSync(jump); });
    t.finished.finally(() => { if (from) from.style.viewTransitionName = ''; });
  };
}

/* Adds .is-in once the element is on screen. Content is visible without it. */
export function useInView(options = { rootMargin: '0px 0px -15% 0px' }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!ref.current || seen) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, options);
    io.observe(ref.current);
    return () => io.disconnect();
  }, [seen]); // eslint-disable-line react-hooks/exhaustive-deps
  return [ref, seen];
}

/* Calls back whenever the element crosses the middle of the screen. */
export function useAtCentre(callback) {
  const cb = useRef(callback);
  cb.current = callback;
  const io = useRef(null);
  return useCallback(el => {
    io.current?.disconnect();
    if (!el) return;
    io.current = new IntersectionObserver(([e]) => { if (e.isIntersecting) cb.current(); }, { rootMargin: '-50% 0px -50% 0px' });
    io.current.observe(el);
  }, []);
}
