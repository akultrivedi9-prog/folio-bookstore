import React, { useState, useEffect } from 'react';
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  Truck,
  Store,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Smartphone,
  Copy,
  Check,
  CreditCard,
  Landmark,
  Wallet,
  Banknote,
  ExternalLink,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { formatPrice, modeLabel } from '../lib/format.js';
import BookCover from './BookCover.jsx';

const UPI_APPS = [
  { name: 'Google Pay', accent: 'bg-[#F1F5FF] text-[#1D4ED8] border-[#C7D7FE]' },
  { name: 'PhonePe', accent: 'bg-[#F5F0FF] text-[#6D28D9] border-[#DDD6FE]' },
  { name: 'Paytm', accent: 'bg-[#ECFAFF] text-[#0369A1] border-[#BAE6FD]' },
  { name: 'BHIM / Any UPI', accent: 'bg-[#EDF7F0] text-[#2F5241] border-[#C6D7CC]' },
];

const UNAVAILABLE_METHODS = [
  { label: 'Credit / Debit Cards', icon: CreditCard, desc: 'Visa, Mastercard, RuPay' },
  { label: 'Net Banking', icon: Landmark, desc: 'All major Indian banks' },
  { label: 'Wallets', icon: Wallet, desc: 'Paytm Wallet, Amazon Pay' },
  { label: 'Cash on Delivery', icon: Banknote, desc: 'Pay at doorstep' },
];

