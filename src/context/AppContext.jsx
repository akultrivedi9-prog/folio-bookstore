import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, getToken, setToken } from '../lib/api.js';

const AppContext = createContext(null);
const CART_KEY = 'folio_cart_v1';

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState('login');
  const [toasts, setToasts] = useState([]);

  // Persist cart
  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  // Restore session
  useEffect(() => {
    if (!getToken()) {
      setAuthLoading(false);
      return;
    }
    api
      .me()
      .then((res) => setUser(res.user || null))
      .catch(() => {
        setToken('');
        setUser(null);
      })
      .finally(() => setAuthLoading(false));
  }, []);

  const toast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const openAuth = useCallback((tab = 'login') => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await api.login({ email, password });
    setToken(res.token);
    setUser(res.user);
    setAuthModalOpen(false);
    toast(`Welcome back, ${res.user.name}.`, 'success');
    return res.user;
  }, [toast]);

  const register = useCallback(async (name, email, password) => {
    const res = await api.register({ name, email, password });
    setToken(res.token);
    setUser(res.user);
    setAuthModalOpen(false);
    toast(`Account created. Welcome to Folio, ${res.user.name}!`, 'success');
    return res.user;
  }, [toast]);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    setToken('');
    setUser(null);
    toast('Signed out.', 'info');
  }, [toast]);

  const addToCart = useCallback((book, mode, rentalDays = null, unitPrice) => {
    const key = `${book.id}:${mode}:${rentalDays || 'buy'}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        if (mode.includes('digital')) {
          toast('This digital edition is already in your bag.', 'info');
          return prev;
        }
        const nextQty = Math.min(existing.quantity + 1, book.physical_stock || 1);
        if (nextQty === existing.quantity) {
          toast(`Only ${book.physical_stock} copy(ies) in stock.`, 'error');
          return prev;
        }
        toast(`Updated quantity for "${book.title}".`, 'success');
        return prev.map((i) => (i.key === key ? { ...i, quantity: nextQty } : i));
      }
      toast(`Added "${book.title}" to your bag.`, 'success');
      return [
        ...prev,
        {
          key,
          bookId: book.id,
          title: book.title,
          author: book.author,
          cover_palette: book.cover_palette,
          cover_url: book.cover_url || '',
          mode,
          rentalDays: mode.startsWith('rent_') ? rentalDays : null,
          quantity: 1,
          unitPrice: Number(unitPrice),
          maxStock: mode.includes('physical') ? book.physical_stock : 1,
        },
      ];
    });
    setCartOpen(true);
  }, [toast]);

  const updateCartQty = useCallback((key, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.key !== key) return item;
          if (item.mode.includes('digital')) return item;
          const next = item.quantity + delta;
          if (next <= 0) return null;
          return { ...item, quantity: Math.min(next, item.maxStock || 1) };
        })
        .filter(Boolean)
    );
  }, []);

  const removeFromCart = useCallback((key) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const cartSubtotal = cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        login,
        register,
        logout,
        authModalOpen,
        setAuthModalOpen,
        authModalTab,
        setAuthModalTab,
        openAuth,
        cart,
        cartOpen,
        setCartOpen,
        cartCount,
        cartSubtotal,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        toasts,
        toast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
