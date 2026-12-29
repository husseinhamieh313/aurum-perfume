import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { filmSettled, heroReady, markFilmSeen } from '../lib/film';

const FILE = `${import.meta.env.BASE_URL}film/aurum-`;

export default function Film() {
  const { filmOpen, setFilmOpen, raiseCurtain } = useStore();
  return filmOpen ? <Player raiseCurtain={raiseCurtain} onDone={() => setFilmOpen(false)} /> : null;
}

function Player({ raiseCurtain, onDone }) {
  const box = useRef(null);
  const video = useRef(null);
  const [leaving, setLeaving] = useState(false);
  const [src] = useState(() => `${FILE}${window.innerWidth < window.innerHeight ? 'tall' : 'wide'}.mp4`);
  // Building the page and its smoke is heavy, so it happens under the film's last, still picture. Only then does the film fade.
  const ending = useRef(false);
  const leave = useCallback(() => {
    if (ending.current) return;
    ending.current = true;
    video.current?.pause();
    filmSettled();
    raiseCurtain();
    Promise.race([heroReady(), new Promise(r => { setTimeout(r, 1500); })])
      .then(() => requestAnimationFrame(() => requestAnimationFrame(() => setLeaving(true))));
  }, [raiseCurtain]);

  useEffect(() => {
    const root = document.documentElement, dialog = box.current, film = video.current;
    markFilmSeen();
    root.dataset.film = 'on';
    if (!dialog.open) dialog.showModal();
    dialog.focus();
    film.muted = true;
    // The browser's own `canplaythrough` comes far too early, so measure. Start once the rest will arrive well before
    // it is needed, and let the shop's photos load only when the whole film is here.
    const began = performance.now();
    let started = false;
    const start = () => { if (!started && !ending.current) { started = true; film.play().catch(leave); } };
    const watch = setInterval(() => {
      const { buffered, duration } = film;
      const here = buffered.length ? buffered.end(buffered.length - 1) : 0;
      const waited = (performance.now() - began) / 1000;
      if (duration && here >= duration - 0.1) { start(); filmSettled(); clearInterval(watch); }
      else if (here > 1.5 && ((duration - here) * waited) / here < duration * 0.6) start();
      // A slow connection should reach the shop, not a black screen.
      else if (!started && waited > 4) leave();
    }, 60);
    // Some browsers hold back the rest until the film plays.
    const held = () => { if (film.readyState > 2) start(); };
    film.addEventListener('suspend', held);
    return () => { clearInterval(watch); film.removeEventListener('suspend', held); filmSettled(); raiseCurtain(); delete root.dataset.film; };
  }, [leave, raiseCurtain]);

  useEffect(() => {
    if (!leaving) return;
    delete document.documentElement.dataset.film;
    const t = setTimeout(onDone, 900);
    return () => clearTimeout(t);
  }, [leaving, onDone]);

  return (
    <dialog ref={box} tabIndex={-1} className={`film ${leaving ? 'is-leaving' : ''}`} aria-label="AURUM opening film" onCancel={e => { e.preventDefault(); leave(); }}>
      <video ref={video} src={src} muted playsInline preload="auto" onEnded={leave} onError={leave} />
      <button type="button" className="btn film-skip" onClick={leave}>Skip to the shop</button>
    </dialog>
  );
}
