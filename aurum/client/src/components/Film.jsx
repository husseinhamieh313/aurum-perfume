import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { filmSettled, heroReady, markFilmSeen, takeFilm } from '../lib/film';

/* Seconds from the start of the visit that people may wait for the film before the shop opens without it. */
const PATIENCE = 9;

export default function Film() {
  const { filmOpen, setFilmOpen, raiseCurtain } = useStore();
  return filmOpen ? <Player raiseCurtain={raiseCurtain} onDone={() => setFilmOpen(false)} /> : null;
}

function Player({ raiseCurtain, onDone }) {
  const box = useRef(null);
  const video = useRef(null);
  const [leaving, setLeaving] = useState(false);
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
    const root = document.documentElement, dialog = box.current;
    const film = video.current ||= takeFilm();
    // The picture lies under a see-through dialog, because moving a playing video in the page would stop it.
    if (!film.isConnected) root.append(film);
    root.dataset.film = 'on';
    if (!dialog.open) dialog.showModal();
    dialog.focus();
    // The browser's own `canplaythrough` comes far too early, and slow connections change speed from one second to the next.
    // So wait for the whole film, unless the rest is only a moment away. The shop's photos load after it.
    const began = film.began ||= performance.now();
    let started = !film.paused || film.ended;
    if (started) markFilmSeen();
    const start = () => {
      if (started || ending.current) return;
      started = true; markFilmSeen();
      film.play().catch(leave);
    };
    const check = () => {
      const { buffered, duration } = film;
      const here = buffered.length ? buffered.end(buffered.length - 1) : 0;
      const waited = (performance.now() - began) / 1000;
      if (duration && here >= duration - 0.1) { start(); filmSettled(); clearInterval(watch); }
      else if (here > 1 && ((duration - here) * waited) / here < duration * 0.12) start();
      // A very slow connection should reach the shop, not wait for a film.
      else if (!started && waited > PATIENCE) leave();
    };
    const watch = setInterval(check, 60);
    // Some browsers hold back the rest until the film plays.
    const held = () => { if (film.readyState > 2) start(); };
    const playing = () => root.classList.remove('film-wait');
    film.addEventListener('suspend', held);
    film.addEventListener('playing', playing);
    film.addEventListener('ended', leave);
    film.addEventListener('error', leave);
    if (film.error || film.ended) leave();
    check();
    return () => {
      clearInterval(watch);
      film.removeEventListener('suspend', held);
      film.removeEventListener('playing', playing);
      film.removeEventListener('ended', leave);
      film.removeEventListener('error', leave);
    };
  }, [leave]);

  useEffect(() => {
    if (!leaving) return;
    const root = document.documentElement;
    delete root.dataset.film;
    root.classList.remove('film-wait');
    video.current.classList.add('is-leaving');
    const t = setTimeout(onDone, 900);
    return () => clearTimeout(t);
  }, [leaving, onDone]);

  // Going to another page mid-film.
  useEffect(() => () => {
    if (import.meta.env.DEV && box.current?.isConnected) return; // React's double check in development
    video.current?.remove();
    filmSettled(); raiseCurtain();
    delete document.documentElement.dataset.film;
    document.documentElement.classList.remove('film-wait');
  }, [raiseCurtain]);

  return (
    <dialog ref={box} tabIndex={-1} className={`film ${leaving ? 'is-leaving' : ''}`} aria-label="AURUM opening film" onCancel={e => { e.preventDefault(); leave(); }}>
      <button type="button" className="btn film-skip" onClick={leave}>Skip to the shop</button>
    </dialog>
  );
}
