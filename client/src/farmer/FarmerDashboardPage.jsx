import React, { useEffect, useState } from 'react';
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
      setError(err.message || 'Unable to load farmer dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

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
          : 'Location privacy enabled: only approximate district area is public.',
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

  if (loading) return <LoadingSpinner label="Loading Farmer Dashboard..." />;
  if (error) return <div className="max-w-6xl mx-auto p-6"><ErrorMessage message={error} onRetry={loadAll} /></div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-agri-900 to-agri-800 text-white rounded-3xl p-7 shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="bg-white/10 text-emerald-200 px-3 py-1 rounded-full text-xs font-bold uppercase">
            Farmer Dashboard
          </span>
          <h1 className="text-2xl sm:text-3xl font-black mt-2">Welcome, {profile?.fullName}</h1>
          <p className="text-xs sm:text-sm text-emerald-100/85 mt-1">
            {profile?.village}, {profile?.district}, {profile?.state} • Verification: <strong>{profile?.verificationStatus}</strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/farmer/add-crop"
            className="bg-earth-400 hover:bg-earth-500 text-slate-950 font-extrabold px-4 py-2.5 rounded-xl text-sm flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add Crop Listing
          </Link>
          <Link
            to="/farmer/manage-crops"
            className="bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold px-4 py-2.5 rounded-xl text-sm flex items-center gap-1.5"
          >
            <ListChecks className="w-4 h-4" /> Manage Listings
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Total Listings', val: dashboard?.totalListings ?? 0, color: 'text-slate-900' },
          { label: 'Available Crops', val: dashboard?.availableCrops ?? 0, color: 'text-agri-700' },
          { label: 'Sold Crops', val: dashboard?.soldCrops ?? 0, color: 'text-emerald-700' },
          { label: 'Pending Enquiries', val: dashboard?.pendingEnquiries ?? 0, color: 'text-earth-700' },
          { label: 'Pending Orders', val: dashboard?.pendingOrders ?? 0, color: 'text-blue-700' },
          { label: 'Total Qty Listed', val: dashboard?.totalQuantityListed ?? 0, color: 'text-agri-800' },
        ].map((card) => (
          <div key={card.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <div className="text-[11px] font-bold text-slate-400 uppercase">{card.label}</div>
            <div className={`text-2xl font-black mt-1 ${card.color}`}>{card.val}</div>
          </div>
        ))}
      </div>

      {/* Chart + Profile / Document Verification */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm lg:col-span-7 space-y-4">
          <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <Sprout className="w-5 h-5 text-agri-600" /> My Listed Crop Quantities
          </h3>
          {dashboard?.cropBreakdown?.length ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dashboard.cropBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="cropName" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="quantity" fill="#2e7d32" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-slate-400">
              No crops listed yet. Add your first crop to see inventory visuals.
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-agri-600" /> Profile & Documents
            </h3>
            <span className="text-[11px] font-extrabold bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full">
              {profile?.verificationStatus}
            </span>
          </div>

          <label className="flex items-center justify-between gap-2 bg-agri-50 border border-agri-200 rounded-xl p-3 text-xs font-bold text-agri-900 cursor-pointer">
            <span>Share exact farm coordinates publicly</span>
            <input
              type="checkbox"
              checked={Boolean(profile?.showExactLocation)}
              onChange={handleToggleLocationConsent}
              className="w-4 h-4 accent-agri-600"
            />
          </label>

          <form onSubmit={handleDocUpload} className="space-y-3 pt-2 border-t border-slate-100">
            <div className="text-xs font-bold text-slate-700">Upload Supporting Document</div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold"
              >
                <option value="LAND_RECORD_7_12">7/12 Land Record</option>
                <option value="FARMER_ID">Farmer ID</option>
                <option value="AADHAR">Aadhar</option>
                <option value="PAN">PAN</option>
              </select>
              <input
                type="text"
                required
                placeholder="Doc Ref Number"
                value={docNumber}
                onChange={(e) => setDocNumber(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <label className="flex items-center gap-2 cursor-pointer border border-dashed border-slate-300 rounded-xl p-2.5 text-xs font-semibold text-slate-600">
              <Upload className="w-4 h-4 text-agri-600" />
              <span className="truncate">{docFile ? docFile.name : 'Choose PDF / JPG / PNG (max 5MB)'}</span>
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
              className="w-full bg-agri-600 hover:bg-agri-700 text-white font-bold py-2.5 rounded-xl text-xs"
            >
              {uploadingDoc ? 'Checking & Uploading...' : 'Upload & Run Format Check'}
            </button>
          </form>
        </div>
      </div>

      {/* Customer Enquiries */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-agri-600" /> Customer Enquiries ({enquiries.length})
        </h3>
        {enquiries.length === 0 ? (
          <p className="text-xs text-slate-500">No enquiries received yet.</p>
        ) : (
          <div className="space-y-3">
            {enquiries.map((e) => (
              <div key={e.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-extrabold text-agri-800">{e.cropName}</span>
                    <span className="bg-white border border-slate-200 px-2 py-0.5 rounded-full font-bold">{e.status}</span>
                  </div>
                  <p className="text-xs text-slate-700 font-semibold">
                    From: {e.customerName} ({e.customerMobile}) • Wants {e.requestedQuantity} {e.unit}
                    {e.offeredPricePerUnit ? ` @ ₹${e.offeredPricePerUnit}/${e.unit}` : ''}
                  </p>
                  <p className="text-xs text-slate-600">"{e.message}"</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a href={`tel:${e.customerMobile}`} className="p-2 rounded-xl bg-white border border-slate-200 text-slate-700">
                    <Phone className="w-4 h-4" />
                  </a>
                  {e.status === 'PENDING' && (
                    <>
                      <button
                        onClick={() => handleEnquiryAction(e.id, 'ACCEPTED')}
                        className="bg-agri-600 text-white text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> Accept
                      </button>
                      <button
                        onClick={() => handleEnquiryAction(e.id, 'REJECTED')}
                        className="bg-red-50 text-red-700 border border-red-200 text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" /> Reject
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pickup Orders */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
          <Package className="w-5 h-5 text-agri-600" /> Direct Pickup Orders ({orders.length})
        </h3>
        {orders.length === 0 ? (
          <p className="text-xs text-slate-500">No pickup orders yet.</p>
        ) : (
          <div className="space-y-3">
            {orders.map((o) => (
              <div key={o.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-extrabold">Order #{o.id}</span>
                    <span className="bg-agri-100 text-agri-800 px-2 py-0.5 rounded-full font-bold">{o.status}</span>
                  </div>
                  <p className="text-sm font-extrabold text-slate-900">
                    {o.items?.[0]?.cropName} ({o.items?.[0]?.quantity} {o.items?.[0]?.unit}) — ₹{o.totalAmount}
                  </p>
                  <p className="text-xs text-slate-600">
                    Customer: {o.customerName} ({o.customerMobile}) • Address: {o.deliveryAddress}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {o.status === 'PENDING' && (
                    <button onClick={() => handleOrderAction(o.id, 'CONFIRMED')} className="bg-agri-600 text-white text-xs font-bold px-3 py-2 rounded-xl">
                      Confirm
                    </button>
                  )}
                  {o.status === 'CONFIRMED' && (
                    <button onClick={() => handleOrderAction(o.id, 'READY_FOR_PICKUP')} className="bg-blue-600 text-white text-xs font-bold px-3 py-2 rounded-xl">
                      Ready for Pickup
                    </button>
                  )}
                  {o.status === 'READY_FOR_PICKUP' && (
                    <button onClick={() => handleOrderAction(o.id, 'COMPLETED')} className="bg-emerald-600 text-white text-xs font-bold px-3 py-2 rounded-xl">
                      Complete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
