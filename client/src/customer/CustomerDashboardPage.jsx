import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MessageSquare, Package, User, Clock } from 'lucide-react';
import { customerService } from '../shared/services/customerService';
import CropCard from '../shared/components/CropCard';
import LoadingSpinner from '../shared/components/LoadingSpinner';
import ErrorMessage from '../shared/components/ErrorMessage';

export default function CustomerDashboardPage({ showToast }) {
  const [profile, setProfile] = useState(null);
  const [favourites, setFavourites] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [orders, setOrders] = useState([]);
  const [recentCrops, setRecentCrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [pRes, fRes, eRes, oRes] = await Promise.all([
        customerService.getProfile(),
        customerService.getFavourites(),
        customerService.getEnquiries(),
        customerService.getOrders(),
      ]);
      setProfile(pRes.data);
      setFavourites(fRes.data || []);
      setEnquiries(eRes.data || []);
      setOrders(oRes.data || []);
      try {
        setRecentCrops(JSON.parse(localStorage.getItem('kb_recent_crops') || '[]'));
      } catch {
        setRecentCrops([]);
      }
    } catch (err) {
      setError(err.message || 'Unable to load customer dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCancelOrder = async (id) => {
    try {
      await customerService.cancelOrder(id);
      showToast('Order cancelled and stock returned to farmer.', 'info');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading Customer Dashboard..." />;
  if (error) return <div className="max-w-6xl mx-auto p-6"><ErrorMessage message={error} onRetry={loadData} /></div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-agri-900 to-agri-800 text-white rounded-3xl p-7 shadow-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="bg-white/10 text-emerald-200 px-3 py-1 rounded-full text-xs font-bold uppercase">
            Customer Dashboard
          </span>
          <h1 className="text-2xl sm:text-3xl font-black mt-2">Welcome, {profile?.fullName}</h1>
          <p className="text-xs sm:text-sm text-emerald-100/85 mt-1">
            {profile?.district}, {profile?.state} • Mobile: {profile?.mobileNumber}
          </p>
        </div>
        <Link
          to="/marketplace"
          className="bg-earth-400 hover:bg-earth-500 text-slate-950 font-extrabold px-5 py-2.5 rounded-xl text-sm"
        >
          Browse Marketplace
        </Link>
      </div>

      {/* Profile Summary */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-agri-100 text-agri-700 flex items-center justify-center">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-900">{profile?.fullName}</h3>
            <p className="text-xs text-slate-500">
              {profile?.email} • {profile?.address}, {profile?.district}, {profile?.state}
            </p>
          </div>
        </div>
      </div>

      {/* Favourite Crops */}
      <section className="space-y-4">
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Heart className="w-5 h-5 text-rose-500" /> Favourite Crops ({favourites.length})
        </h2>
        {favourites.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-xs text-slate-500">
            Tap the heart icon on any crop card in the marketplace to save it here.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {favourites.map((crop) => (
              <CropCard key={crop.id} crop={crop} isFavourite />
            ))}
          </div>
        )}
      </section>

      {/* Recently Viewed Crops */}
      {recentCrops.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Clock className="w-5 h-5 text-agri-600" /> Recently Viewed Crops
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {recentCrops.slice(0, 4).map((crop) => (
              <CropCard key={crop.id} crop={crop} />
            ))}
          </div>
        </section>
      )}

      {/* Enquiries & Order History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-agri-600" /> Recent Enquiries ({enquiries.length})
          </h3>
          {enquiries.length === 0 ? (
            <p className="text-xs text-slate-500">No enquiries sent yet.</p>
          ) : (
            <div className="space-y-3">
              {enquiries.map((e) => (
                <div key={e.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-extrabold text-slate-900">{e.cropName}</span>
                    <span className="bg-white border border-slate-200 px-2 py-0.5 rounded-full font-bold">{e.status}</span>
                  </div>
                  <p className="text-xs text-slate-600">
                    Farmer: {e.farmerName} ({e.farmerMobile}) • Qty: {e.requestedQuantity} {e.unit}
                  </p>
                  {e.farmerReply && (
                    <p className="text-xs font-semibold text-agri-700">Farmer Reply: "{e.farmerReply}"</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <Package className="w-5 h-5 text-agri-600" /> Pickup Order History ({orders.length})
          </h3>
          {orders.length === 0 ? (
            <p className="text-xs text-slate-500">No pickup orders placed yet.</p>
          ) : (
            <div className="space-y-3">
              {orders.map((o) => (
                <div key={o.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-extrabold">Order #{o.id} • ₹{o.totalAmount}</span>
                    <span className="bg-agri-100 text-agri-800 px-2.5 py-0.5 rounded-full font-bold">{o.status}</span>
                  </div>
                  <p className="text-xs text-slate-700 font-semibold">
                    {o.items?.[0]?.cropName} ({o.items?.[0]?.quantity} {o.items?.[0]?.unit}) • Farmer: {o.farmerName} ({o.farmerMobile})
                  </p>
                  {o.status === 'PENDING' && (
                    <button
                      type="button"
                      onClick={() => handleCancelOrder(o.id)}
                      className="text-xs font-bold text-red-600 hover:underline"
                    >
                      Cancel Eligible Order
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
