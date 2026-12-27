import React, { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  BookOpen,
  IndianRupee,
  AlertTriangle,
  Clock,
  CheckCircle2,
  XCircle,
  Minus,
  ShieldCheck,
  Package,
  Settings,
  Mail,
  Send,
  Smartphone,
} from 'lucide-react';
import { api } from '../lib/api.js';
import { formatPrice, formatDate, formatDateTime, modeLabel } from '../lib/format.js';
import { useApp } from '../context/AppContext.jsx';
import BookCover from '../components/BookCover.jsx';
import AdminBookModal from '../components/AdminBookModal.jsx';

export default function AdminDashboard({ navigate }) {
  const { user, openAuth, toast } = useApp();
  const [tab, setTab] = useState('inventory'); // inventory | orders | settings
  const [stats, setStats] = useState(null);
  const [books, setBooks] = useState([]);
  const [orders, setOrders] = useState([]);
  const [settings, setSettings] = useState({
    store_name: 'Folio',
    upi_id: '',
    upi_payee_name: '',
    notification_email: 'sir69362@outlook.com',
    shipping_fee: '49',
    free_shipping_above: '499',
  });
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [usingDefaultPassword, setUsingDefaultPassword] = useState(false);
  const [emailLogs, setEmailLogs] = useState([]);
  const [secForm, setSecForm] = useState({ currentPassword: '', newEmail: '', newPassword: '' });
  const [savingSecurity, setSavingSecurity] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);

  const loadAll = useCallback(async () => {
    if (user?.role !== 'admin') return;
    setLoading(true);
    try {
      const [s, b, o, st, logs] = await Promise.all([
        api.getAdminStats(),
        api.getBooks({ sort: 'newest' }),
        api.getAdminOrders(),
        api.getAdminSettings(),
        api.getEmailLogs(),
      ]);
      setStats(s);
      setBooks(b.books);
      setOrders(o.orders);
      setSettings(st.settings);
      setSmtpConfigured(st.smtpConfigured);
      setUsingDefaultPassword(Boolean(st.usingDefaultPassword));
      setEmailLogs(logs.logs);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const adjustStock = async (book, delta) => {
    const next = Math.max(0, Number(book.physical_stock) + delta);
    try {
      await api.updateBookStock(book.id, next);
      setBooks((prev) => prev.map((b) => (b.id === book.id ? { ...b, physical_stock: next } : b)));
      api.getAdminStats().then(setStats).catch(() => {});
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const handleDelete = async (book) => {
    if (!confirm(`Delete "${book.title}" permanently from your catalog?`)) return;
    try {
      await api.deleteBook(book.id);
      toast(`Removed "${book.title}".`, 'info');
      loadAll();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const handleVerifyPayment = async (order) => {
    try {
      await api.verifyOrderPayment(order.id);
      toast(`Verified payment for ${order.order_number}. Digital access unlocked!`, 'success');
      loadAll();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const handleRejectPayment = async (order) => {
    if (!confirm(`Reject payment and cancel order ${order.order_number}? Physical stock will be restored.`)) return;
    try {
      await api.rejectOrderPayment(order.id);
      toast(`Order ${order.order_number} cancelled & stock restored.`, 'info');
      loadAll();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const handleOrderStatus = async (orderId, status) => {
    try {
      await api.updateOrderStatus(orderId, status);
      toast('Order status updated.', 'success');
      loadAll();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const handleConfirmReturn = async (itemId) => {
    try {
      await api.confirmItemReturn(itemId);
      toast('Rental marked returned & physical stock restored!', 'success');
      loadAll();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await api.updateAdminSettings(settings);
      toast('Store, UPI & notification settings saved.', 'success');
      loadAll();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSendTestEmail = async () => {
    setTestingEmail(true);
    try {
      const res = await api.sendTestEmail();
      if (res.delivered) {
        toast(`Test email sent to ${res.toEmail}!`, 'success');
      } else {
        toast(`Logged locally for ${res.toEmail}. Add SMTP credentials in .env to send live emails.`, 'info');
      }
      loadAll();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setTestingEmail(false);
    }
  };

  const handleUpdateSecurity = async (e) => {
    e.preventDefault();
    setSavingSecurity(true);
    try {
      await api.changePassword({
        currentPassword: secForm.currentPassword,
        newEmail: secForm.newEmail.trim() || undefined,
        newPassword: secForm.newPassword || undefined,
      });
      toast('Owner login updated! Other sessions were signed out.', 'success');
      setSecForm({ currentPassword: '', newEmail: '', newPassword: '' });
      loadAll();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSavingSecurity(false);
    }
  };

  if (user?.role !== 'admin') {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="w-14 h-14 rounded-2xl bg-[#E5ECE7] border border-[#C6D7CC] flex items-center justify-center mx-auto mb-4">
          <ShieldCheck className="w-7 h-7 text-[#2F5241]" />
        </div>
        <h1 className="font-editorial text-3xl font-medium text-[#1F1C18]">Owner Desk</h1>
        <p className="mt-2 text-sm text-[#665E52]">
          Sign in with your store owner account to add books, verify UPI transfers, and configure email alerts.
        </p>
        <button
          type="button"
          onClick={() => openAuth('login')}
          className="mt-6 px-6 py-3 rounded-full bg-[#1F1C18] hover:bg-[#9E4A35] text-white text-sm font-medium cursor-pointer"
        >
          Sign in as Owner
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.12em] font-semibold text-[#2F5241] mb-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            Store Owner Console
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#1F1C18]">Owner Desk</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingBook(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#9E4A35] hover:bg-[#823927] text-white text-sm font-semibold shadow-sm cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add new book
        </button>
      </div>

      {/* Default password warning */}
      {usingDefaultPassword && (
        <div className="mb-4 p-4 rounded-2xl bg-[#F4E7E4] border border-[#E4C2BB] flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-[#6E2619] flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#8E3524] shrink-0" />
            <span>
              <strong>Security warning:</strong> You are still using the default owner password (<code>admin123</code>). Change it immediately before sharing this website.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setTab('settings')}
            className="px-3.5 py-1.5 rounded-lg bg-[#8E3524] text-white text-xs font-semibold cursor-pointer"
          >
            Change password
          </button>
        </div>
      )}

      {/* UPI setup reminder if placeholder still active */}
      {settings.upi_id === 'yourupi@okaxis' && (
        <div className="mb-6 p-4 rounded-2xl bg-[#FBF1E3] border border-[#EED3AC] flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-[#5C3A16] flex items-center gap-2.5">
            <Smartphone className="w-5 h-5 text-[#9A5B1F] shrink-0" />
            <span>
              <strong>Action needed:</strong> Replace the placeholder UPI ID (<code>yourupi@okaxis</code>) with your real UPI ID before accepting live customer payments.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setTab('settings')}
            className="px-3.5 py-1.5 rounded-lg bg-[#9A5B1F] text-white text-xs font-semibold cursor-pointer"
          >
            Set my UPI ID
          </button>
        </div>
      )}

      {/* KPI Strip */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="p-5 rounded-2xl bg-white border border-[#E5DCCD]">
            <div className="flex items-center justify-between text-xs uppercase tracking-[0.08em] text-[#7A7063] font-medium">
              <span>Verified Revenue</span>
              <IndianRupee className="w-4 h-4 text-[#2F5241]" />
            </div>
            <div className="mt-2 font-editorial text-3xl font-medium text-[#1F1C18]">
              {formatPrice(stats.revenue)}
            </div>
            <div className="mt-1 text-xs text-[#665E52]">
              Buy {formatPrice(stats.buyRevenue)} · Rent {formatPrice(stats.rentRevenue)}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-[#E5DCCD]">
            <div className="flex items-center justify-between text-xs uppercase tracking-[0.08em] text-[#7A7063] font-medium">
              <span>Pending UPI Checks</span>
              <Smartphone className="w-4 h-4 text-[#9A5B1F]" />
            </div>
            <div className="mt-2 font-editorial text-3xl font-medium text-[#1F1C18]">
              {stats.pendingPayments || 0}
            </div>
            <div className="mt-1 text-xs text-[#665E52]">Orders awaiting UTR verification</div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-[#E5DCCD]">
            <div className="flex items-center justify-between text-xs uppercase tracking-[0.08em] text-[#7A7063] font-medium">
              <span>Titles & Stock</span>
              <BookOpen className="w-4 h-4 text-[#9E4A35]" />
            </div>
            <div className="mt-2 font-editorial text-3xl font-medium text-[#1F1C18]">{stats.bookCount}</div>
            <div className="mt-1 text-xs text-[#665E52]">{stats.physicalCopies} physical copies ready</div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-[#E5DCCD]">
            <div className="flex items-center justify-between text-xs uppercase tracking-[0.08em] text-[#7A7063] font-medium">
              <span>Active Rentals</span>
              <Clock className="w-4 h-4 text-[#2F5241]" />
            </div>
            <div className="mt-2 font-editorial text-3xl font-medium text-[#1F1C18]">{stats.activeRentals}</div>
            <div className="mt-1 text-xs text-[#665E52]">
              {stats.lowStockCount} low stock · {stats.returnRequests} return req.
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E5DCCD] mb-6 overflow-x-auto">
        <button
          type="button"
          onClick={() => setTab('inventory')}
          className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'inventory'
              ? 'border-[#9E4A35] text-[#1F1C18]'
              : 'border-transparent text-[#665E52] hover:text-[#1F1C18]'
          }`}
        >
          Inventory ({books.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('orders')}
          className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer flex items-center gap-2 ${
            tab === 'orders'
              ? 'border-[#9E4A35] text-[#1F1C18]'
              : 'border-transparent text-[#665E52] hover:text-[#1F1C18]'
          }`}
        >
          Orders & UPI Verification ({orders.length})
          {(stats?.pendingPayments > 0 || stats?.returnRequests > 0) && (
            <span className="px-2 py-0.5 rounded-full text-[11px] bg-[#9E4A35] text-white font-semibold">
              {(stats?.pendingPayments || 0) + (stats?.returnRequests || 0)}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setTab('settings')}
          className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
            tab === 'settings'
              ? 'border-[#9E4A35] text-[#1F1C18]'
              : 'border-transparent text-[#665E52] hover:text-[#1F1C18]'
          }`}
        >
          <Settings className="w-4 h-4" />
          UPI & Email Alerts
        </button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#665E52]">Loading store data...</div>
      ) : tab === 'inventory' ? (
        <div className="rounded-2xl bg-white border border-[#E5DCCD] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F6F2EA] border-b border-[#EAE2D4] text-[11px] uppercase tracking-[0.08em] text-[#665E52]">
                <tr>
                  <th className="px-5 py-3">Book</th>
                  <th className="px-4 py-3">Formats</th>
                  <th className="px-4 py-3">Print Stock</th>
                  <th className="px-4 py-3">Use (7d)</th>
                  <th className="px-4 py-3">Buy</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECE1]">
                {books.map((book) => (
                  <tr key={book.id} className="hover:bg-[#FAF7F2]/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3 min-w-[220px]">
                        <div className="w-10 shrink-0">
                          <BookCover
                            title={book.title}
                            author={book.author}
                            palette={book.cover_palette}
                            coverUrl={book.cover_url}
                            size="xs"
                          />
                        </div>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => navigate({ name: 'book', id: book.id })}
                            className="font-editorial text-[16px] font-medium text-[#1F1C18] hover:text-[#9E4A35] text-left truncate block max-w-[240px] cursor-pointer"
                          >
                            {book.title}
                          </button>
                          <div className="text-xs text-[#665E52]">
                            {book.author} · {book.category}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex flex-col gap-1">
                        {book.physical_available && <span className="text-xs text-[#524A3F]">Print</span>}
                        {book.digital_available && (
                          <span className="text-xs text-[#2F5241] font-medium">
                            eBook ({book.chapter_count} ch.)
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {book.physical_available ? (
                        <div className="inline-flex items-center border border-[#DCD2C1] rounded-lg overflow-hidden bg-white">
                          <button
                            type="button"
                            onClick={() => adjustStock(book, -1)}
                            className="p-1.5 hover:bg-[#F2ECE1] cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span
                            className={`px-3 text-xs font-semibold ${
                              book.physical_stock === 0
                                ? 'text-[#8E3524]'
                                : book.physical_stock <= 2
                                  ? 'text-[#A66E2E]'
                                  : 'text-[#1F1C18]'
                            }`}
                          >
                            {book.physical_stock}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustStock(book, 1)}
                            className="p-1.5 hover:bg-[#F2ECE1] cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-[#8D8272]">Digital only</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs text-[#2F5241] font-medium">
                      {book.digital_available ? `${formatPrice(book.digital_rent_7d)} eBook` : '—'}
                      {book.physical_available && (
                        <div className="text-[#665E52] font-normal">
                          {formatPrice(book.physical_rent_7d)} print
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs font-semibold text-[#1F1C18]">
                      {book.physical_available ? `${formatPrice(book.physical_buy_price)} print` : '—'}
                      {book.digital_available && (
                        <div className="text-[#665E52] font-normal">
                          {formatPrice(book.digital_buy_price)} eBook
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBook(book);
                            setModalOpen(true);
                          }}
                          className="p-2 rounded-lg text-[#524A3F] hover:bg-[#EAE2D4] cursor-pointer"
                          title="Edit book"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(book)}
                          className="p-2 rounded-lg text-[#8D8272] hover:bg-[#F4E7E4] hover:text-[#8E3524] cursor-pointer"
                          title="Delete book"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'orders' ? (
        <div className="space-y-4">
          {orders.map((order) => {
            const isPending = order.payment_status === 'pending_verification' && order.status !== 'cancelled';
            return (
              <div
                key={order.id}
                className={`rounded-2xl bg-white border overflow-hidden ${
                  isPending ? 'border-[#E5B873] ring-1 ring-[#FBF1E3]' : 'border-[#E5DCCD]'
                }`}
              >
                <div className={`px-5 py-3.5 border-b border-[#EAE2D4] flex flex-wrap items-center justify-between gap-3 ${isPending ? 'bg-[#FBF1E3]/70' : 'bg-[#F6F2EA]'}`}>
                  <div className="text-sm">
                    <span className="font-semibold text-[#1F1C18]">{order.order_number}</span>
                    <span className="mx-2 text-[#C5B9A6]">·</span>
                    <span className="font-medium text-[#1F1C18]">{order.customer_name}</span>
                    <span className="text-[#665E52] text-xs ml-1.5">({order.customer_email})</span>
                    <div className="text-xs text-[#665E52] mt-0.5 flex flex-wrap items-center gap-x-2">
                      <span>{formatDate(order.created_at)}</span>
                      <span>· {order.fulfillment_method}</span>
                      <span>· UPI UTR: <code className="font-semibold text-[#1F1C18]">{order.upi_reference || '—'}</code></span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#1F1C18] mr-1">{formatPrice(order.total)}</span>
                    {isPending ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleVerifyPayment(order)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2F5241] hover:bg-[#233F32] text-white text-xs font-semibold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Verify Payment & Unlock
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRejectPayment(order)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#E4C2BB] text-[#8E3524] hover:bg-[#F4E7E4] text-xs font-medium cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Reject
                        </button>
                      </>
                    ) : (
                      <select
                        value={order.status}
                        onChange={(e) => handleOrderStatus(order.id, e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-[#DCD2C1] text-xs font-medium text-[#1F1C18] cursor-pointer"
                      >
                        <option value="pending_verification">Pending Verification</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="preparing">Preparing</option>
                        <option value="shipped">Shipped</option>
                        <option value="active">Active</option>
                        <option value="delivered">Delivered</option>
                        <option value="returned">Returned</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    )}
                  </div>
                </div>

                <div className="divide-y divide-[#F2ECE1]">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-[#1F1C18] flex items-center gap-2">
                          {item.mode.includes('physical') ? (
                            <Package className="w-3.5 h-3.5 text-[#9E4A35]" />
                          ) : (
                            <BookOpen className="w-3.5 h-3.5 text-[#2F5241]" />
                          )}
                          {item.book_title}
                        </div>
                        <div className="text-xs text-[#665E52] mt-0.5">
                          {modeLabel(item.mode, item.rental_days)} · Qty {item.quantity}
                          {item.due_at ? ` · Due ${formatDate(item.due_at)}` : ''}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                            item.status === 'returned' || item.status === 'cancelled'
                              ? 'bg-[#EAE2D4] text-[#524A3F]'
                              : item.status === 'return_requested' || item.status === 'pending_payment'
                                ? 'bg-[#FBF1E3] text-[#9A5B1F]'
                                : 'bg-[#E5ECE7] text-[#2F5241]'
                          }`}
                        >
                          {item.status.replace('_', ' ')}
                        </span>
                        {item.mode.startsWith('rent_') && ['active', 'return_requested'].includes(item.status) && (
                          <button
                            type="button"
                            onClick={() => handleConfirmReturn(item.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2F5241] hover:bg-[#233F32] text-white text-xs font-medium cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Mark returned
                          </button>
                        )}
                        <span className="font-medium text-[#1F1C18] min-w-[60px] text-right">
                          {formatPrice(item.line_total)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* SETTINGS & EMAIL ALERTS TAB */
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveSettings}
            className="lg:col-span-6 p-6 rounded-2xl bg-white border border-[#E5DCCD] space-y-4"
          >
            <div>
              <h2 className="font-editorial text-2xl font-medium text-[#1F1C18]">UPI & Store Settings</h2>
              <p className="text-xs text-[#665E52] mt-0.5">
                Customers scan your QR code and transfer directly to this UPI ID (0% fee).
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#524A3F] mb-1">Store Name</label>
                <input
                  value={settings.store_name}
                  onChange={(e) => setSettings((s) => ({ ...s, store_name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-[#DCD2C1] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#524A3F] mb-1">UPI Payee Name</label>
                <input
                  value={settings.upi_payee_name}
                  onChange={(e) => setSettings((s) => ({ ...s, upi_payee_name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-[#DCD2C1] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#524A3F] mb-1">Your Real UPI ID *</label>
              <input
                value={settings.upi_id}
                onChange={(e) => setSettings((s) => ({ ...s, upi_id: e.target.value }))}
                placeholder="yourname@okaxis / yourphone@ybl"
                className="w-full px-3 py-2 rounded-lg border border-[#DCD2C1] text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#524A3F] mb-1">
                Order & Payment Alert Email
              </label>
              <input
                type="email"
                value={settings.notification_email}
                onChange={(e) => setSettings((s) => ({ ...s, notification_email: e.target.value }))}
                placeholder="sir69362@outlook.com"
                className="w-full px-3 py-2 rounded-lg border border-[#DCD2C1] text-sm"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#524A3F] mb-1">Delivery Fee (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={settings.shipping_fee}
                  onChange={(e) => setSettings((s) => ({ ...s, shipping_fee: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-[#DCD2C1] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#524A3F] mb-1">Free Delivery Above (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={settings.free_shipping_above}
                  onChange={(e) => setSettings((s) => ({ ...s, free_shipping_above: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-[#DCD2C1] text-sm"
                />
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={savingSettings}
                className="px-5 py-2.5 rounded-xl bg-[#9E4A35] hover:bg-[#823927] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {savingSettings ? 'Saving...' : 'Save Settings'}
              </button>
              <button
                type="button"
                disabled={testingEmail}
                onClick={handleSendTestEmail}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F2ECE1] hover:bg-[#E8DFD1] text-[#1F1C18] text-sm font-medium cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {testingEmail ? 'Sending...' : 'Send test alert'}
              </button>
            </div>
          </form>

          {/* Email Notification Log */}
          <div className="lg:col-span-6 p-6 rounded-2xl bg-white border border-[#E5DCCD] flex flex-col">
            <div className="flex items-start justify-between gap-2 mb-4">
              <div>
                <h2 className="font-editorial text-2xl font-medium text-[#1F1C18] flex items-center gap-2">
                  <Mail className="w-5 h-5 text-[#9E4A35]" />
                  Email Notification Log
                </h2>
                <p className="text-xs text-[#665E52] mt-0.5">
                  Target inbox: <strong className="text-[#1F1C18]">{settings.notification_email}</strong>
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                  smtpConfigured
                    ? 'bg-[#E5ECE7] text-[#2F5241]'
                    : 'bg-[#FBF1E3] text-[#9A5B1F]'
                }`}
              >
                {smtpConfigured ? 'SMTP Live' : 'Local Log Mode'}
              </span>
            </div>

            {!smtpConfigured && (
              <div className="mb-4 p-3 rounded-xl bg-[#FAF7F2] border border-[#E5DCCD] text-xs text-[#524A3F] leading-relaxed">
                SMTP credentials aren’t set in <code>.env</code> yet, so order alerts to <code>{settings.notification_email}</code> are captured right here and in the server console. Copy <code>.env.example</code> → <code>.env</code> and add free Brevo / Gmail App Password / Outlook SMTP credentials to deliver real emails to your inbox.
              </div>
            )}

            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {emailLogs.length === 0 ? (
                <div className="py-10 text-center text-sm text-[#7A7063]">
                  No notifications yet. Submit a test UPI order or click “Send test alert”.
                </div>
              ) : (
                emailLogs.map((log) => (
                  <div key={log.id} className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EAE2D4] text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#1F1C18] truncate">{log.subject}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                          log.status === 'sent'
                            ? 'bg-[#E5ECE7] text-[#2F5241]'
                            : log.status === 'failed'
                              ? 'bg-[#F4E7E4] text-[#8E3524]'
                              : 'bg-[#EAE2D4] text-[#524A3F]'
                        }`}
                      >
                        {log.status === 'logged_no_smtp' ? 'logged' : log.status}
                      </span>
                    </div>
                    <div className="mt-1 text-[#665E52]">
                      To: {log.to_email} · {formatDateTime(log.created_at)}
                    </div>
                    <pre className="mt-2 p-2 rounded-lg bg-white border border-[#E5DCCD] text-[11px] whitespace-pre-wrap font-sans text-[#463F36] max-h-28 overflow-y-auto">
                      {log.body_text}
                    </pre>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Owner Security (Change Email / Password) */}
          <form
            onSubmit={handleUpdateSecurity}
            className="lg:col-span-12 p-6 rounded-2xl bg-white border border-[#E5DCCD] space-y-4"
          >
            <div>
              <h2 className="font-editorial text-2xl font-medium text-[#1F1C18] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#2F5241]" />
                Owner Login Security
              </h2>
              <p className="text-xs text-[#665E52] mt-0.5">
                Quick demo buttons have been removed — only someone with your email and password can access Owner Desk.
              </p>
            </div>
            <div className="grid sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#524A3F] mb-1">Current password *</label>
                <input
                  type="password"
                  required
                  value={secForm.currentPassword}
                  onChange={(e) => setSecForm((f) => ({ ...f, currentPassword: e.target.value }))}
                  placeholder="Enter current password"
                  className="w-full px-3 py-2 rounded-lg border border-[#DCD2C1] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#524A3F] mb-1">New owner email (optional)</label>
                <input
                  type="email"
                  value={secForm.newEmail}
                  onChange={(e) => setSecForm((f) => ({ ...f, newEmail: e.target.value }))}
                  placeholder={user.email}
                  className="w-full px-3 py-2 rounded-lg border border-[#DCD2C1] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#524A3F] mb-1">New password (8+ chars)</label>
                <input
                  type="password"
                  minLength={8}
                  value={secForm.newPassword}
                  onChange={(e) => setSecForm((f) => ({ ...f, newPassword: e.target.value }))}
                  placeholder="Strong new password"
                  className="w-full px-3 py-2 rounded-lg border border-[#DCD2C1] text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingSecurity}
              className="px-5 py-2.5 rounded-xl bg-[#1F1C18] hover:bg-[#2F5241] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {savingSecurity ? 'Updating...' : 'Update owner login'}
            </button>
          </form>
        </div>
      )}

      <AdminBookModal
        open={modalOpen}
        book={editingBook}
        onClose={() => setModalOpen(false)}
        onSaved={loadAll}
        toast={toast}
      />
    </div>
  );
}