export default function CartDrawer({ navigate }) {
  const {
    user,
    openAuth,
    cart,
    cartOpen,
    setCartOpen,
    cartSubtotal,
    updateCartQty,
    removeFromCart,
    clearCart,
    toast,
  } = useApp();

  const [step, setStep] = useState('bag'); // bag | pay | done
  const [fulfillment, setFulfillment] = useState('delivery');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [storeConfig, setStoreConfig] = useState({
    upi_id: '',
    upi_configured: false,
    upi_payee_name: 'Folio Bookstore',
    shipping_fee: 49,
    free_shipping_above: 499,
  });
  const [upiData, setUpiData] = useState(null);
  const [qrLoading, setQrLoading] = useState(false);
  const [utr, setUtr] = useState('');
  const [copied, setCopied] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [orderDone, setOrderDone] = useState(null);

  useEffect(() => {
    if (!cartOpen) return;
    api
      .getStoreConfig()
      .then(setStoreConfig)
      .catch(() => {});
  }, [cartOpen]);

  const hasPhysical = cart.some((item) => item.mode.includes('physical'));
  const shippingFee =
    hasPhysical && fulfillment === 'delivery' && cartSubtotal < storeConfig.free_shipping_above
      ? storeConfig.shipping_fee
      : 0;
  const total = cartSubtotal + shippingFee;

  useEffect(() => {
    if (!cartOpen || step !== 'pay' || total <= 0) return;
    if (!storeConfig.upi_configured) {
      setUpiData(null);
      setQrLoading(false);
      return;
    }
    setQrLoading(true);
    api
      .getUpiQr(total, `Folio Books (${cart.length} item${cart.length === 1 ? '' : 's'})`)
      .then(setUpiData)
      .catch((err) => toast(err.message, 'error'))
      .finally(() => setQrLoading(false));
  }, [cartOpen, step, total, cart.length, storeConfig.upi_configured, toast]);

  if (!cartOpen) return null;

  const proceedToPay = (e) => {
    e.preventDefault();
    if (!user) {
      openAuth('login');
      return;
    }
    if (hasPhysical && fulfillment === 'delivery' && !address.trim()) {
      toast('Please enter a delivery address for physical books.', 'error');
      return;
    }
    setStep('pay');
  };

  const copyUpi = async () => {
    const id = upiData?.upiId || storeConfig.upi_id;
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
      toast('UPI ID copied!', 'success');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast(`UPI ID: ${id}`, 'info');
    }
  };

  const handleConfirmUpiOrder = async (e) => {
    e.preventDefault();
    const cleaned = utr.trim().toUpperCase();
    if (!/^[A-Z0-9]{10,22}$/.test(cleaned)) {
      toast('Enter your 12-digit UPI UTR / Transaction Reference ID from your payment app.', 'error');
      return;
    }

    setPlacing(true);
    try {
      const res = await api.createOrder({
        items: cart.map((i) => ({
          bookId: i.bookId,
          mode: i.mode,
          rentalDays: i.rentalDays,
          quantity: i.quantity,
        })),
        fulfillment_method: hasPhysical ? fulfillment : 'digital',
        shipping_address: address,
        notes,
        payment_method: 'upi',
        upi_reference: cleaned,
      });
      setOrderDone(res.order);
      setStep('done');
      clearCart();
      setUtr('');
      toast(`Order ${res.order.order_number} submitted for UPI verification!`, 'success');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setPlacing(false);
    }
  };

  const closeAndReset = () => {
    setCartOpen(false);
    setTimeout(() => {
      if (step === 'done') {
        setOrderDone(null);
        setStep('bag');
      }
    }, 200);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-[#1F1C18]/45 backdrop-blur-[1px]" onClick={closeAndReset} />

      <aside className="relative z-10 w-full max-w-md bg-[#FAF7F2] h-full shadow-2xl border-l border-[#E5DCCD] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E5DCCD] flex items-center justify-between bg-white">
          <div className="flex items-center gap-2">
            {step === 'pay' && (
              <button
                type="button"
                onClick={() => setStep('bag')}
                className="p-1 -ml-1 rounded-full text-[#665E52] hover:bg-[#EAE2D4] cursor-pointer"
                aria-label="Back to bag"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <ShoppingBag className="w-5 h-5 text-[#9E4A35]" />
            <h2 className="font-editorial text-xl font-medium text-[#1F1C18]">
              {step === 'pay' ? 'Pay via UPI' : step === 'done' ? 'Order Submitted' : 'Your Bag'}
            </h2>
            {cart.length > 0 && step === 'bag' && (
              <span className="text-xs text-[#665E52]">({cart.reduce((s, i) => s + i.quantity, 0)})</span>
            )}
          </div>
          <button
            type="button"
            onClick={closeAndReset}
            className="p-1.5 rounded-full text-[#665E52] hover:bg-[#EAE2D4] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* DONE SCREEN */}
        {step === 'done' && orderDone ? (
          <div className="flex-1 p-7 flex flex-col items-center justify-center text-center overflow-y-auto">
            <div className="w-14 h-14 rounded-full bg-[#FBF1E3] text-[#9A5B1F] flex items-center justify-center mb-4">
              <Clock className="w-8 h-8" />
            </div>
            <h3 className="font-editorial text-2xl font-medium text-[#1F1C18]">Awaiting UPI Verification</h3>
            <p className="mt-1 text-sm text-[#665E52]">
              Order <span className="font-semibold text-[#1F1C18]">{orderDone.order_number}</span> ·{' '}
              <span className="font-semibold text-[#1F1C18]">{formatPrice(orderDone.total)}</span>
            </p>
            <div className="mt-3 px-3.5 py-2 rounded-xl bg-white border border-[#E5DCCD] text-xs text-[#524A3F]">
              UTR Reference: <code className="font-semibold text-[#1F1C18]">{orderDone.upi_reference}</code>
            </div>
            <p className="mt-3 text-sm text-[#665E52] max-w-xs leading-relaxed">
              We’ve notified the store owner with your order and UTR number. As soon as your UPI transfer is verified, your eBooks/rental passes unlock in <strong>My Library</strong> and print copies ship out.
            </p>

            <div className="mt-6 w-full space-y-2 text-left">
              {orderDone.items?.map((item) => (
                <div
                  key={item.id}
                  className="px-3.5 py-2.5 rounded-xl bg-white border border-[#E5DCCD] flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-[#1F1C18] truncate">{item.book_title}</div>
                    <div className="text-xs text-[#665E52]">{modeLabel(item.mode, item.rental_days)}</div>
                  </div>
                  <span className="font-semibold text-[#1F1C18] shrink-0">{formatPrice(item.line_total)}</span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                closeAndReset();
                navigate({ name: 'library' });
              }}
              className="mt-6 w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#1F1C18] hover:bg-[#9E4A35] text-[#FAF7F2] text-sm font-medium transition-colors cursor-pointer"
            >
              Track in My Library
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : cart.length === 0 ? (
          <div className="flex-1 p-8 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-full bg-[#F2ECE1] flex items-center justify-center mb-4">
              <ShoppingBag className="w-7 h-7 text-[#9A8E7E]" />
            </div>
            <h3 className="font-editorial text-xl font-medium text-[#1F1C18]">Your bag is empty</h3>
            <p className="mt-1.5 text-sm text-[#665E52] max-w-[240px]">
              Pick any book to buy permanently or rent for 7, 14, or 30 days via UPI.
            </p>
            <button
              type="button"
              onClick={closeAndReset}
              className="mt-5 px-5 py-2.5 rounded-full bg-[#1F1C18] text-[#FAF7F2] text-sm font-medium hover:bg-[#9E4A35] transition-colors cursor-pointer"
            >
              Browse books
            </button>
          </div>
        ) : step === 'pay' ? (
          /* STEP 2: UPI PAYMENT */
          <form onSubmit={handleConfirmUpiOrder} className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {/* Active UPI Card */}
              <div className="rounded-2xl bg-white border-2 border-[#2F5241] p-4 shadow-sm">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-[#E5ECE7] text-[#2F5241] flex items-center justify-center">
                      <Smartphone className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-[#1F1C18]">UPI Apps (Recommended)</div>
                      <div className="text-[11px] text-[#2F5241] font-medium">Zero gateway fee · Direct transfer</div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#E5ECE7] text-[#2F5241] text-[10px] font-bold uppercase tracking-wider">
                    Active
                  </span>
                </div>

                {/* Amount banner */}
                <div className="rounded-xl bg-[#FAF7F2] border border-[#E5DCCD] px-3.5 py-2.5 flex items-center justify-between mb-3">
                  <span className="text-xs text-[#665E52]">Amount to pay</span>
                  <span className="font-editorial text-2xl font-semibold text-[#1F1C18]">{formatPrice(total)}</span>
                </div>

                {/* QR Code OR Safety Block if no real UPI ID */}
                {!storeConfig.upi_configured ? (
                  <div className="p-4 rounded-xl bg-[#F4E7E4] border border-[#E4C2BB] text-center space-y-2 mb-2">
                    <div className="text-sm font-semibold text-[#8E3524]">
                      Payments paused — No real UPI ID set yet
                    </div>
                    <p className="text-xs text-[#6E2619] leading-relaxed">
                      Do <strong>not</strong> send money yet. Sign in as <strong>Store Owner</strong>, open <strong>Owner Desk → UPI &amp; Email Alerts</strong>, and enter your own real UPI ID first so money goes straight to your bank account.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col items-center py-2">
                      {qrLoading || !upiData ? (
                        <div className="w-44 h-44 rounded-xl bg-[#F2ECE1] animate-pulse flex items-center justify-center text-xs text-[#7A7063]">
                          Generating QR...
                        </div>
                      ) : (
                        <div className="p-2.5 rounded-xl bg-white border border-[#DCD2C1] shadow-xs">
                          <img src={upiData.qrDataUrl} alt="Scan to pay via UPI" className="w-44 h-44 block" />
                        </div>
                      )}
                      <p className="mt-2 text-[11px] text-[#665E52] text-center">
                        Scan with any UPI app on your phone
                      </p>
                    </div>

                    {/* Copy UPI ID */}
                    <div className="mt-2 flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#F6F2EA] border border-[#E5DCCD]">
                      <div className="min-w-0">
                        <div className="text-[10px] uppercase tracking-wider text-[#7A7063]">Pay to UPI ID</div>
                        <div className="text-xs font-semibold text-[#1F1C18] truncate">
                          {upiData?.upiId || storeConfig.upi_id}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={copyUpi}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-white border border-[#DCD2C1] hover:border-[#2F5241] text-[11px] font-medium text-[#1F1C18] cursor-pointer shrink-0"
                      >
                        {copied ? <Check className="w-3 h-3 text-[#2F5241]" /> : <Copy className="w-3 h-3" />}
                        {copied ? 'Copied' : 'Copy'}
                      </button>
                    </div>

                    {/* UPI App Quick-Launch Buttons */}
                    <div className="mt-3">
                      <div className="text-[11px] font-medium text-[#665E52] mb-1.5">Or open directly on mobile:</div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {UPI_APPS.map((app) => (
                          <a
                            key={app.name}
                            href={upiData?.upiUri || '#'}
                            className={`flex items-center justify-between px-2.5 py-2 rounded-lg border text-xs font-semibold transition-opacity hover:opacity-85 ${app.accent}`}
                          >
                            <span className="truncate">{app.name}</span>
                            <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
                          </a>
                        ))}
                      </div>
                    </div>

                    {/* UTR Reference Input */}
                    <div className="mt-4 pt-3 border-t border-[#EAE2D4]">
                      <label className="block text-xs font-semibold text-[#1F1C18] mb-1">
                        After paying, enter 12-digit UPI UTR / Ref ID *
                      </label>
                      <input
                        required
                        value={utr}
                        onChange={(e) => setUtr(e.target.value)}
                        placeholder="e.g. 435612987654"
                        maxLength={22}
                        className="w-full px-3 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#C9BFAE] text-sm font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-[#2F5241]/30 focus:border-[#2F5241]"
                      />
                      <p className="mt-1 text-[11px] text-[#665E52]">
                        Found inside your GPay / PhonePe / Paytm payment receipt. Owner gets an alert to verify &amp; unlock.
                      </p>
                    </div>
                  </>
                )}
              </div>

              {/* Other Payment Options (Disabled) */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#7A7063]">
                  Other payment methods
                </div>
                {UNAVAILABLE_METHODS.map((m) => (
                  <div
                    key={m.label}
                    className="px-3.5 py-2.5 rounded-xl bg-[#F2ECE1]/70 border border-[#E5DCCD] flex items-center justify-between gap-3 opacity-65 select-none"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <m.icon className="w-4 h-4 text-[#7A7063] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#524A3F] truncate">{m.label}</div>
                        <div className="text-[10px] text-[#7A7063] truncate">{m.desc}</div>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-[#E8DFD1] text-[#665E52] text-[10px] font-semibold whitespace-nowrap shrink-0">
                      Not available right now
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="px-5 py-4 border-t border-[#E5DCCD] bg-white space-y-2">
              <button
                type="submit"
                disabled={placing || !storeConfig.upi_configured}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#2F5241] hover:bg-[#233F32] text-white text-sm font-semibold transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                {!storeConfig.upi_configured
                  ? 'Set your UPI ID in Owner Desk first'
                  : placing
                    ? 'Submitting order...'
                    : `I’ve paid ${formatPrice(total)} — Submit UTR`}
              </button>
              <div className="flex items-center justify-center gap-1 text-[11px] text-[#7A7063]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#2F5241]" />
                <span>Verified directly by the store owner before unlock</span>
              </div>
            </div>
          </form>
        ) : (
          /* STEP 1: BAG & ADDRESS */
          <form onSubmit={proceedToPay} className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              <div className="space-y-3">
                {cart.map((item) => (
                  <div
                    key={item.key}
                    className="p-3 rounded-xl bg-white border border-[#E5DCCD] flex gap-3"
                  >
                    <div className="w-14 shrink-0">
                      <BookCover
                        title={item.title}
                        author={item.author}
                        palette={item.cover_palette}
                        coverUrl={item.cover_url}
                        size="xs"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-editorial text-[15px] leading-snug font-medium text-[#1F1C18] line-clamp-2">
                          {item.title}
                        </h4>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.key)}
                          className="p-1 text-[#8D8272] hover:text-[#9E4A35] cursor-pointer"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span
                        className={`mt-1 inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          item.mode.startsWith('rent_')
                            ? 'bg-[#E5ECE7] text-[#2F5241]'
                            : 'bg-[#F2ECE1] text-[#524A3F]'
                        }`}
                      >
                        {modeLabel(item.mode, item.rentalDays)}
                      </span>

                      <div className="mt-2.5 flex items-center justify-between">
                        {item.mode.includes('physical') ? (
                          <div className="inline-flex items-center border border-[#DCD2C1] rounded-lg overflow-hidden">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.key, -1)}
                              className="p-1 hover:bg-[#F2ECE1] cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2.5 text-xs font-semibold">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.key, 1)}
                              disabled={item.quantity >= item.maxStock}
                              className="p-1 hover:bg-[#F2ECE1] disabled:opacity-40 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-[#2F5241] font-medium">Unlocks after UPI check</span>
                        )}
                        <span className="text-sm font-semibold text-[#1F1C18]">
                          {formatPrice(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {hasPhysical && (
                <div className="pt-2 space-y-3">
                  <div className="text-xs font-semibold uppercase tracking-[0.1em] text-[#665E52]">
                    Physical book handover
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFulfillment('delivery')}
                      className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        fulfillment === 'delivery'
                          ? 'bg-white border-[#1F1C18] ring-1 ring-[#1F1C18]'
                          : 'bg-[#F2ECE1]/60 border-[#E5DCCD] text-[#665E52]'
                      }`}
                    >
                      <Truck className="w-4 h-4 mb-1 text-[#9E4A35]" />
                      <div className="text-xs font-semibold text-[#1F1C18]">Home delivery</div>
                      <div className="text-[11px] text-[#665E52]">
                        {cartSubtotal >= storeConfig.free_shipping_above
                          ? 'Free shipping'
                          : `${formatPrice(storeConfig.shipping_fee)} (Free ${formatPrice(storeConfig.free_shipping_above)}+)`}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFulfillment('pickup')}
                      className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        fulfillment === 'pickup'
                          ? 'bg-white border-[#1F1C18] ring-1 ring-[#1F1C18]'
                          : 'bg-[#F2ECE1]/60 border-[#E5DCCD] text-[#665E52]'
                      }`}
                    >
                      <Store className="w-4 h-4 mb-1 text-[#2F5241]" />
                      <div className="text-xs font-semibold text-[#1F1C18]">Store pickup</div>
                      <div className="text-[11px] text-[#665E52]">Free · Ready today</div>
                    </button>
                  </div>

                  {fulfillment === 'delivery' && (
                    <div>
                      <label className="block text-xs font-medium text-[#524A3F] mb-1">Delivery address</label>
                      <textarea
                        rows={2}
                        required
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="House/Flat, street, city, state & PIN code"
                        className="w-full px-3 py-2 rounded-lg bg-white border border-[#DCD2C1] text-sm focus:outline-none focus:ring-2 focus:ring-[#9E4A35]/30"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-[#524A3F] mb-1">
                      Note for store owner (optional)
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Phone number, preferred pickup time..."
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#DCD2C1] text-sm focus:outline-none focus:ring-2 focus:ring-[#9E4A35]/30"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-[#E5DCCD] bg-white space-y-2.5">
              <div className="flex justify-between text-sm text-[#665E52]">
                <span>Subtotal</span>
                <span>{formatPrice(cartSubtotal)}</span>
              </div>
              {hasPhysical && (
                <div className="flex justify-between text-sm text-[#665E52]">
                  <span>Delivery</span>
                  <span>{shippingFee === 0 ? 'Free' : formatPrice(shippingFee)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-semibold text-[#1F1C18] pt-2 border-t border-[#F2ECE1]">
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#9E4A35] hover:bg-[#823927] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {user ? (
                  <>
                    Continue to UPI Payment · {formatPrice(total)}
                    <ArrowRight className="w-4 h-4" />
                  </>
                ) : (
                  'Sign in to pay with UPI'
                )}
              </button>
              <p className="text-[11px] text-center text-[#7A7063]">
                Pay via GPay, PhonePe, Paytm, or BHIM · Other methods coming soon
              </p>
            </div>
          </form>
        )}
      </aside>
    </div>
  );
}
