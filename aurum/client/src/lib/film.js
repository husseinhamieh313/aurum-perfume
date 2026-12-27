const SEEN = 'aurum_film_seen';

/* Once per visit, on the home page only, and never for people who asked for less motion or less data. */
export function shouldOpenWithFilm(pathname) {
  if (pathname !== '/' || navigator.connection?.saveData || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try { return !sessionStorage.getItem(SEEN); } catch { return false; }
}

export function markFilmSeen() { try { sessionStorage.setItem(SEEN, '1'); } catch { /* it will simply play again */ } }
