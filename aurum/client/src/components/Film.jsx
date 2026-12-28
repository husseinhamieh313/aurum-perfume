import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { filmSettled, markFilmSeen } from '../lib/film';

const FILE = `${import.meta.env.BASE_URL}film/aurum-`;

export default function Film() {
  const { filmOpen, setFilmOpen } = useStore();
  return filmOpen ? <Player onDone={() => setFilmOpen(false)} /> : null;
}

function Player({ onDone }) {
  const box = useRef(null);
  const video = useRef(null);
  const [leaving, setLeaving] = useState(false);
  const [src] = useState(() => `${FILE}${window.innerWidth < window.innerHeight ? 'tall' : 'wide'}.mp4`);
  const leave = useCallback(() => setLeaving(true), []);

  useEffect(() => {
    const root = document.documentElement, dialog = box.current, film = video.current;
    markFilmSeen();
    root.dataset.film = 'on';
    if (!dialog.open) dialog.showModal();
    dialog.focus();
    film.muted = true;
    film.play().catch(leave);
    // A slow connection should reach the shop, not a black screen.
    const slow = setTimeout(() => { if (film.currentTime === 0) leave(); }, 3000);
    return () => { clearTimeout(slow); filmSettled(); delete root.dataset.film; };
  }, [leave]);

  useEffect(() => {
    if (!leaving) return;
    filmSettled();
    delete document.documentElement.dataset.film;
    const t = setTimeout(onDone, 900);
    return () => clearTimeout(t);
  }, [leaving, onDone]);

  return (
    <dialog ref={box} tabIndex={-1} className={`film ${leaving ? 'is-leaving' : ''}`} aria-label="AURUM opening film" onCancel={e => { e.preventDefault(); leave(); }}>
      <video ref={video} src={src} muted playsInline preload="auto" onCanPlayThrough={filmSettled} onEnded={leave} onError={leave} />
      <button type="button" className="btn film-skip" onClick={leave}>Skip to the shop</button>
    </dialog>
  );
}
