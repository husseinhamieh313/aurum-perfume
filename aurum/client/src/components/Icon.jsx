import React from 'react';

const PATHS = {
  bag: <><path d="M5 8h14l1 12H4z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></>,
  heart: <path d="M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20z" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  menu: <path d="M4 8h16M4 16h16" />,
  user: <><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20c.6-4 3.4-6 7-6s6.4 2 7 6" /></>,
  pause: <path d="M9 6v12M15 6v12" />,
  play: <path d="M8 6l10 6-10 6z" />,
  search: <><circle cx="11" cy="11" r="6" /><path d="M15.5 15.5L20 20" /></>,
  minus: <path d="M6 12h12" />,
  plus: <path d="M12 6v12M6 12h12" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  chart: <path d="M5 20V11M12 20V5M19 20v-6" />,
  bottle: <><path d="M10 3h4v4h-4z" /><path d="M8 10a3 3 0 0 1 3-3h2a3 3 0 0 1 3 3v9a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2z" /></>,
  tag: <><path d="M4 12V4h8l8 8-8 8z" /><circle cx="8.5" cy="8.5" r="1" /></>,
  box: <><path d="M4 8l8-4 8 4v9l-8 4-8-4z" /><path d="M4 8l8 4 8-4M12 12v9" /></>,
  mail: <><path d="M4 6h16v12H4z" /><path d="M4 7l8 6 8-6" /></>,
  star: <path d="M12 4l2.5 5.2 5.5.8-4 4 1 5.7-5-2.7-5 2.7 1-5.7-4-4 5.5-.8z" />,
  spark: <path d="M12 4c.6 4.6 3.4 7.4 8 8-4.6.6-7.4 3.4-8 8-.6-4.6-3.4-7.4-8-8 4.6-.6 7.4-3.4 8-8z" />,
  users: <><circle cx="9" cy="9" r="3" /><path d="M3.5 19c.5-3.5 2.5-5 5.5-5s5 1.5 5.5 5M15 6.5a3 3 0 0 1 0 5.5M17 14.5c2 .6 3.2 2 3.5 4.5" /></>,
  card: <path d="M3.5 6h17v12h-17zM3.5 10h17" />,
  drop: <path d="M12 3.5c3.5 4.3 5.5 7.2 5.5 10.3a5.5 5.5 0 0 1-11 0c0-3.1 2-6 5.5-10.3z" />,
  chevron: <path d="M7 10l5 5 5-5" />,
  bin: <path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13" />,
  leave: <path d="M13 5H5v14h8M10 12h10M16.5 8.5L20 12l-3.5 3.5" />,
  store: <path d="M4 10l1.5-5h13L20 10M5 10v9h14v-9M4 10h16M10 19v-5h4v5" />,
};

export default function Icon({ name, size = 22, filled = false }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}
