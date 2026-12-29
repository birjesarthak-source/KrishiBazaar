import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  MapPin,
  Phone,
  MessageCircle,
  Star,
  Calendar,
  Leaf,
  ShoppingBag,
  Minus,
  Plus,
  CheckCircle,
  Award,
} from 'lucide-react';
import { apiRequest, resolveImageUrl, getCropImageByName } from '../api';

export default function ProductDetailModal({
  product,
  user,
  onClose,
  onOrderCreated,
  onRequireLogin,
  showToast,
}) {
  const minQty = Math.max(1, Number(product.min_order) || 1);
  const maxQty = Math.max(0, Number(product.quantity) || 0);

  const [mode, setMode] = useState('order'); // 'order' | 'contact'
  const [qty, setQty] = useState(Math.min(minQty, maxQty || minQty));
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const totalCost = Math.round(qty * product.price * 100) / 100;

  const handleQtyChange = (next) => {
    const val = Number(next);
    if (Number.isNaN(val)) return;
    setQty(Math.max(minQty, Math.min(maxQty || minQty, val)));
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!user) {
      showToast('Please login first to place a direct farm order.', 'info');
      onRequireLogin();
      return;
    }
    if (maxQty <= 0) {
      showToast('This harvest lot is currently out of stock.', 'error');
      return;
    }
    if (qty < minQty || qty > maxQty) {
      showToast(`Quantity must be between ${minQty} and ${maxQty} ${product.unit}.`, 'error');
      return;
    }
    if (address.trim().length < 5) {
      showToast('Please enter a complete delivery address.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          product_id: product.id,
          customer_id: user.id,
          quantity: qty,
          delivery_address: address.trim(),
          notes: notes.trim(),
        }),
      });
      showToast(res.message || 'Direct order placed successfully!', 'success');
      onOrderCreated(res.order);
      onClose();
    } catch (err) {
      showToast(err.message || 'Could not place order.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const cleanPhone = (product.farmer_phone || '').replace(/[^0-9]/g, '');
  const whatsappUrl = `https://wa.me/${cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone}?text=${encodeURIComponent(
    `Hello ${product.farmer_name}, I saw "${product.title}" (₹${product.price}/${product.unit}) on KrishiBazaar and would like to order ${qty} ${product.unit}s.`
  )}`;

  return (
    <div
      className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl relative my-auto border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 z-20 text-slate-500 hover:text-slate-900 bg-white/90 hover:bg-white p-2 rounded-full shadow-md transition-all"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Left: Product visual & farm trust summary */}
          <div className="md:col-span-5 bg-slate-50 border-b md:border-b-0 md:border-r border-slate-200 flex flex-col">
            <div className="relative h-56 md:h-64 bg-slate-200 overflow-hidden">
              <img
                src={resolveImageUrl(product.image, product.title)}
                alt={product.title}
                onError={(e) => {
                  e.currentTarget.src = getCropImageByName(product.title);
                }}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                <span className="bg-white/95 backdrop-blur-md text-agri-800 text-xs font-extrabold px-2.5 py-1 rounded-full shadow-sm">
                  {product.category}
                </span>
                {product.is_organic && (
                  <span className="bg-emerald-600 text-white text-xs font-bold px-2.5 py-1 rounded-full shadow-sm flex items-center gap-1">
                    <Leaf className="w-3 h-3" /> Organic
                  </span>
                )}
              </div>
            </div>

            <div className="p-5 space-y-4 flex-grow">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-agri-600" /> {product.location}
                  </span>
                  <span className="text-xs font-bold text-amber-600 flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" /> {product.rating}
                  </span>
                </div>
                <h3 className="text-xl font-black text-slate-900 mt-1.5 leading-snug">
                  {product.title}
                </h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">{product.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-200/80 text-xs">
                <div className="bg-white p-2.5 rounded-xl border border-slate-200/70">
                  <div className="text-slate-400 font-semibold flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Harvested
                  </div>
                  <div className="font-bold text-slate-800 mt-0.5">{product.harvest_date}</div>
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-slate-200/70">
                  <div className="text-slate-400 font-semibold flex items-center gap-1">
                    <Award className="w-3 h-3" /> Quality Grade
                  </div>
                  <div className="font-bold text-slate-800 mt-0.5">{product.grade || 'Grade A'}</div>
                </div>
              </div>

              {/* Farmer Card */}
              <div className="bg-agri-50/80 border border-agri-200/70 rounded-2xl p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-bold text-agri-700 uppercase tracking-wider">
                    Direct Grower
                  </div>
                  <div className="text-sm font-black text-slate-900">{product.farmer_name}</div>
                  <div className="text-[11px] text-slate-600">{product.farmer_land_area || 'Verified Farm'}</div>
                </div>
                {product.verified && (
                  <span className="bg-agri-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-xl flex items-center gap-1 shrink-0">
                    <ShieldCheck className="w-3.5 h-3.5" /> KYC Verified
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right: Order or Contact Flow */}
          <div className="md:col-span-7 p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-3xl font-black text-slate-900">₹{product.price}</span>
                  <span className="text-sm font-semibold text-slate-500"> / {product.unit}</span>
                </div>
                <div className="text-right">
                  <span
                    className={`text-xs font-extrabold px-2.5 py-1 rounded-full ${
                      maxQty > 0
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {maxQty > 0 ? `${maxQty} ${product.unit}s in stock` : 'Sold Out'}
                  </span>
                  <div className="text-[11px] text-slate-400 mt-1">
                    Min order: {minQty} {product.unit}
                  </div>
                </div>
              </div>

              {/* Action Mode Switcher */}
              <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl my-4">
                <button
                  type="button"
                  onClick={() => setMode('order')}
                  className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    mode === 'order' ? 'bg-white text-agri-700 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  <ShoppingBag className="w-3.5 h-3.5" /> Place Direct Order
                </button>
                <button
                  type="button"
                  onClick={() => setMode('contact')}
                  className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    mode === 'contact' ? 'bg-white text-agri-700 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  <Phone className="w-3.5 h-3.5" /> Call / WhatsApp
                </button>
              </div>

              {mode === 'order' ? (
                <form onSubmit={handlePlaceOrder} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                      Order Quantity ({product.unit}s)
                    </label>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleQtyChange(qty - 1)}
                        disabled={qty <= minQty}
                        className="w-10 h-10 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 flex items-center justify-center"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <input
                        type="number"
                        min={minQty}
                        max={maxQty || minQty}
                        step="any"
                        value={qty}
                        onChange={(e) => handleQtyChange(e.target.value)}
                        className="w-24 text-center font-black text-lg bg-slate-50 border border-slate-200 rounded-xl py-1.5 focus:outline-none focus:border-agri-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleQtyChange(qty + 1)}
                        disabled={qty >= maxQty}
                        className="w-10 h-10 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 flex items-center justify-center"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                      <div className="ml-auto text-right">
                        <div className="text-[11px] text-slate-400 font-semibold">Total Payable</div>
                        <div className="text-xl font-black text-agri-700">₹{totalCost.toLocaleString('en-IN')}</div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                      Delivery Address / Mandi Drop Point
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="House/Shop No, Street, City, PIN Code"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-agri-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                      Packaging / Pickup Notes (Optional)
                    </label>
                    <textarea
                      rows="2"
                      placeholder="e.g. Prefer gunny sacks / morning pickup..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-agri-500"
                    />
                  </div>

                  <div className="bg-emerald-50 border border-emerald-200/80 rounded-xl px-3.5 py-2.5 flex items-center gap-2 text-xs text-emerald-800 font-semibold">
                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>0% Platform Commission — 100% of ₹{totalCost.toLocaleString('en-IN')} goes to {product.farmer_name}.</span>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || maxQty <= 0}
                    className="w-full bg-agri-600 hover:bg-agri-700 disabled:bg-slate-300 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-agri-600/20 transition-all text-sm"
                  >
                    {submitting
                      ? 'Submitting Order...'
                      : user
                      ? `Confirm Direct Order (₹${totalCost.toLocaleString('en-IN')})`
                      : 'Login to Confirm Direct Order'}
                  </button>
                </form>
              ) : (
                <div className="space-y-5 py-2">
                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2.5">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Farmer Name</span>
                      <span className="font-bold text-slate-900">{product.farmer_name}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Farm Location</span>
                      <span className="font-bold text-slate-900">{product.location}</span>
                    </div>
                    <div className="flex justify-between text-sm pt-2 border-t border-slate-200">
                      <span className="text-slate-500 font-semibold">Direct Mobile</span>
                      <span className="font-black text-agri-700 text-base">+91 {product.farmer_phone}</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 leading-relaxed">
                    Negotiate bulk transport, sample quality checks, or farm-gate pickup directly with the grower with zero intermediary fees.
                  </p>

                  <div className="grid grid-cols-2 gap-3">
                    <a
                      href={`tel:+91${cleanPhone}`}
                      className="bg-agri-600 hover:bg-agri-700 text-white font-bold py-3.5 px-4 rounded-xl text-center shadow-lg shadow-agri-600/20 transition-all flex items-center justify-center gap-2 text-sm"
                    >
                      <Phone className="w-4 h-4" /> Call Farmer
                    </a>
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 px-4 rounded-xl text-center shadow-lg shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 text-sm"
                    >
                      <MessageCircle className="w-4 h-4" /> WhatsApp
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
