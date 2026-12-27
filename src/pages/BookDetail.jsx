import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Package,
  Tablet,
  ShoppingBag,
  Check,
  Lock,
  Star,
  Calendar,
  Hash,
  Layers,
  Globe,
} from 'lucide-react';
import { api } from '../lib/api.js';
import { formatPrice, formatDate } from '../lib/format.js';
import { useApp } from '../context/AppContext.jsx';
import BookCover from '../components/BookCover.jsx';

export default function BookDetail({ bookId, navigate }) {
  const { addToCart, user } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Interactive selector state: action ('use' | 'buy'), format ('digital' | 'physical'), days (7|14|30)
  const [action, setAction] = useState('use');
  const [format, setFormat] = useState('digital');
  const [days, setDays] = useState(14);

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .getBook(bookId)
      .then((res) => {
        setData(res);
        const b = res.book;
        if (b.digital_available) {
          setFormat('digital');
        } else if (b.physical_available) {
          setFormat('physical');
        }
        setAction('use');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [bookId, user?.id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="animate-pulse grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 h-[480px] rounded-2xl bg-[#EAE2D4]" />
          <div className="lg:col-span-7 space-y-4">
            <div className="h-6 w-28 bg-[#EAE2D4] rounded" />
            <div className="h-12 w-3/4 bg-[#EAE2D4] rounded" />
            <div className="h-24 w-full bg-[#EAE2D4] rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h2 className="font-editorial text-3xl text-[#1F1C18]">Book not found</h2>
        <p className="mt-2 text-sm text-[#665E52]">{error}</p>
        <button
          type="button"
          onClick={() => navigate({ name: 'home' })}
          className="mt-6 px-5 py-2.5 rounded-full bg-[#1F1C18] text-white text-sm cursor-pointer"
        >
          Back to catalog
        </button>
      </div>
    );
  }

  const { book, chapters, digitalAccess } = data;
  const printInStock = book.physical_available && book.physical_stock > 0;
  const mode = `${action === 'use' ? 'rent' : 'buy'}_${format}`;

  const getPrice = () => {
    if (format === 'physical') {
      if (action === 'buy') return book.physical_buy_price;
      if (days === 7) return book.physical_rent_7d;
      if (days === 14) return book.physical_rent_14d;
      return book.physical_rent_30d;
    }
    if (action === 'buy') return book.digital_buy_price;
    if (days === 7) return book.digital_rent_7d;
    if (days === 14) return book.digital_rent_14d;
    return book.digital_rent_30d;
  };

  const selectedPrice = getPrice();
  const canAdd =
    format === 'digital' ? book.digital_available : book.physical_available && book.physical_stock > 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <button
        type="button"
        onClick={() => navigate({ name: 'home' })}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#665E52] hover:text-[#1F1C18] mb-7 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to catalog
      </button>

      <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left: Cover showcase */}
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="rounded-2xl bg-[#F2ECE1] border border-[#E5DCCD] p-8 sm:p-12 flex items-center justify-center">
            <div className="w-full max-w-[280px]">
              <BookCover
                title={book.title}
                author={book.author}
                category={book.category}
                palette={book.cover_palette}
                coverUrl={book.cover_url}
                size="lg"
              />
            </div>
          </div>

          {/* Preview button */}
          {book.digital_available && chapters.length > 0 && (
            <button
              type="button"
              onClick={() => navigate({ name: 'reader', id: book.id })}
              className={`mt-4 w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                digitalAccess.hasAccess
                  ? 'bg-[#2F5241] hover:bg-[#233F32] text-white'
                  : 'bg-white hover:bg-[#F2ECE1] text-[#1F1C18] border border-[#DCD2C1]'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              {digitalAccess.hasAccess
                ? digitalAccess.accessType === 'owned'
                  ? 'Open Your eBook'
                  : digitalAccess.accessType === 'admin'
                    ? 'Open Reader (Owner Preview)'
                    : `Continue Reading (until ${formatDate(digitalAccess.dueAt)})`
                : 'Read Free Preview (Chapter 1)'}
            </button>
          )}
        </div>

        {/* Right: Info & interactive Buy vs Use box */}
        <div className="lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2.5 mb-3">
            <span className="px-2.5 py-0.5 rounded-full bg-[#E8DFD1] text-[#524A3F] text-xs font-semibold uppercase tracking-[0.06em]">
              {book.category}
            </span>
            <span className="inline-flex items-center gap-1 text-sm font-medium text-[#1F1C18]">
              <Star className="w-4 h-4 fill-[#C88A3B] text-[#C88A3B]" />
              {Number(book.rating || 4.7).toFixed(1)}
            </span>
            {printInStock ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E5ECE7] text-[#2F5241] text-xs font-medium">
                <Check className="w-3 h-3" />
                {book.physical_stock} print {book.physical_stock === 1 ? 'copy' : 'copies'} in stock
              </span>
            ) : (
              book.physical_available && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#F4E7E4] text-[#8E3524] text-xs font-medium">
                  Print sold out
                </span>
              )
            )}
          </div>

          <h1 className="font-editorial text-3xl sm:text-5xl leading-[1.08] font-medium text-[#1F1C18]">
            {book.title}
          </h1>
          {book.subtitle && (
            <p className="mt-2 font-editorial italic text-xl text-[#665E52]">{book.subtitle}</p>
          )}
          <p className="mt-2 text-sm text-[#5C5348]">
            by <span className="font-semibold text-[#1F1C18]">{book.author}</span>
            {book.publisher ? ` · ${book.publisher}` : ''}
            {book.year ? ` (${book.year})` : ''}
          </p>

          <p className="mt-5 text-[15px] leading-relaxed text-[#463F36]">{book.description}</p>

          {/* Interactive Purchase / Use Card */}
          <div className="mt-7 rounded-2xl bg-white border border-[#E0D6C5] shadow-sm overflow-hidden">
            {/* Step 1: Use vs Buy tabs */}
            <div className="grid grid-cols-2 border-b border-[#EAE2D4]">
              <button
                type="button"
                onClick={() => setAction('use')}
                className={`px-5 py-4 text-left transition-colors cursor-pointer relative ${
                  action === 'use' ? 'bg-[#FAF7F2]' : 'bg-white hover:bg-[#FAF7F2]/60'
                }`}
              >
                <div className="text-xs uppercase tracking-[0.1em] font-semibold text-[#2F5241]">
                  Use it
                </div>
                <div className="mt-0.5 font-editorial text-xl font-medium text-[#1F1C18]">
                  Rent or Read
                </div>
                <div className="text-xs text-[#665E52]">Lower cost · 7, 14, or 30 days</div>
                {action === 'use' && <div className="absolute bottom-0 inset-x-0 h-[2.5px] bg-[#2F5241]" />}
              </button>

              <button
                type="button"
                onClick={() => setAction('buy')}
                className={`px-5 py-4 text-left border-l border-[#EAE2D4] transition-colors cursor-pointer relative ${
                  action === 'buy' ? 'bg-[#FAF7F2]' : 'bg-white hover:bg-[#FAF7F2]/60'
                }`}
              >
                <div className="text-xs uppercase tracking-[0.1em] font-semibold text-[#9E4A35]">
                  Buy it
                </div>
                <div className="mt-0.5 font-editorial text-xl font-medium text-[#1F1C18]">
                  Own Forever
                </div>
                <div className="text-xs text-[#665E52]">No return date · yours to keep</div>
                {action === 'buy' && <div className="absolute bottom-0 inset-x-0 h-[2.5px] bg-[#9E4A35]" />}
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              {/* Step 2: Format toggle */}
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.1em] text-[#7A7063] mb-2.5">
                  Choose format
                </div>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={!book.digital_available}
                    onClick={() => setFormat('digital')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      format === 'digital'
                        ? 'border-[#1F1C18] bg-[#FAF7F2] ring-1 ring-[#1F1C18]'
                        : 'border-[#E5DCCD] hover:border-[#C5B9A6]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1F1C18]">
                        <Tablet className="w-4 h-4 text-[#2F5241]" />
                        Digital eBook
                      </span>
                      {book.digital_available && (
                        <span className="text-xs font-semibold text-[#2F5241]">
                          {formatPrice(
                            action === 'buy'
                              ? book.digital_buy_price
                              : days === 7
                                ? book.digital_rent_7d
                                : days === 14
                                  ? book.digital_rent_14d
                                  : book.digital_rent_30d
                          )}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#665E52]">
                      {book.digital_available
                        ? 'Read immediately in our online reader'
                        : 'Not offered in digital format'}
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={!book.physical_available}
                    onClick={() => setFormat('physical')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      format === 'physical'
                        ? 'border-[#1F1C18] bg-[#FAF7F2] ring-1 ring-[#1F1C18]'
                        : 'border-[#E5DCCD] hover:border-[#C5B9A6]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1F1C18]">
                        <Package className="w-4 h-4 text-[#9E4A35]" />
                        Physical Copy
                      </span>
                      {book.physical_available && (
                        <span className="text-xs font-semibold text-[#1F1C18]">
                          {formatPrice(
                            action === 'buy'
                              ? book.physical_buy_price
                              : days === 7
                                ? book.physical_rent_7d
                                : days === 14
                                  ? book.physical_rent_14d
                                  : book.physical_rent_30d
                          )}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#665E52]">
                      {!book.physical_available
                        ? 'Digital only title'
                        : book.physical_stock > 0
                          ? `Condition: ${book.condition} · ${book.physical_stock} available`
                          : 'Currently out of stock'}
                    </p>
                  </button>
                </div>
              </div>

              {/* Step 3: Duration pills when renting/using */}
              {action === 'use' && (
                <div>
                  <div className="text-xs font-semibold uppercase tracking-[0.1em] text-[#7A7063] mb-2.5">
                    Rental duration
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[7, 14, 30].map((d) => {
                      const p =
                        format === 'digital'
                          ? d === 7
                            ? book.digital_rent_7d
                            : d === 14
                              ? book.digital_rent_14d
                              : book.digital_rent_30d
                          : d === 7
                            ? book.physical_rent_7d
                            : d === 14
                              ? book.physical_rent_14d
                              : book.physical_rent_30d;
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setDays(d)}
                          className={`py-2.5 px-3 rounded-xl border text-center transition-colors cursor-pointer ${
                            days === d
                              ? 'bg-[#2F5241] border-[#2F5241] text-white'
                              : 'bg-[#FAF7F2] border-[#E5DCCD] text-[#1F1C18] hover:border-[#2F5241]'
                          }`}
                        >
                          <div className="text-sm font-semibold">{d} days</div>
                          <div className={`text-xs ${days === d ? 'text-white/85' : 'text-[#665E52]'}`}>
                            {formatPrice(p)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* CTA */}
              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#EAE2D4]">
                <div>
                  <div className="text-xs text-[#665E52]">
                    {action === 'use'
                      ? `${format === 'digital' ? 'Digital pass' : 'Physical rental'} · ${days} days`
                      : `${format === 'digital' ? 'Own eBook permanently' : 'Purchase print copy'}`}
                  </div>
                  <div className="font-editorial text-3xl font-medium text-[#1F1C18]">
                    {formatPrice(selectedPrice)}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canAdd}
                  onClick={() => addToCart(book, mode, action === 'use' ? days : null, selectedPrice)}
                  className={`inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl text-sm font-semibold transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${
                    action === 'use'
                      ? 'bg-[#2F5241] hover:bg-[#233F32] text-white'
                      : 'bg-[#9E4A35] hover:bg-[#823927] text-white'
                  }`}
                >
                  <ShoppingBag className="w-4 h-4" />
                  {!canAdd
                    ? 'Currently unavailable'
                    : action === 'use'
                      ? `Add ${days}-day rental`
                      : 'Buy & add to bag'}
                </button>
              </div>
            </div>
          </div>

          {/* Chapters / Table of Contents */}
          {chapters.length > 0 && (
            <div className="mt-10">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-editorial text-2xl font-medium text-[#1F1C18]">Inside the eBook</h2>
                <span className="text-xs text-[#665E52]">{chapters.length} chapters available</span>
              </div>
              <div className="rounded-xl bg-white border border-[#E5DCCD] divide-y divide-[#F2ECE1]">
                {chapters.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => navigate({ name: 'reader', id: book.id, chapter: ch.chapter_order })}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#FAF7F2] transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {ch.unlocked ? (
                        <BookOpen className="w-4 h-4 text-[#2F5241] shrink-0" />
                      ) : (
                        <Lock className="w-4 h-4 text-[#9A8E7E] shrink-0" />
                      )}
                      <span className="text-sm font-medium text-[#1F1C18] truncate">{ch.title}</span>
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                        ch.is_preview
                          ? 'bg-[#E5ECE7] text-[#2F5241]'
                          : ch.unlocked
                            ? 'bg-[#F2ECE1] text-[#1F1C18]'
                            : 'bg-[#F6F2EB] text-[#7A7063]'
                      }`}
                    >
                      {ch.is_preview ? 'Free preview' : ch.unlocked ? 'Unlocked' : 'Rent / Buy'}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Specs Grid */}
          <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { icon: Layers, label: 'Pages', value: book.pages || '—' },
              { icon: Calendar, label: 'Year', value: book.year || '—' },
              { icon: Globe, label: 'Language', value: book.language || 'English' },
              { icon: Hash, label: 'ISBN', value: book.isbn || '—' },
            ].map((s) => (
              <div key={s.label} className="p-3.5 rounded-xl bg-[#F2ECE1]/70 border border-[#E5DCCD]">
                <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.08em] text-[#7A7063] font-medium">
                  <s.icon className="w-3.5 h-3.5" />
                  {s.label}
                </div>
                <div className="mt-1 text-sm font-semibold text-[#1F1C18] truncate">{s.value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
