import React, { useState, useRef, useEffect } from 'react';
import { BookOpen, ShoppingBag, Library, LayoutDashboard, User, LogOut, Menu, X } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

export default function Navbar({ route, navigate }) {
  const { user, logout, openAuth, cartCount, setCartOpen } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const onClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const navItem = (label, target, icon, active) => (
    <button
      type="button"
      onClick={() => {
        navigate(target);
        setMobileOpen(false);
      }}
      className={`inline-flex items-center gap-1.5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap px-2.5 py-1.5 rounded-full ${
        active
          ? 'text-[#1F1C18] bg-[#E8DFD1]/80'
          : 'text-[#665E52] hover:text-[#1F1C18] hover:bg-[#F2ECE1]'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5DCCD] bg-[#FAF7F2]/92 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <button
          type="button"
          onClick={() => navigate({ name: 'home' })}
          className="flex items-center gap-2.5 group cursor-pointer"
        >
          <span className="w-8 h-8 rounded-md bg-[#1F1C18] text-[#FAF7F2] flex items-center justify-center shadow-sm group-hover:bg-[#9E4A35] transition-colors">
            <BookOpen className="w-4 h-4" />
          </span>
          <span className="font-editorial text-2xl font-semibold tracking-[-0.02em] text-[#1F1C18]">
            Folio
          </span>
        </button>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1">
          {navItem('Catalog', { name: 'home' }, null, route.name === 'home' || route.name === 'book')}
          {navItem(
            'My Library',
            { name: 'library' },
            <Library className="w-3.5 h-3.5" />,
            route.name === 'library'
          )}
          {user?.role === 'admin' &&
            navItem(
              'Owner Desk',
              { name: 'admin' },
              <LayoutDashboard className="w-3.5 h-3.5" />,
              route.name === 'admin'
            )}
        </nav>

        {/* Right actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#DCD2C1] bg-white/80 hover:bg-white text-sm font-medium text-[#1F1C18] transition-colors cursor-pointer"
            aria-label="Open bag"
          >
            <ShoppingBag className="w-4 h-4 text-[#9E4A35]" />
            <span className="hidden sm:inline">Bag</span>
            {cartCount > 0 && (
              <span className="ml-0.5 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#9E4A35] text-white text-[11px] font-semibold">
                {cartCount}
              </span>
            )}
          </button>

          {user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#1F1C18] text-[#FAF7F2] text-sm font-medium hover:bg-[#332E28] transition-colors cursor-pointer"
              >
                <span className="w-5 h-5 rounded-full bg-[#9E4A35] text-[11px] font-semibold flex items-center justify-center">
                  {user.name.charAt(0).toUpperCase()}
                </span>
                <span className="hidden sm:inline max-w-[110px] truncate">{user.name.split(' ')[0]}</span>
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl bg-white border border-[#E5DCCD] shadow-xl py-2 z-50">
                  <div className="px-4 py-2 border-b border-[#F2ECE1]">
                    <div className="text-sm font-semibold text-[#1F1C18] truncate">{user.name}</div>
                    <div className="text-xs text-[#665E52] truncate">{user.email}</div>
                    {user.role === 'admin' && (
                      <span className="mt-1.5 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-[#E5ECE7] text-[#2F5241]">
                        Store Owner
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate({ name: 'library' });
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-[#1F1C18] hover:bg-[#FAF7F2] cursor-pointer text-left"
                  >
                    <Library className="w-4 h-4 text-[#665E52]" />
                    My Library & Rentals
                  </button>
                  {user.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        navigate({ name: 'admin' });
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-[#1F1C18] hover:bg-[#FAF7F2] cursor-pointer text-left"
                    >
                      <LayoutDashboard className="w-4 h-4 text-[#665E52]" />
                      Owner Desk (Admin)
                    </button>
                  )}
                  <div className="my-1 border-t border-[#F2ECE1]" />
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      logout();
                      if (route.name === 'admin') navigate({ name: 'home' });
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-[#9E4A35] hover:bg-[#FAF7F2] cursor-pointer text-left"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuth('login')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1F1C18] text-[#FAF7F2] text-sm font-medium hover:bg-[#9E4A35] transition-colors cursor-pointer"
            >
              <User className="w-3.5 h-3.5" />
              <span>Sign in</span>
            </button>
          )}

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg text-[#1F1C18] hover:bg-[#F2ECE1] cursor-pointer"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile nav */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E5DCCD] bg-[#FAF7F2] px-4 py-3 flex flex-col gap-1">
          {navItem('Catalog', { name: 'home' }, <BookOpen className="w-4 h-4" />, route.name === 'home')}
          {navItem('My Library', { name: 'library' }, <Library className="w-4 h-4" />, route.name === 'library')}
          {user?.role === 'admin' &&
            navItem('Owner Desk', { name: 'admin' }, <LayoutDashboard className="w-4 h-4" />, route.name === 'admin')}
        </div>
      )}
    </header>
  );
}
