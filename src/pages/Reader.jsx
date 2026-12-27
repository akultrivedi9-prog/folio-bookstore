import React, { useEffect, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Lock, List, Sun, Moon, BookOpen, ShoppingBag } from 'lucide-react';
import { api } from '../lib/api.js';
import { formatPrice, formatDate } from '../lib/format.js';
import { useApp } from '../context/AppContext.jsx';

export default function Reader({ bookId, initialChapter = 1, navigate }) {
  const { addToCart, user } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(Math.max(0, initialChapter - 1));
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useState('paper'); // paper | sepia | night
  const [fontSize, setFontSize] = useState(19);

  useEffect(() => {
    setLoading(true);
    api
      .readBook(bookId)
      .then((res) => {
        setData(res);
        setActiveIndex(Math.min(Math.max(0, initialChapter - 1), Math.max(0, res.chapters.length - 1)));
      })
      .finally(() => setLoading(false));
  }, [bookId, initialChapter, user?.id]);

  const themes = {
    paper: { bg: 'bg-[#FAF7F2]', text: 'text-[#1F1C18]', muted: 'text-[#665E52]', border: 'border-[#E5DCCD]', panel: 'bg-white' },
    sepia: { bg: 'bg-[#F1E6D2]', text: 'text-[#3A2E21]', muted: 'text-[#73614D]', border: 'border-[#DCCBB0]', panel: 'bg-[#F8F1E3]' },
    night: { bg: 'bg-[#191816]', text: 'text-[#E7E2D8]', muted: 'text-[#9F988C]', border: 'border-[#2E2B27]', panel: 'bg-[#211F1C]' },
  };
  const t = themes[theme];

  if (loading) {
    return (
      <div className={`min-h-[80vh] flex items-center justify-center ${t.bg} ${t.muted}`}>
        Opening book...
      </div>
    );
  }

  if (!data || !data.chapters.length) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <BookOpen className="w-8 h-8 text-[#9A8E7E] mx-auto mb-3" />
        <h2 className="font-editorial text-2xl text-[#1F1C18]">No digital chapters available</h2>
        <button
          type="button"
          onClick={() => navigate({ name: 'book', id: bookId })}
          className="mt-5 px-5 py-2.5 rounded-full bg-[#1F1C18] text-white text-sm cursor-pointer"
        >
          Back to book details
        </button>
      </div>
    );
  }

  const { book, chapters, digitalAccess } = data;
  const chapter = chapters[activeIndex];
  const progress = Math.round(((activeIndex + 1) / chapters.length) * 100);

  return (
    <div className={`min-h-screen transition-colors duration-200 ${t.bg} ${t.text}`}>
      {/* Sticky reader toolbar */}
      <div className={`sticky top-0 z-30 border-b ${t.border} ${t.panel}/95 backdrop-blur-sm`}>
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => navigate({ name: 'book', id: book.id })}
              className={`p-1.5 rounded-lg hover:bg-black/5 cursor-pointer ${t.muted}`}
              title="Back to book"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              className={`p-1.5 rounded-lg hover:bg-black/5 cursor-pointer ${t.muted}`}
              title="Chapters"
            >
              <List className="w-5 h-5" />
            </button>
            <div className="min-w-0 pl-1">
              <div className="font-editorial text-sm sm:text-base font-medium truncate">{book.title}</div>
              <div className={`text-[11px] truncate ${t.muted}`}>
                {digitalAccess.hasAccess
                  ? digitalAccess.accessType === 'rented'
                    ? `Active pass until ${formatDate(digitalAccess.dueAt)}`
                    : digitalAccess.accessType === 'admin'
                      ? 'Owner full preview'
                      : 'Owned in your library'
                  : digitalAccess.accessType === 'pending_verification'
                    ? 'UPI payment pending owner verification'
                    : 'Free sample · Chapter 1 only — pay to unlock'}
              </div>
            </div>
          </div>

          {/* Reading controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div className={`hidden sm:flex items-center rounded-lg border ${t.border} overflow-hidden`}>
              <button
                type="button"
                onClick={() => setFontSize((s) => Math.max(15, s - 2))}
                className="px-2 py-1 text-xs font-medium hover:bg-black/5 cursor-pointer"
                title="Smaller text"
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => setFontSize((s) => Math.min(27, s + 2))}
                className="px-2 py-1 text-sm font-medium hover:bg-black/5 cursor-pointer"
                title="Larger text"
              >
                A+
              </button>
            </div>

            <div className={`flex items-center rounded-lg border ${t.border} p-0.5`}>
              <button
                type="button"
                onClick={() => setTheme('paper')}
                className={`p-1.5 rounded cursor-pointer ${theme === 'paper' ? 'bg-[#EAE2D4] text-[#1F1C18]' : t.muted}`}
                title="Paper"
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTheme('sepia')}
                className={`p-1.5 rounded cursor-pointer flex items-center justify-center ${theme === 'sepia' ? 'bg-[#DCCBB0]' : 'hover:bg-black/5'}`}
                title="Sepia"
                aria-label="Sepia theme"
              >
                <span className="w-3.5 h-3.5 rounded-full bg-[#D7BE98] border border-[#8E7554]/50 block" />
              </button>
              <button
                type="button"
                onClick={() => setTheme('night')}
                className={`p-1.5 rounded cursor-pointer ${theme === 'night' ? 'bg-[#36322D] text-[#E7E2D8]' : t.muted}`}
                title="Night"
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Reading progress hairline */}
        <div className="h-[2px] w-full bg-black/5">
          <div className="h-full bg-[#9E4A35] transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {/* Chapter Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
          <aside className={`relative z-10 w-72 max-w-[85vw] h-full ${t.panel} border-r ${t.border} p-5 overflow-y-auto`}>
            <h3 className="font-editorial text-xl font-medium mb-4">Chapters</h3>
            <div className="space-y-1">
              {chapters.map((ch, idx) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    setActiveIndex(idx);
                    setSidebarOpen(false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`w-full px-3 py-2.5 rounded-lg text-left text-sm flex items-center justify-between gap-2 cursor-pointer ${
                    idx === activeIndex ? 'bg-[#9E4A35] text-white' : 'hover:bg-black/5'
                  }`}
                >
                  <span className="truncate">{ch.title}</span>
                  {!ch.unlocked && <Lock className="w-3.5 h-3.5 shrink-0 opacity-70" />}
                </button>
              ))}
            </div>
          </aside>
        </div>
      )}

      {/* Main prose */}
      <div className="max-w-[68ch] mx-auto px-5 sm:px-6 py-12 sm:py-16">
        <div className={`text-xs uppercase tracking-[0.16em] font-medium mb-3 ${t.muted}`}>
          Chapter {chapter.chapter_order} of {chapters.length}
        </div>
        <h1 className="font-editorial text-3xl sm:text-4xl font-medium leading-tight mb-8">
          {chapter.title}
        </h1>

        {chapter.unlocked ? (
          <article
            className="font-editorial leading-[1.78] space-y-6"
            style={{ fontSize: `${fontSize}px` }}
          >
            {chapter.content.split(/\n\s*\n/).map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </article>
        ) : (
          <div className={`rounded-2xl border ${t.border} ${t.panel} p-8 sm:p-10 text-center`}>
            <div className="w-12 h-12 rounded-full bg-[#9E4A35]/12 text-[#9E4A35] flex items-center justify-center mx-auto mb-4">
              <Lock className="w-5 h-5" />
            </div>
            <h2 className="font-editorial text-2xl font-medium">Keep reading this book</h2>
            <p className={`mt-2 text-sm max-w-md mx-auto ${t.muted}`}>
              You’ve reached the end of the free preview. Rent a 7-day digital pass to use this book immediately, or buy the eBook to keep it permanently.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => addToCart(book, 'rent_digital', 7, book.digital_rent_7d)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#2F5241] hover:bg-[#233F32] text-white text-sm font-semibold cursor-pointer"
              >
                Use 7 days · {formatPrice(book.digital_rent_7d)}
              </button>
              <button
                type="button"
                onClick={() => addToCart(book, 'buy_digital', null, book.digital_buy_price)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#9E4A35] hover:bg-[#823927] text-white text-sm font-semibold cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                Buy eBook · {formatPrice(book.digital_buy_price)}
              </button>
            </div>
          </div>
        )}

        {/* Chapter navigation */}
        <div className={`mt-14 pt-6 border-t ${t.border} flex items-center justify-between gap-4`}>
          <button
            type="button"
            disabled={activeIndex === 0}
            onClick={() => {
              setActiveIndex((i) => Math.max(0, i - 1));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`inline-flex items-center gap-1.5 text-sm font-medium disabled:opacity-35 cursor-pointer ${t.muted} hover:opacity-100`}
          >
            <ChevronLeft className="w-4 h-4" />
            Previous chapter
          </button>

          <button
            type="button"
            disabled={activeIndex >= chapters.length - 1}
            onClick={() => {
              setActiveIndex((i) => Math.min(chapters.length - 1, i + 1));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-1.5 text-sm font-medium disabled:opacity-35 cursor-pointer text-[#9E4A35] hover:underline"
          >
            Next chapter
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
