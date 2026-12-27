import React, { useState, useEffect } from 'react';
import { BookOpen } from 'lucide-react';
import Navbar from './components/Navbar.jsx';
import CartDrawer from './components/CartDrawer.jsx';
import AuthModal from './components/AuthModal.jsx';
import ToastHost from './components/ToastHost.jsx';
import Home from './pages/Home.jsx';
import BookDetail from './pages/BookDetail.jsx';
import Reader from './pages/Reader.jsx';
import MyLibrary from './pages/MyLibrary.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import { useApp } from './context/AppContext.jsx';

function parseHash() {
  const hash = window.location.hash.replace(/^#/, '') || '/';
  const bookMatch = /^\/book\/(\d+)$/.exec(hash);
  if (bookMatch) return { name: 'book', id: Number(bookMatch[1]) };
  const readMatch = /^\/read\/(\d+)(?:\/(\d+))?$/.exec(hash);
  if (readMatch) return { name: 'reader', id: Number(readMatch[1]), chapter: Number(readMatch[2] || 1) };
  if (hash === '/library') return { name: 'library' };
  if (hash === '/admin') return { name: 'admin' };
  return { name: 'home' };
}

function toHash(route) {
  if (route.name === 'book') return `#/book/${route.id}`;
  if (route.name === 'reader') return `#/read/${route.id}/${route.chapter || 1}`;
  if (route.name === 'library') return '#/library';
  if (route.name === 'admin') return '#/admin';
  return '#/';
}

export default function App() {
  const [route, setRoute] = useState(parseHash);
  const { openAuth, user } = useApp();

  useEffect(() => {
    const onHash = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = (next) => {
    window.location.hash = toHash(next);
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const isReader = route.name === 'reader';

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1F1C18]">
      {!isReader && <Navbar route={route} navigate={navigate} />}

      <main className="flex-1">
        {route.name === 'home' && <Home navigate={navigate} />}
        {route.name === 'book' && <BookDetail bookId={route.id} navigate={navigate} />}
        {route.name === 'reader' && (
          <Reader bookId={route.id} initialChapter={route.chapter || 1} navigate={navigate} />
        )}
        {route.name === 'library' && <MyLibrary navigate={navigate} />}
        {route.name === 'admin' && <AdminDashboard navigate={navigate} />}
      </main>

      {!isReader && (
        <footer className="mt-16 border-t border-[#E5DCCD] bg-[#F2ECE1]/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded bg-[#1F1C18] text-[#FAF7F2] flex items-center justify-center">
                  <BookOpen className="w-3.5 h-3.5" />
                </span>
                <span className="font-editorial text-xl font-semibold text-[#1F1C18]">Folio</span>
              </div>
              <p className="mt-2 text-xs text-[#665E52] max-w-sm">
                Independent book shelf where every available title can be bought to keep or rented to use — in print or inside the browser.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#524A3F]">
              <button type="button" onClick={() => navigate({ name: 'home' })} className="hover:text-[#9E4A35] cursor-pointer">
                Catalog
              </button>
              <button type="button" onClick={() => navigate({ name: 'library' })} className="hover:text-[#9E4A35] cursor-pointer">
                My Library
              </button>
              <button
                type="button"
                onClick={() => (user?.role === 'admin' ? navigate({ name: 'admin' }) : openAuth('login'))}
                className="hover:text-[#9E4A35] cursor-pointer"
              >
                Owner Desk
              </button>
              <span className="text-[#8D8272]">Local SQLite demo</span>
            </div>
          </div>
        </footer>
      )}

      <CartDrawer navigate={navigate} />
      <AuthModal />
      <ToastHost />
    </div>
  );
}
