import React, { useEffect, useState, useCallback } from 'react';
import { BookOpen, Clock, Package, CheckCircle2, RotateCcw, Library, Receipt, Lock } from 'lucide-react';
import { api } from '../lib/api.js';
import { formatDate, formatPrice, daysUntil, modeLabel } from '../lib/format.js';
import { useApp } from '../context/AppContext.jsx';
import BookCover from '../components/BookCover.jsx';

export default function MyLibrary({ navigate }) {
  const { user, openAuth, toast } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState('rentals'); // rentals | ebooks | orders

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await api.getMyLibrary();
      setData(res);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleReturn = async (item) => {
    try {
      const res = await api.returnRental(item.id);
      if (res.status === 'returned') {
        toast(`Ended digital pass for "${item.book_title}".`, 'success');
      } else {
        toast(`Return requested for "${item.book_title}". Owner will confirm receipt.`, 'success');
      }
      load();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="w-14 h-14 rounded-2xl bg-[#F2ECE1] border border-[#E5DCCD] flex items-center justify-center mx-auto mb-4">
          <Lock className="w-6 h-6 text-[#9E4A35]" />
        </div>
        <h1 className="font-editorial text-3xl font-medium text-[#1F1C18]">Sign in to view your library</h1>
        <p className="mt-2 text-sm text-[#665E52]">
          All your owned eBooks, active physical & digital rentals, and receipts live here.
        </p>
        <button
          type="button"
          onClick={() => openAuth('login')}
          className="mt-6 px-6 py-3 rounded-full bg-[#1F1C18] hover:bg-[#9E4A35] text-white text-sm font-medium transition-colors cursor-pointer"
        >
          Sign in / Create account
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.12em] font-semibold text-[#9E4A35] mb-1.5">
            <Library className="w-3.5 h-3.5" />
            Personal Shelf
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#1F1C18]">
            {user.name}’s Library
          </h1>
        </div>
        <button
          type="button"
          onClick={() => navigate({ name: 'home' })}
          className="self-start sm:self-auto px-4 py-2 rounded-full bg-white border border-[#DCD2C1] hover:border-[#9E4A35] text-sm font-medium text-[#1F1C18] cursor-pointer"
        >
          Browse more books
        </button>
      </div>

      {/* Pending UPI Verification notice */}
      {data?.pendingItems?.length > 0 && (
        <div className="mb-6 p-4 rounded-2xl bg-[#FBF1E3] border border-[#EED3AC] flex items-start gap-3">
          <Clock className="w-5 h-5 text-[#9A5B1F] shrink-0 mt-0.5" />
          <div className="text-sm text-[#5C3A16]">
            <span className="font-semibold">
              {data.pendingItems.length} item{data.pendingItems.length === 1 ? '' : 's'} waiting for UPI verification.
            </span>{' '}
            Once the store owner checks your UTR reference and verifies the transfer, digital eBooks and rental passes unlock automatically right here.
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E5DCCD] mb-8 overflow-x-auto">
        {[
          { key: 'rentals', label: 'Active Rentals', count: data?.activeRentals?.length || 0, icon: Clock },
          { key: 'ebooks', label: 'Owned eBooks', count: data?.ownedDigital?.length || 0, icon: BookOpen },
          { key: 'orders', label: 'Order History', count: data?.orders?.length || 0, icon: Receipt },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              tab === t.key
                ? 'border-[#9E4A35] text-[#1F1C18]'
                : 'border-transparent text-[#665E52] hover:text-[#1F1C18]'
            }`}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
            <span className="px-2 py-0.5 rounded-full text-[11px] bg-[#EAE2D4] text-[#524A3F]">
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {loading || !data ? (
        <div className="py-12 text-center text-sm text-[#665E52]">Loading your shelf...</div>
      ) : tab === 'rentals' ? (
        data.activeRentals.length === 0 ? (
          <div className="py-16 text-center rounded-2xl bg-[#F2ECE1]/60 border border-[#E5DCCD]">
            <Clock className="w-8 h-8 text-[#9A8E7E] mx-auto mb-3" />
            <h3 className="font-editorial text-2xl text-[#1F1C18]">No active rentals</h3>
            <p className="mt-1 text-sm text-[#665E52]">Rent a physical copy or 7/14/30-day eBook pass from the catalog.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {data.activeRentals.map((item) => {
              const left = daysUntil(item.due_at);
              const isDigital = item.mode === 'rent_digital';
              return (
                <div
                  key={item.id}
                  className="p-5 rounded-2xl bg-white border border-[#E5DCCD] flex gap-4 shadow-xs"
                >
                  <div className="w-20 shrink-0">
                    <BookCover
                      title={item.book_title}
                      author={item.book_author}
                      palette={item.cover_palette}
                      coverUrl={item.cover_url}
                      size="sm"
                    />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          isDigital ? 'bg-[#E5ECE7] text-[#2F5241]' : 'bg-[#FBF1E3] text-[#9A5B1F]'
                        }`}
                      >
                        {isDigital ? <BookOpen className="w-3 h-3" /> : <Package className="w-3 h-3" />}
                        {isDigital ? 'Digital Pass' : 'Physical Rental'}
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          item.status === 'return_requested'
                            ? 'text-[#9A5B1F]'
                            : left !== null && left <= 3
                              ? 'text-[#9E4A35]'
                              : 'text-[#2F5241]'
                        }`}
                      >
                        {item.status === 'return_requested'
                          ? 'Return requested'
                          : left === null
                            ? 'Active'
                            : left > 0
                              ? `${left} day${left === 1 ? '' : 's'} left`
                              : 'Due today'}
                      </span>
                    </div>

                    <h3 className="mt-2 font-editorial text-xl font-medium text-[#1F1C18] leading-snug line-clamp-2">
                      {item.book_title}
                    </h3>
                    <p className="text-xs text-[#665E52]">{item.book_author}</p>
                    <p className="mt-1.5 text-xs text-[#665E52]">
                      Due: <span className="font-medium text-[#1F1C18]">{formatDate(item.due_at)}</span> · Order {item.order_number}
                    </p>

                    <div className="mt-auto pt-3 flex flex-wrap gap-2">
                      {isDigital && item.book_id && (
                        <button
                          type="button"
                          onClick={() => navigate({ name: 'reader', id: item.book_id })}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#2F5241] hover:bg-[#233F32] text-white text-xs font-semibold cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          Read now
                        </button>
                      )}
                      {item.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => handleReturn(item)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#F2ECE1] hover:bg-[#E5DCCD] text-[#1F1C18] text-xs font-medium cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          {isDigital ? 'End pass early' : 'Request return'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : tab === 'ebooks' ? (
        data.ownedDigital.length === 0 ? (
          <div className="py-16 text-center rounded-2xl bg-[#F2ECE1]/60 border border-[#E5DCCD]">
            <BookOpen className="w-8 h-8 text-[#9A8E7E] mx-auto mb-3" />
            <h3 className="font-editorial text-2xl text-[#1F1C18]">No owned eBooks yet</h3>
            <p className="mt-1 text-sm text-[#665E52]">Buy any digital edition to keep and read it anytime.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {data.ownedDigital.map((item) => (
              <div key={item.id} className="p-4 rounded-2xl bg-white border border-[#E5DCCD] flex flex-col">
                <div className="w-[74%] mx-auto mb-4">
                  <BookCover
                    title={item.book_title}
                    author={item.book_author}
                    palette={item.cover_palette}
                    coverUrl={item.cover_url}
                    size="md"
                  />
                </div>
                <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2F5241]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Owned forever
                </div>
                <h3 className="mt-1 font-editorial text-lg font-medium text-[#1F1C18] line-clamp-2">
                  {item.book_title}
                </h3>
                <p className="text-xs text-[#665E52] mb-4">{item.book_author}</p>
                <button
                  type="button"
                  disabled={!item.book_id}
                  onClick={() => navigate({ name: 'reader', id: item.book_id })}
                  className="mt-auto w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#1F1C18] hover:bg-[#9E4A35] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Open reader
                </button>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="space-y-4">
          {data.orders.length === 0 ? (
            <div className="py-16 text-center rounded-2xl bg-[#F2ECE1]/60 border border-[#E5DCCD]">
              <Receipt className="w-8 h-8 text-[#9A8E7E] mx-auto mb-3" />
              <h3 className="font-editorial text-2xl text-[#1F1C18]">No orders yet</h3>
            </div>
          ) : (
            data.orders.map((order) => (
              <div key={order.id} className="rounded-2xl bg-white border border-[#E5DCCD] overflow-hidden">
                <div className="px-5 py-3.5 bg-[#F6F2EA] border-b border-[#EAE2D4] flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="font-semibold text-[#1F1C18]">{order.order_number}</span>
                    <span className="text-[#665E52]">{formatDate(order.created_at)}</span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-white border border-[#DCD2C1] text-[#524A3F]">
                      {order.status.replace('_', ' ')}
                    </span>
                    {order.upi_reference && (
                      <span className="text-[11px] font-mono text-[#665E52]">
                        UTR: {order.upi_reference}
                      </span>
                    )}
                  </div>
                  <span className="font-semibold text-[#1F1C18]">{formatPrice(order.total)}</span>
                </div>
                <div className="divide-y divide-[#F2ECE1]">
                  {order.items.map((item) => (
                    <div key={item.id} className="px-5 py-3 flex items-center justify-between gap-3 text-sm">
                      <div className="min-w-0">
                        <div className="font-medium text-[#1F1C18] truncate">{item.book_title}</div>
                        <div className="text-xs text-[#665E52]">
                          {modeLabel(item.mode, item.rental_days)} · Qty {item.quantity}
                        </div>
                      </div>
                      <span className="font-medium text-[#1F1C18] shrink-0">{formatPrice(item.line_total)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
