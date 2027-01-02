import React, { createContext, useCallback, useContext, useState, useEffect } from 'react';
import api from '../api';
import { sizesOf } from '../lib/product';

const AuthContext = createContext(null);

/* A sign-in lasts seven days. Once it has run out the server refuses it, so don't show the visitor as signed in. */
function readUser() {
  try {
    const exp = JSON.parse(atob(localStorage.getItem('aurum_token').split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp;
    if (exp * 1000 < Date.now()) return null;
  } catch { /* no readable end date: the server decides */ }
  try { return JSON.parse(localStorage.getItem('aurum_user')); } catch { return null; }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser);
  const [cart, setCart] = useState(() => {
    // Bags saved before photos were left out can be several megabytes; drop the photos from those too.
    try { return JSON.parse(localStorage.getItem('aurum_cart') || '[]').map(({ images, ...item }) => item); } catch { return []; }
  });

  useEffect(() => {
    try { localStorage.setItem('aurum_cart', JSON.stringify(cart)); } catch { /* storage is full or blocked: the bag lasts until the tab closes */ }
  }, [cart]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('aurum_token',data.token);
    localStorage.setItem('aurum_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const register = async (name, email, password, setup) => {
    const { data } = await api.post('/auth/register', { name, email, password, setup });
    localStorage.setItem('aurum_token', data.token);
    localStorage.setItem('aurum_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
   
  }

  const logout = () => {
    localStorage.removeItem('aurum_token');
    localStorage.removeItem('aurum_user');
    setUser(null);
  };

  const addToCart = (product, sizeKey, sizeLabel, price) => {
    setCart(prev => {
      const key = `${product.id}-${sizeKey}`;
      const existing = prev.find(i => i.key === key);
      if (existing) return prev.map(i => i.key === key ? { ...i, qty: i.qty + 1 } : i);
      return [...prev, { key, id: product.id, name: product.name, brand_name: product.brand_name, sizeKey, sizeLabel, price, qty: 1 }];
    });
  };

  const removeFromCart = (key) => setCart(prev => prev.filter(i => i.key !== key));
  const updateQty = (key, qty) => {
    if (qty < 1) return removeFromCart(key);
    setCart(prev => prev.map(i => i.key === key ? { ...i, qty } : i));
  };
  const clearCart = () => setCart([]);
  /* Prices in a saved bag can be days old. Bring them in line with the shop. */
  const syncCart = useCallback(products => setCart(prev => {
    let changed = false;
    const next = prev.map(i => {
      const size = sizesOf(products.find(p => p.id === i.id) || {}).find(s => s.key === i.sizeKey);
      if (!size || size.price === i.price) return i;
      changed = true;
      return { ...i, price: size.price };
    });
    return changed ? next : prev;
  }), []);
  const cartTotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const cartCount = cart.reduce((s, i) => s + i.qty, 0);

  return (
    <AuthContext.Provider value={{ user, login, register, logout, cart, addToCart, removeFromCart, updateQty, clearCart, syncCart, cartTotal, cartCount }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);