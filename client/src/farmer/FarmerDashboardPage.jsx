import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sprout,
  Plus,
  Package,
  MessageSquare,
  ShieldCheck,
  Upload,
  Check,
  X,
  Phone,
  ListChecks,
  IndianRupee,
  MapPin,
  BarChart3,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { farmerService } from '../shared/services/farmerService';
import LoadingSpinner from '../shared/components/LoadingSpinner';
import ErrorMessage from '../shared/components/ErrorMessage';

export default function FarmerDashboardPage({ showToast }) {
  const [dashboard, setDashboard] = useState(null);
  const [profile, setProfile] = useState(null);
  const [enquiries, setEnquiries] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [docType, setDocType] = useState('LAND_RECORD_7_12');
  const [docNumber, setDocNumber] = useState('');
  const [docFile, setDocFile] = useState(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, profRes, enqRes, ordRes] = await Promise.all([
        farmerService.getDashboard(),
        farmerService.getProfile(),
        farmerService.getFarmerEnquiries(),
        farmerService.getFarmerOrders(),
      ]);
      setDashboard(dashRes.data);
      setProfile(profRes.data);
      setEnquiries(enqRes.data || []);
      setOrders(ordRes.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load farmer studio.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const revenueMetrics = useMemo(() => {
    const completedRevenue = orders
      .filter((o) => o.status === 'COMPLETED' || o.status === 'CONFIRMED' || o.status === 'READY_FOR_PICKUP')
      .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
    return { completedRevenue };
  }, [orders]);

  const handleToggleLocationConsent = async () => {
    if (!profile) return;
    try {
      const res = await farmerService.updateProfile({
        fullName: profile.fullName,
        state: profile.state,
        district: profile.district,
        village: profile.village,
        farmAddress: profile.farmAddress,
        latitude: profile.latitude,
        longitude: profile.longitude,
        showExactLocation: !profile.showExactLocation,
      });
      setProfile(res.data);
      showToast(
        res.data.showExactLocation
          ? 'Exact pickup coordinates enabled for buyers.'
          : 'Privacy enabled: only approximate district area is shown publicly.',
        'info'
      );
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDocUpload = async (e) => {
    e.preventDefault();
    if (!docFile) {
      showToast('Please select a supporting document file.', 'error');
      return;
    }
    setUploadingDoc(true);
    try {
      const fd = new FormData();
      fd.append('documentType', docType);
      fd.append('documentNumber', docNumber);
      fd.append('file', docFile);
      await farmerService.uploadDocument(fd);
      showToast('Document uploaded and preliminary checks recorded.', 'success');
      setDocNumber('');
      setDocFile(null);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleEnquiryAction = async (id, status) => {
    const reply = status === 'ACCEPTED' ? 'Available for pickup. Please call to coordinate.' : 'Currently out of stock.';
    try {
      await farmerService.updateEnquiryStatus(id, { status, farmerReply: reply });
      showToast(`Enquiry ${status.toLowerCase()}.`, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleOrderAction = async (id, status) => {
    try {
      await farmerService.updateOrderStatus(id, status);
      showToast(`Order updated to ${status}.`, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading Farmer Studio..." />;
  if (error) {
    return (
      <div className="max-w-6xl mx-auto p-6">
        <ErrorMessage message={error} onRetry={loadAll} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Executive Farmer Studio Hero */}
      <div className="relative overflow-hidden bg-agri-900 text-ivory rounded-[24px] p-7 sm:p-9 shadow-editorial flex flex-col md:flex-row justify-between items-start md:items-end gap-5">
        <div className="bg-grid-pattern absolute inset-0 opacity-40 pointer-events-none" />
        <div className="relative space-y-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-gold-300">
            <Sprout className="w-3.5 h-3.5" /> Farmer Studio
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
            Welcome, {profile?.fullName}
          </h1>
          <p className="text-xs sm:text-sm text-sage-200 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-terracotta-300" />
              {profile?.village}, {profile?.district}, {profile?.state}
            </span>
            <span className="bg-white/10 border border-white/15 px-2.5 py-0.5 rounded-full text-[11px] font-semibold">
              {profile?.verificationStatus}
            </span>
          </p>
        </div>

        <div className="relative flex flex-wrap gap-2.5">
          <Link
            to="/farmer/add-crop"
            className="bg-terracotta-500 hover:bg-terracotta-600 text-ivory font-semibold px-5 py-2.5 rounded-full text-sm inline-flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" /> List Harvest
          </Link>
          <Link
            to="/farmer/manage-crops"
            className="bg-white/10 hover:bg-white/20 border border-white/20 text-ivory font-semibold px-4 py-2.5 rounded-full text-sm inline-flex items-center gap-1.5 transition-colors"
          >
            <ListChecks className="w-4 h-4" /> Manage
          </Link>
          <Link
            to="/analytics"
            className="bg-white/10 hover:bg-white/20 border border-white/20 text-gold-300 font-semibold px-4 py-2.5 rounded-full text-sm inline-flex items-center gap-1.5 transition-colors"
          >
            <BarChart3 className="w-4 h-4" /> Insights
          </Link>
        </div>
      </div>

      {/* KPI Cards including Live Order Revenue */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Total Listings', val: dashboard?.totalListings ?? 0, tone: 'text-charcoal' },
          { label: 'Available', val: dashboard?.availableCrops ?? 0, tone: 'text-agri-700' },
          { label: 'Sold Lots', val: dashboard?.soldCrops ?? 0, tone: 'text-agri-900' },
          { label: 'Enquiries', val: dashboard?.pendingEnquiries ?? 0, tone: 'text-terracotta-600' },
          { label: 'Pending Orders', val: dashboard?.pendingOrders ?? 0, tone: 'text-earth-700' },
          { label: 'Order Revenue', val: `₹${Math.round(revenueMetrics.completedRevenue).toLocaleString('en-IN')}`, tone: 'text-agri-900', icon: IndianRupee },
        ].map((card) => (
          <div key={card.label} className="bg-white rounded-2xl border border-line p-4 shadow-card">
            <div className="text-[10px] font-bold text-sage-500 uppercase tracking-wider">{card.label}</div>
            <div className={`font-display text-2xl font-bold mt-1.5 truncate ${card.tone}`}>{card.val}</div>
          </div>
        ))}
      </div>

      {/* Inventory Chart + Verification / Privacy */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="bg-white rounded-2xl border border-line p-6 shadow-card lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-xl font-semibold text-charcoal">Listed Quantities</h3>
              <p className="text-xs text-sage-500 mt-0.5">Live stock across your active crop listings.</p>
            </div>
            <Sprout className="w-5 h-5 text-agri-600" />
          </div>
          {dashboard?.cropBreakdown?.length ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dashboard.cropBreakdown} barCategoryGap="28%">
                  <defs>
                    <linearGradient id="farmerBar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#1E4D38" />
                      <stop offset="100%" stopColor="#6C9476" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" stroke="#EAECE6" vertical={false} />
                  <XAxis dataKey="cropName" tick={{ fontSize: 11, fill: '#566352' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#94A18D' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #E4DDD0',
                      borderRadius: '14px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="quantity" fill="url(#farmerBar)" radius={[10, 10, 4, 4]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="py-12 text-center text-sm text-sage-400">
              No crops listed yet. Publish your first harvest to see live charts.
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-line p-6 shadow-card lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-xl font-semibold text-charcoal flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-agri-700" /> Privacy &amp; KYC
            </h3>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-earth-100 text-earth-700 px-2.5 py-1 rounded-full">
              {profile?.verificationStatus}
            </span>
          </div>

          <label className="flex items-center justify-between gap-3 bg-agri-50 border border-agri-200 rounded-xl p-3.5 text-xs font-semibold text-agri-900 cursor-pointer">
            <span>Show exact farm pickup coordinates publicly</span>
            <input
              type="checkbox"
              checked={Boolean(profile?.showExactLocation)}
              onChange={handleToggleLocationConsent}
              className="w-4 h-4 accent-agri-800 shrink-0"
            />
          </label>

          <form onSubmit={handleDocUpload} className="space-y-3 pt-3 border-t border-line">
            <div className="text-xs font-bold text-charcoal">Upload Supporting Document</div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="bg-cream border border-line rounded-xl px-2.5 py-2 text-xs font-semibold"
              >
                <option value="LAND_RECORD_7_12">7/12 / RTC Record</option>
                <option value="FARMER_ID">Farmer ID</option>
                <option value="AADHAR">Aadhaar</option>
                <option value="PAN">PAN</option>
              </select>
              <input
                type="text"
                required
                placeholder="Doc Ref Number"
                value={docNumber}
                onChange={(e) => setDocNumber(e.target.value)}
                className="bg-cream border border-line rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <label className="flex items-center gap-2 cursor-pointer border border-dashed border-sage-300 bg-cream rounded-xl p-3 text-xs font-medium text-sage-600 hover:border-agri-600 transition-colors">
              <Upload className="w-4 h-4 text-terracotta-500 shrink-0" />
              <span className="truncate">{docFile ? docFile.name : 'Choose PDF / JPG / PNG (max 5 MB)'}</span>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
            <button
              type="submit"
              disabled={uploadingDoc}
              className="w-full bg-agri-900 hover:bg-agri-800 text-ivory font-semibold py-2.5 rounded-full text-xs transition-colors"
            >
              {uploadingDoc ? 'Checking & Uploading...' : 'Upload & Run Format Check'}
            </button>
          </form>
        </div>
      </div>

      {/* Enquiries & Pickup Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-line p-6 shadow-card space-y-4">
          <h3 className="font-display text-xl font-semibold text-charcoal flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-agri-700" /> Buyer Enquiries ({enquiries.length})
          </h3>
          {enquiries.length === 0 ? (
            <p className="text-sm text-sage-500">No enquiries received yet.</p>
          ) : (
            <div className="space-y-3">
              {enquiries.map((e) => (
                <div key={e.id} className="p-4 rounded-xl border border-line bg-cream space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-bold text-sm text-charcoal">{e.cropName}</span>
                      <p className="text-xs text-sage-600 mt-0.5">
                        {e.customerName} ({e.customerMobile}) · {e.requestedQuantity} {e.unit}
                        {e.offeredPricePerUnit ? ` @ ₹${e.offeredPricePerUnit}/${e.unit}` : ''}
                      </p>
                    </div>
                    <span className="bg-white border border-line px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-agri-800 shrink-0">
                      {e.status}
                    </span>
                  </div>
                  <p className="text-xs text-sage-700 italic">“{e.message}”</p>
                  <div className="flex items-center gap-2">
                    <a href={`tel:${e.customerMobile}`} className="p-2 rounded-full bg-white border border-line text-charcoal hover:bg-sand">
                      <Phone className="w-3.5 h-3.5" />
                    </a>
                    {e.status === 'PENDING' && (
                      <>
                        <button
                          onClick={() => handleEnquiryAction(e.id, 'ACCEPTED')}
                          className="bg-agri-900 text-ivory text-xs font-semibold px-3.5 py-1.5 rounded-full inline-flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" /> Accept
                        </button>
                        <button
                          onClick={() => handleEnquiryAction(e.id, 'REJECTED')}
                          className="bg-terracotta-50 text-terracotta-700 border border-terracotta-200 text-xs font-semibold px-3.5 py-1.5 rounded-full inline-flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" /> Decline
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-line p-6 shadow-card space-y-4">
          <h3 className="font-display text-xl font-semibold text-charcoal flex items-center gap-2">
            <Package className="w-5 h-5 text-terracotta-500" /> Pickup Orders ({orders.length})
          </h3>
          {orders.length === 0 ? (
            <p className="text-sm text-sage-500">No pickup orders yet.</p>
          ) : (
            <div className="space-y-3">
              {orders.map((o) => (
                <div key={o.id} className="p-4 rounded-xl border border-line bg-cream space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-bold text-sm text-charcoal">
                        {o.items?.[0]?.cropName} ({o.items?.[0]?.quantity} {o.items?.[0]?.unit})
                      </span>
                      <p className="text-xs font-semibold text-agri-800">₹{o.totalAmount} · Order #{o.id}</p>
                    </div>
                    <span className="bg-agri-100 text-agri-900 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0">
                      {o.status}
                    </span>
                  </div>
                  <p className="text-xs text-sage-600">
                    {o.customerName} ({o.customerMobile}) · {o.deliveryAddress}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {o.status === 'PENDING' && (
                      <button onClick={() => handleOrderAction(o.id, 'CONFIRMED')} className="bg-agri-900 text-ivory text-xs font-semibold px-4 py-1.5 rounded-full">
                        Confirm Order
                      </button>
                    )}
                    {o.status === 'CONFIRMED' && (
                      <button onClick={() => handleOrderAction(o.id, 'READY_FOR_PICKUP')} className="bg-earth-500 text-ivory text-xs font-semibold px-4 py-1.5 rounded-full">
                        Ready for Pickup
                      </button>
                    )}
                    {o.status === 'READY_FOR_PICKUP' && (
                      <button onClick={() => handleOrderAction(o.id, 'COMPLETED')} className="bg-agri-600 text-ivory text-xs font-semibold px-4 py-1.5 rounded-full">
                        Mark Completed
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
