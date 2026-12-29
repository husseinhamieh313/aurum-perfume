import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import api from '../api';
import Icon from '../components/Icon';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { parseImages } from '../lib/product';
import { AdminContext, isOpen } from '../admin/shop';
import Overview from '../admin/Overview';
import Orders from '../admin/Orders';
import Products from '../admin/Products';
import ProductForm from '../admin/ProductForm';
import Scents from '../admin/Scents';
import Brands from '../admin/Brands';
import Messages from '../admin/Messages';
import SiteReviews from '../admin/SiteReviews';
import Users from '../admin/Users';
import Payments from '../admin/Payments';
import Assistant from '../admin/Assistant';
import '../styles/admin.css';

const PAGES = {
  '': ['Overview', 'chart', Overview], orders: ['Orders', 'box', Orders], messages: ['Messages', 'mail', Messages],
  products: ['Products', 'bottle', Products], scents: ['Scent profiles', 'drop', Scents], brands: ['Brands', 'tag', Brands], reviews: ['Site reviews', 'star', SiteReviews],
  users: ['Users', 'users', Users], payments: ['Payments', 'card', Payments], assistant: ['AI assistant', 'spark', Assistant],
};
const GROUPS = [['Every day', ['', 'orders', 'messages']], ['The shop', ['products', 'scents', 'brands', 'reviews']], ['Behind it', ['users', 'payments', 'assistant']]];
const ON_PHONE = ['', 'orders', 'products', 'messages'];

function NavItem({ page, here, waiting, onGo }) {
  const [label, icon] = PAGES[page];
  return (
    <Link to={`/admin${page && `/${page}`}`} aria-current={here === page ? 'page' : undefined} onClick={onGo}>
      <Icon name={icon} /><span>{label}</span>{waiting > 0 && <b className="a-badge">{waiting}<span className="sr-only"> waiting</span></b>}
    </Link>
  );
}

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const { reload } = useStore();
  const navigate = useNavigate();
  const [, , page = '', item] = useLocation().pathname.split('/');
  const [data, setData] = useState(null);
  const [problem, setProblem] = useState(null);
  const [toast, setToast] = useState(null);
  const [menu, setMenu] = useState(false);

  const say = useCallback((msg, type = 'success') => setToast({ msg, type, key: Date.now() }), []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), toast.type === 'error' ? 6000 : 3600); return () => clearTimeout(t); }, [toast]);
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); setMenu(false); }, [page, item]);
  useEffect(() => {
    if (!menu) return;
    const close = e => { if (e.key === 'Escape') setMenu(false); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [menu]);

  const refresh = useCallback(async () => {
    try {
      const [p, b, o, u, m] = await Promise.all(['/products', '/brands', '/orders', '/users', '/messages'].map(x => api.get(x)));
      setData({ products: p.data.map(x => ({ ...x, images: parseImages(x.images) })), brands: b.data, orders: o.data, users: u.data, messages: m.data });
      setProblem(null);
    } catch (x) { setProblem([401, 403].includes(x.response?.status) ? 'signin' : 'load'); }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  /* Does a change, says how it went, and brings the page up to date. Answers whether it worked. */
  const act = useCallback(async (work, done) => {
    try { await work(); } catch (x) {
      if (x.response?.status === 401) setProblem('signin');
      say(x.response?.data?.error || 'That did not save. Check your connection and try again.', 'error');
      return false;
    }
    say(done);
    await refresh();
    return true;
  }, [refresh, say]);

  const shared = useMemo(() => ({ ...data, refresh, act, toast: say }), [data, refresh, act, say]);
  if (!Object.hasOwn(PAGES, page)) return <Navigate to="/admin" replace />;

  const waiting = data ? { orders: data.orders.filter(isOpen).length, messages: data.messages.filter(m => !m.is_read).length } : {};
  const toShop = () => { reload(); navigate('/'); };
  const Page = PAGES[page][2];
  const editing = page === 'products' && item && data ? data.products.find(p => String(p.id) === item) : null;

  let body;
  if (problem === 'signin') body = <div className="state"><p>Your sign-in has run out.</p><button type="button" className="btn btn-gold" onClick={() => { logout(); navigate('/login'); }}>Sign in again</button></div>;
  else if (problem && !data) body = <div className="state"><p>The shop's details did not load.</p><button type="button" className="btn" onClick={refresh}>Try again</button></div>;
  else if (!data) body = <div className="a-loading" role="status"><span className="sr-only">Loading</span></div>;
  else if (page === 'products' && item) body = item === 'new' || editing ? <ProductForm key={item} product={editing} /> : <Navigate to="/admin/products" replace />;
  else body = <Page />;

  return (
    <AdminContext.Provider value={shared}>
      <div className="admin">
        <a className="skip" href="#admin-main" onClick={e => { e.preventDefault(); document.getElementById('admin-main').focus(); }}>Skip to content</a>
        <aside className={`a-side ${menu ? 'is-open' : ''}`} id="admin-menu">
          <Link to="/admin" className="wordmark">AURUM</Link>
          <nav aria-label="Admin">
            {GROUPS.map(([title, pages]) => <div key={title}><p>{title}</p>{pages.map(p => <NavItem key={p} page={p} here={page} waiting={waiting[p]} onGo={() => setMenu(false)} />)}</div>)}
          </nav>
          <div className="a-side-foot">
            <button type="button" onClick={toShop}><Icon name="store" /><span>See the shop</span></button>
            <button type="button" onClick={logout}><Icon name="leave" /><span>Sign out</span></button>
            <p className="muted">{user?.name}</p>
          </div>
        </aside>
        {menu && <button type="button" className="a-scrim" aria-label="Close menu" onClick={() => setMenu(false)} />}
        <main id="admin-main" tabIndex={-1}><div className="a-page" key={`${page}/${item || ''}`}>{body}</div></main>
        <nav className="a-tabs" aria-label="Shortcuts">
          {ON_PHONE.map(p => <NavItem key={p} page={p} here={page} waiting={waiting[p]} />)}
          <button type="button" aria-expanded={menu} aria-controls="admin-menu" onClick={() => setMenu(m => !m)}><Icon name={menu ? 'close' : 'menu'} /><span>More</span></button>
        </nav>
        <div className="toast-region" role="status">{toast && <p key={toast.key} className={`toast ${toast.type === 'error' ? 'is-bad' : ''}`}>{toast.msg}</p>}</div>
      </div>
    </AdminContext.Provider>
  );
}
