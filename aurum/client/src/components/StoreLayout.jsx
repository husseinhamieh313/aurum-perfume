import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { HOUSE_ROOM, wearRoom } from '../lib/room';
import Bag from './Bag';
import Film from './Film';
import Icon from './Icon';
import { EMAIL, GITHUB, PHONE, phoneLink } from '../lib/shop';

const LINKS = [['/shop', 'Collection'], ['/brands', 'Houses'], ['/track', 'Track order'], ['/contact', 'Contact']];

function Nav() {
  const { user, logout, cartCount } = useAuth();
  const { saved, setBagOpen } = useStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [away, setAway] = useState(false);
  const menu = useRef(null);
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    let last = window.scrollY, tick = false;
    const on = () => {
      if (tick) return; tick = true;
      requestAnimationFrame(() => { const y = window.scrollY; if (Math.abs(y - last) > 6) { setAway(y > last && y > 200); last = y; } tick = false; });
    };
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => {
    const d = menu.current;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const account = user ? (<>
    {user.role === 'admin' && <button type="button" className="text-btn" onClick={() => navigate('/admin')}>Admin</button>}
    <button type="button" className="text-btn" onClick={() => { setOpen(false); logout(); }}>Sign out</button>
  </>) : <Link to="/login" className="text-btn">Sign in</Link>;

  return (
    <header className={`nav ${away ? 'is-away' : ''}`}>
      <Link to="/" className="wordmark" aria-label="AURUM, home">AURUM</Link>
      <nav aria-label="Main" className="nav-links">{LINKS.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}</nav>
      <div className="nav-tools">
        <span className="nav-account">{account}</span>
        <Link to="/wishlist" className="icon-btn" aria-label={`Saved perfumes, ${saved.length}`}><Icon name="heart" />{saved.length > 0 && <span className="count" key={saved.length}>{saved.length}</span>}</Link>
        <button type="button" className="icon-btn" aria-label={`Open bag, ${cartCount} items`} onClick={() => setBagOpen(true)}><Icon name="bag" />{cartCount > 0 && <span className="count" key={cartCount}>{cartCount}</span>}</button>
        <button type="button" className="icon-btn nav-menu-btn" aria-label="Open menu" onClick={() => setOpen(true)}><Icon name="menu" /></button>
      </div>
      <dialog ref={menu} className="menu" aria-label="Menu" onClose={() => setOpen(false)}>
        <button type="button" className="icon-btn" aria-label="Close menu" onClick={() => setOpen(false)}><Icon name="close" /></button>
        <nav aria-label="Menu">{LINKS.map(([to, label], i) => <NavLink key={to} to={to} style={{ '--i': i }} onClick={() => setOpen(false)}>{label}</NavLink>)}</nav>
        <div className="menu-account">{account}</div>
      </dialog>
    </header>
  );
}

function Footer() {
  const { setFilmOpen } = useStore();
  return (
    <footer className="foot">
      <div className="foot-cols">
        <p className="foot-line">Every bottle is authenticated and sourced directly from official distributors.</p>
        <nav aria-label="Footer">{LINKS.map(([to, label]) => <Link key={to} to={to}>{label}</Link>)}<button type="button" onClick={() => setFilmOpen(true)}>Watch the film</button></nav>
        <address>
          Sidon, Lebanon<br />
          {PHONE && <><a href={phoneLink}>{PHONE}</a><br /></>}
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a><br />
          Monday to Saturday, 10am to 8pm
        </address>
      </div>
      <p className="foot-mark" aria-hidden="true">AURUM</p>
      <p className="foot-legal foot-made">Portfolio project by Hussein. AURUM is not a real shop, and orders are never delivered or charged. <a href={GITHUB} target="_blank" rel="noreferrer">See my work on GitHub</a></p>
      <p className="foot-legal">© {new Date().getFullYear()} AURUM Luxury Perfume.{import.meta.env.VITE_DEMO ? ' Preview with sample data. Orders placed here go nowhere.' : ''}</p>
    </footer>
  );
}

function Toast() {
  const { toast, setToast } = useStore();
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(t);
  }, [toast, setToast]);
  return <div className="toast-region" role="status">{toast && <p key={toast.key} className={`toast toast-${toast.type}`}>{toast.msg}</p>}</div>;
}

export default function StoreLayout() {
  const { pathname } = useLocation();
  const { behindFilm } = useStore();
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); if (!/^\/($|perfume|login|register)/.test(pathname)) wearRoom(HOUSE_ROOM); }, [pathname]);
  return (
    <div className="store">
      {!behindFilm && (<>
        <a href="#main" className="skip" onClick={e => { e.preventDefault(); document.getElementById('main').focus(); }}>Skip to content</a>
        <Nav />
        <main id="main" tabIndex={-1}><Outlet /></main>
        <Footer />
        <Bag />
      </>)}
      <Film />
      <Toast />
    </div>
  );
}
