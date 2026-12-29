import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  Plus,
  ShoppingBag,
  Package,
  Edit3,
  Trash2,
  Upload,
  Check,
  X,
  Phone,
  MessageCircle,
  IndianRupee,
  Leaf,
  AlertTriangle,
} from 'lucide-react';
import {
  apiRequest,
  resolveImageUrl,
  getCropImageByName,
  CROP_IMAGE_PRESETS,
} from '../api';

const EMPTY_FORM = {
  title: '',
  category: 'Vegetables',
  price: '',
  unit: 'kg',
  quantity: '',
  min_order: '1',
  grade: 'Grade A',
  is_organic: false,
  harvest_date: new Date().toISOString().split('T')[0],
  description: '',
  image: '',
};

export default function FarmerDashboard({
  user,
  products,
  farmerOrders,
  onProductsChanged,
  onOrdersChanged,
  onOpenKyc,
  showToast,
}) {
  const [subTab, setSubTab] = useState('listings'); // 'listings' | 'orders'
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const myProducts = useMemo(
    () => products.filter((p) => p.farmer_id === user.id),
    [products, user.id]
  );

  const totalInventoryValue = useMemo(
    () =>
      myProducts.reduce(
        (sum, p) => sum + (Number(p.price) || 0) * (Number(p.quantity) || 0),
        0
      ),
    [myProducts]
  );

  const pendingOrdersCount = useMemo(
    () => farmerOrders.filter((o) => o.status === 'Pending').length,
    [farmerOrders]
  );

  const handleImageFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const data = await apiRequest('/api/upload/product-image', {
        method: 'POST',
        body: fd,
      });
      setFormState((prev) => ({ ...prev, image: data.url }));
      showToast('Harvest photo uploaded!', 'success');
    } catch (err) {
      showToast(err.message || 'Image upload failed.', 'error');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        farmer_id: user.id,
        title: formState.title,
        category: formState.category,
        price: parseFloat(formState.price),
        unit: formState.unit,
        quantity: parseFloat(formState.quantity),
        min_order: parseFloat(formState.min_order) || 1,
        grade: formState.grade || 'Grade A',
        is_organic: Boolean(formState.is_organic),
        harvest_date: formState.harvest_date,
        description: formState.description,
        image: formState.image || CROP_IMAGE_PRESETS[0].url,
      };

      if (editingId) {
        await apiRequest(`/api/products/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Harvest listing updated!', 'success');
        setEditingId(null);
      } else {
        await apiRequest('/api/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('New harvest published to Marketplace!', 'success');
      }

      setFormState(EMPTY_FORM);
      await onProductsChanged();
    } catch (err) {
      showToast(err.message || 'Could not save listing.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (product) => {
    setEditingId(product.id);
    setFormState({
      title: product.title,
      category: product.category,
      price: String(product.price),
      unit: product.unit,
      quantity: String(product.quantity),
      min_order: String(product.min_order || 1),
      grade: product.grade || 'Grade A',
      is_organic: Boolean(product.is_organic),
      harvest_date: product.harvest_date,
      description: product.description || '',
      image: product.image || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setFormState(EMPTY_FORM);
  };

  const handleDelete = async (productId) => {
    try {
      await apiRequest(`/api/products/${productId}?farmer_id=${user.id}`, {
        method: 'DELETE',
      });
      showToast('Listing removed.', 'info');
      setConfirmDeleteId(null);
      if (editingId === productId) cancelEdit();
      await onProductsChanged();
    } catch (err) {
      showToast(err.message || 'Delete failed.', 'error');
    }
  };

  const handleOrderStatus = async (orderId, nextStatus) => {
    try {
      const res = await apiRequest(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ farmer_id: user.id, status: nextStatus }),
      });
      showToast(res.message || `Order marked ${nextStatus}`, 'success');
      await onOrdersChanged();
      if (nextStatus === 'Cancelled') {
        await onProductsChanged();
      }
    } catch (err) {
      showToast(err.message || 'Failed to update order status.', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
      {/* Banner */}
      <div className="bg-gradient-to-br from-agri-900 via-agri-800 to-agri-950 text-white rounded-3xl p-7 sm:p-8 shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <span className="bg-white/10 text-emerald-200 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-3 inline-block">
            Farmer Command Center
          </span>
          <h2 className="text-2xl sm:text-3xl font-black">Welcome, {user.name}</h2>
          <p className="text-emerald-100/80 text-sm mt-1">
            Manage harvest inventory, set direct farm-gate prices, and fulfill zero-commission buyer orders.
          </p>
        </div>
        <button
          onClick={onOpenKyc}
          className={`font-bold px-5 py-3 rounded-xl shadow-lg transition-all flex items-center gap-2 text-sm shrink-0 ${
            user.verified
              ? 'bg-emerald-500 text-white hover:bg-emerald-400'
              : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
          }`}
        >
          <ShieldCheck className="w-5 h-5" />
          {user.verified ? 'KYC Verified ✓' : 'Complete Farm KYC →'}
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase">Active Listings</div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">{myProducts.length}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase">Stock Value</div>
          <div className="text-2xl sm:text-3xl font-black text-agri-700 mt-1 flex items-center">
            <IndianRupee className="w-5 h-5" />
            {Math.round(totalInventoryValue).toLocaleString('en-IN')}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase">Pending Orders</div>
          <div className="text-2xl sm:text-3xl font-black text-earth-600 mt-1">
            {pendingOrdersCount}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase">Total Orders</div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
            {farmerOrders.length}
          </div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-2xl w-fit border border-slate-200/80">
        <button
          onClick={() => setSubTab('listings')}
          className={`px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 transition-all ${
            subTab === 'listings' ? 'bg-white text-agri-700 shadow-sm' : 'text-slate-600'
          }`}
        >
          <ShoppingBag className="w-4 h-4" /> My Harvest Listings ({myProducts.length})
        </button>
        <button
          onClick={() => setSubTab('orders')}
          className={`px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 transition-all ${
            subTab === 'orders' ? 'bg-white text-agri-700 shadow-sm' : 'text-slate-600'
          }`}
        >
          <Package className="w-4 h-4" /> Incoming Orders
          {pendingOrdersCount > 0 && (
            <span className="bg-earth-500 text-white text-xs px-2 py-0.5 rounded-full">
              {pendingOrdersCount} new
            </span>
          )}
        </button>
      </div>

      {subTab === 'listings' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Add / Edit Harvest Form */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm lg:col-span-5 h-fit">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
                {editingId ? (
                  <>
                    <Edit3 className="w-5 h-5 text-earth-600" /> Edit Harvest Listing
                  </>
                ) : (
                  <>
                    <Plus className="w-5 h-5 text-agri-600" /> Publish New Harvest
                  </>
                )}
              </h3>
              {editingId && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" /> Cancel
                </button>
              )}
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Crop / Product Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Organic Alphonso Mangoes"
                  value={formState.title}
                  onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-agri-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Category</label>
                  <select
                    value={formState.category}
                    onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-agri-500"
                  >
                    <option value="Vegetables">Vegetables</option>
                    <option value="Fruits">Fruits</option>
                    <option value="Grains">Grains</option>
                    <option value="Seeds & Oils">Seeds & Oils</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Unit</label>
                  <select
                    value={formState.unit}
                    onChange={(e) => setFormState({ ...formState, unit: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-agri-500"
                  >
                    <option value="kg">kg</option>
                    <option value="quintal">quintal</option>
                    <option value="dozen">dozen</option>
                    <option value="litre">litre</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Price (₹)</label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    required
                    placeholder="650"
                    value={formState.price}
                    onChange={(e) => setFormState({ ...formState, price: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-agri-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Stock</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    placeholder="150"
                    value={formState.quantity}
                    onChange={(e) => setFormState({ ...formState, quantity: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-agri-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Min Order</label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    required
                    placeholder="1"
                    value={formState.min_order}
                    onChange={(e) => setFormState({ ...formState, min_order: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-agri-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Harvest Date</label>
                  <input
                    type="date"
                    required
                    value={formState.harvest_date}
                    onChange={(e) => setFormState({ ...formState, harvest_date: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-agri-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Quality Grade</label>
                  <input
                    type="text"
                    placeholder="Grade A+"
                    value={formState.grade}
                    onChange={(e) => setFormState({ ...formState, grade: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-agri-500"
                  />
                </div>
              </div>

              {/* Organic Toggle */}
              <label className="flex items-center gap-3 p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formState.is_organic}
                  onChange={(e) => setFormState({ ...formState, is_organic: e.target.checked })}
                  className="w-4 h-4 accent-agri-600 rounded"
                />
                <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                  <Leaf className="w-4 h-4 text-emerald-600" /> Certified / Naturally Grown Organic Harvest
                </span>
              </label>

              {/* Image Upload & Presets */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700 uppercase">
                  Harvest Photo (Upload, URL, or Preset)
                </label>
                <div className="flex items-center gap-2">
                  <label className="cursor-pointer bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-3.5 py-2.5 rounded-xl text-xs flex items-center gap-1.5 shrink-0 transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingImg ? 'Uploading...' : 'Upload Photo'}
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      onChange={handleImageFileChange}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    placeholder="Or paste image URL..."
                    value={formState.image}
                    onChange={(e) => setFormState({ ...formState, image: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-agri-500"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {CROP_IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setFormState({ ...formState, image: preset.url })}
                      className="text-[11px] font-bold bg-slate-100 hover:bg-agri-50 hover:text-agri-700 text-slate-600 px-2.5 py-1 rounded-lg transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Description</label>
                <textarea
                  rows="3"
                  placeholder="Describe variety, moisture level, organic practices..."
                  value={formState.description}
                  onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-agri-500"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-agri-600 hover:bg-agri-700 disabled:bg-slate-300 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-agri-600/20 transition-all text-sm"
              >
                {submitting
                  ? 'Saving...'
                  : editingId
                  ? 'Save Changes to Listing'
                  : 'Publish Harvest to Marketplace'}
              </button>
            </form>
          </div>

          {/* Farmer's Active Listings */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm lg:col-span-7 space-y-5">
            <h3 className="text-xl font-black text-slate-900">Your Active Harvest Listings</h3>

            {myProducts.length === 0 ? (
              <div className="text-center py-16 text-slate-400">
                <ShoppingBag className="w-12 h-12 mx-auto mb-3 opacity-40" />
                <p className="text-sm font-semibold">
                  No harvest lots listed yet. Publish your first crop using the form!
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {myProducts.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl border border-slate-200/80 bg-slate-50/60 hover:bg-white transition-all"
                  >
                    <div className="flex items-center gap-4">
                      <img
                        src={resolveImageUrl(p.image, p.title)}
                        alt={p.title}
                        onError={(e) => {
                          e.currentTarget.src = getCropImageByName(p.title);
                        }}
                        className="w-16 h-16 rounded-2xl object-cover shrink-0 border border-slate-200"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-extrabold bg-agri-100 text-agri-800 px-2 py-0.5 rounded-full">
                            {p.category}
                          </span>
                          {p.is_organic && (
                            <span className="text-[10px] font-extrabold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                              Organic
                            </span>
                          )}
                          <span className="text-[10px] font-bold text-slate-400">
                            Harvest: {p.harvest_date}
                          </span>
                        </div>
                        <h4 className="text-base font-extrabold text-slate-900 mt-1">{p.title}</h4>
                        <p className="text-xs text-slate-600 font-semibold">
                          ₹{p.price} / {p.unit} • Stock:{' '}
                          <span className={p.quantity <= 0 ? 'text-red-600 font-bold' : 'text-agri-700 font-bold'}>
                            {p.quantity} {p.unit}s
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => startEdit(p)}
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>

                      {confirmDeleteId === p.id ? (
                        <div className="flex items-center gap-1.5 bg-red-50 border border-red-200 px-2.5 py-1.5 rounded-xl">
                          <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                          <button
                            type="button"
                            onClick={() => handleDelete(p.id)}
                            className="text-xs font-extrabold text-red-700 hover:underline"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-xs font-bold text-slate-500 ml-1"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(p.id)}
                          className="p-2 rounded-xl border border-red-200 bg-red-50/70 hover:bg-red-100 text-red-600 transition-colors"
                          aria-label="Delete listing"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Incoming Buyer Orders */
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-black text-slate-900">Incoming Direct Buyer Orders</h3>
            <span className="text-xs font-bold text-slate-500">0% Commission Deducted</span>
          </div>

          {farmerOrders.length === 0 ? (
            <div className="text-center py-14 text-slate-400">
              <Package className="w-12 h-12 mx-auto mb-3 opacity-40" />
              <p className="text-sm font-semibold">
                No direct orders yet. Buyers can place orders directly from your product cards.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {farmerOrders.map((order) => {
                const statusBadge =
                  order.status === 'Completed'
                    ? 'bg-emerald-100 text-emerald-800'
                    : order.status === 'Cancelled'
                    ? 'bg-red-100 text-red-700'
                    : order.status === 'Dispatched'
                    ? 'bg-blue-100 text-blue-800'
                    : order.status === 'Accepted'
                    ? 'bg-agri-100 text-agri-800'
                    : 'bg-amber-100 text-amber-800';

                return (
                  <div
                    key={order.id}
                    className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-extrabold text-slate-400">Order #{order.id}</span>
                        <span className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${statusBadge}`}>
                          {order.status}
                        </span>
                        <span className="text-xs text-slate-400">{order.created_at}</span>
                      </div>
                      <h4 className="text-base font-black text-slate-900">
                        {order.product_title} — {order.quantity} {order.unit}s
                      </h4>
                      <p className="text-xs text-slate-600">
                        Buyer: <span className="font-bold text-slate-800">{order.customer_name}</span> (+91{' '}
                        {order.customer_phone}) • Deliver to:{' '}
                        <span className="font-semibold">{order.delivery_address}</span>
                      </p>
                      {order.notes && (
                        <p className="text-xs text-slate-500 italic">Note: "{order.notes}"</p>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 shrink-0">
                      <div className="text-left sm:text-right mr-2">
                        <div className="text-[11px] text-slate-400 font-semibold">Order Total</div>
                        <div className="text-xl font-black text-agri-700">
                          ₹{order.total_price.toLocaleString('en-IN')}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={`tel:+91${order.customer_phone}`}
                          className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                          title="Call Buyer"
                        >
                          <Phone className="w-4 h-4" />
                        </a>
                        <a
                          href={`https://wa.me/91${order.customer_phone}`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
                          title="WhatsApp Buyer"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </a>

                        {order.status === 'Pending' && (
                          <>
                            <button
                              onClick={() => handleOrderStatus(order.id, 'Accepted')}
                              className="bg-agri-600 hover:bg-agri-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5" /> Accept
                            </button>
                            <button
                              onClick={() => handleOrderStatus(order.id, 'Cancelled')}
                              className="bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold px-3 py-2 rounded-xl"
                            >
                              Decline
                            </button>
                          </>
                        )}
                        {order.status === 'Accepted' && (
                          <button
                            onClick={() => handleOrderStatus(order.id, 'Dispatched')}
                            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl"
                          >
                            Mark Dispatched
                          </button>
                        )}
                        {order.status === 'Dispatched' && (
                          <button
                            onClick={() => handleOrderStatus(order.id, 'Completed')}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl"
                          >
                            Mark Completed
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
