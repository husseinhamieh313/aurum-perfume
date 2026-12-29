const SEEN = 'aurum_film_seen';

/* Once per visit, on the home page only, and never for people who asked for less motion or less data. */
export function shouldOpenWithFilm(pathname) {
  if (pathname !== '/' || navigator.connection?.saveData || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try { return !sessionStorage.getItem(SEEN); } catch { return false; }
}

/* The film's video element. index.html already started it on a first visit to the home page. */
export function takeFilm() {
  const early = window.aurumFilm;
  window.aurumFilm = null;
  if (early) return early;
  const video = document.createElement('video');
  const shape = window.innerWidth < window.innerHeight ? 'tall' : 'wide';
  // AV1 is a seventh of the size at the same look. The MP4 is for browsers that cannot play it.
  const type = video.canPlayType('video/webm; codecs="av01.0.08M.08"') ? 'webm' : 'mp4';
  video.muted = true; video.playsInline = true; video.preload = 'auto';
  video.src = `${import.meta.env.BASE_URL}film/aurum-${shape}.${type}`;
  return video;
}

/* Settles once the opening film has what it needs, so nothing else competes with it for the connection. */
let settle;
let loaded = Promise.resolve();
export const expectFilm = () => { loaded = new Promise(r => { settle = r; }); };
export const filmLoaded = () => loaded;
export const filmSettled = () => settle?.();

/* Settles once the hero has drawn its first picture, so the film can hand over to a page that is already moving. */
let drawn;
let hero = new Promise(r => { drawn = r; });
export const heroDrawn = () => drawn();
export const heroReady = () => hero;

export function markFilmSeen() { try { sessionStorage.setItem(SEEN, '1'); } catch { /* it will simply play again */ } }
