import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Phone,
  MessageCircle,
  Calendar,
  Leaf,
  ShieldCheck,
  ShoppingBag,
  MessageSquare,
} from 'lucide-react';
import { cropService } from '../shared/services/cropService';
import { customerService } from '../shared/services/customerService';
import { resolveMediaUrl, getCropImageByName } from '../shared/services/api';
import { useAuth } from '../shared/hooks/useAuth';
import FarmMap from '../shared/components/FarmMap';
import LoadingSpinner from '../shared/components/LoadingSpinner';
import ErrorMessage from '../shared/components/ErrorMessage';

export default function CropDetailsPage({ showToast }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, isCustomer } = useAuth();

  const [crop, setCrop] = useState(null);
  const [selectedMediaIdx, setSelectedMediaIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [actionMode, setActionMode] = useState('enquiry'); // 'enquiry' | 'order'
  const [enqQty, setEnqQty] = useState('10');
  const [enqOffer, setEnqOffer] = useState('');
  const [enqMessage, setEnqMessage] = useState('');

  const [orderQty, setOrderQty] = useState('10');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [pickupNotes, setPickupNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLoading(true);
    cropService.getCropById(id)
      .then((res) => {
        setCrop(res.data);
        setEnqOffer(String(res.data.pricePerUnit || ''));
        // Track recently viewed crops in localStorage for Customer Dashboard
        try {
          const prev = JSON.parse(localStorage.getItem('kb_recent_crops') || '[]');
          const next = [res.data, ...prev.filter((item) => item.id !== res.data.id)].slice(0, 6);
          localStorage.setItem('kb_recent_crops', JSON.stringify(next));
        } catch {
          // ignore
        }
      })
      .catch((err) => setError(err.message || 'Crop not found.'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSendEnquiry = async (e) => {
    e.preventDefault();
    if (!isAuthenticated || !isCustomer) {
      showToast('Please log in as a Customer to send an enquiry.', 'info');
      navigate('/login?role=CUSTOMER');
      return;
    }
    setSubmitting(true);
    try {
      await customerService.createEnquiry({
        cropListingId: crop.id,
        requestedQuantity: Number(enqQty),
        offeredPricePerUnit: enqOffer ? Number(enqOffer) : null,
        message: enqMessage,
      });
      showToast('Enquiry sent directly to the farmer!', 'success');
      setEnqMessage('');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!isAuthenticated || !isCustomer) {
      showToast('Please log in as a Customer to place a pickup order.', 'info');
      navigate('/login?role=CUSTOMER');
      return;
    }
    setSubmitting(true);
    try {
      await customerService.createOrder({
        cropListingId: crop.id,
        quantity: Number(orderQty),
        deliveryAddress,
        pickupNotes,
      });
      showToast('Pickup order placed! Coordinate pickup directly with the farmer (no online payment).', 'success');
      navigate('/customer/dashboard');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading crop details..." />;
  if (error || !crop) return <div className="max-w-4xl mx-auto p-6"><ErrorMessage message={error || 'Crop not found'} /></div>;

  const mediaItems = crop.media?.length
    ? crop.media
    : [{ id: 0, mediaType: 'IMAGE', mediaUrl: getCropImageByName(crop.cropName) }];
  const activeMedia = mediaItems[selectedMediaIdx] || mediaItems[0];
  const cleanPhone = (crop.contactPhone || '').replace(/\D/g, '');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="text-xs font-bold text-slate-600 hover:text-agri-700 inline-flex items-center gap-1.5"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Marketplace
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Media gallery & Map */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="h-80 sm:h-96 bg-slate-100 relative">
              {activeMedia.mediaType === 'VIDEO' ? (
                <video
                  src={resolveMediaUrl(activeMedia.mediaUrl)}
                  controls
                  className="w-full h-full object-cover"
                />
              ) : (
                <img
                  src={resolveMediaUrl(activeMedia.mediaUrl, crop.cropName)}
                  alt={crop.cropName}
                  onError={(e) => { e.currentTarget.src = getCropImageByName(crop.cropName); }}
                  className="w-full h-full object-cover"
                />
              )}
              <div className="absolute top-4 left-4 flex gap-2">
                <span className="bg-white/95 text-agri-800 text-xs font-extrabold px-3 py-1 rounded-full shadow">
                  {crop.categoryName}
                </span>
                {crop.cultivationType === 'ORGANIC' && (
                  <span className="bg-emerald-600 text-white text-xs font-bold px-3 py-1 rounded-full shadow flex items-center gap-1">
                    <Leaf className="w-3.5 h-3.5" /> Organic
                  </span>
                )}
              </div>
            </div>

            {mediaItems.length > 1 && (
              <div className="p-3 flex gap-2.5 overflow-x-auto bg-slate-50 border-t border-slate-200">
                {mediaItems.map((m, idx) => (
                  <button
                    key={m.id || idx}
                    type="button"
                    onClick={() => setSelectedMediaIdx(idx)}
                    className={`w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 ${
                      idx === selectedMediaIdx ? 'border-agri-600' : 'border-transparent'
                    }`}
                  >
                    {m.mediaType === 'VIDEO' ? (
                      <div className="w-full h-full bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center">
                        VIDEO
                      </div>
                    ) : (
                      <img
                        src={resolveMediaUrl(m.mediaUrl, crop.cropName)}
                        alt="Thumbnail"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <FarmMap
            latitude={crop.latitude}
            longitude={crop.longitude}
            label={`${crop.farmerDistrict}, ${crop.farmerState}`}
            exactLocationShared={crop.exactLocationShared}
          />
        </div>

        {/* Right: Info, Direct Contact, Enquiry & Order */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-500 flex items-center gap-1">
                <MapPin className="w-4 h-4 text-agri-600" />
                {crop.farmerVillage}, {crop.farmerDistrict}, {crop.farmerState}
              </span>
              <span className="bg-agri-50 text-agri-800 px-2.5 py-1 rounded-full font-bold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> {crop.farmerVerificationStatus}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              {crop.cropName} {crop.variety ? `(${crop.variety})` : ''}
            </h1>

            <p className="text-sm text-slate-600 leading-relaxed">{crop.description}</p>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <div className="bg-agri-50/70 rounded-2xl p-3.5">
                <div className="text-[11px] font-bold text-agri-800 uppercase">Price</div>
                <div className="text-2xl font-black text-slate-900">
                  ₹{crop.pricePerUnit} <span className="text-xs font-semibold text-slate-500">/ {crop.unit}</span>
                </div>
              </div>
              <div className="bg-slate-50 rounded-2xl p-3.5">
                <div className="text-[11px] font-bold text-slate-500 uppercase">Available Stock</div>
                <div className="text-2xl font-black text-agri-700">
                  {crop.quantityAvailable} <span className="text-xs font-semibold">{crop.unit}</span>
                </div>
              </div>
            </div>

            <div className="text-xs text-slate-600 space-y-1.5 bg-slate-50 rounded-2xl p-4 border border-slate-200/70">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-agri-600" />
                <span>Harvest Date: <strong>{crop.harvestDate}</strong></span>
              </div>
              <div>Farmer: <strong>{crop.farmerName}</strong></div>
              <div>Pickup Area: <strong>{crop.pickupLocationDisplay}</strong></div>
            </div>

            {/* Direct Contact Farmer Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <a
                href={`tel:+91${cleanPhone}`}
                className="bg-agri-600 hover:bg-agri-700 text-white font-bold py-3 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 shadow"
              >
                <Phone className="w-4 h-4" /> Call Farmer
              </a>
              <a
                href={`https://wa.me/91${cleanPhone}?text=${encodeURIComponent(`Hello ${crop.farmerName}, I saw ${crop.cropName} on KrishiBazaar.`)}`}
                target="_blank"
                rel="noreferrer"
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 shadow"
              >
                <MessageCircle className="w-4 h-4" /> WhatsApp
              </a>
            </div>
          </div>

          {/* Enquiry / Direct Pickup Order Panel */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setActionMode('enquiry')}
                className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 ${
                  actionMode === 'enquiry' ? 'bg-white text-agri-700 shadow-sm' : 'text-slate-600'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" /> Send Enquiry
              </button>
              <button
                type="button"
                onClick={() => setActionMode('order')}
                className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 ${
                  actionMode === 'order' ? 'bg-white text-agri-700 shadow-sm' : 'text-slate-600'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" /> Pickup Order
              </button>
            </div>

            {actionMode === 'enquiry' ? (
              <form onSubmit={handleSendEnquiry} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                      Required Qty ({crop.unit})
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      step="any"
                      value={enqQty}
                      onChange={(e) => setEnqQty(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                      Offered Price (₹/{crop.unit})
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="any"
                      value={enqOffer}
                      onChange={(e) => setEnqOffer(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <textarea
                  rows="2"
                  required
                  placeholder="Ask about quality, bulk discount, or pickup timing..."
                  value={enqMessage}
                  onChange={(e) => setEnqMessage(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-agri-600 hover:bg-agri-700 text-white font-bold py-3 rounded-xl text-sm"
                >
                  {submitting ? 'Sending...' : 'Send Enquiry to Farmer'}
                </button>
              </form>
            ) : (
              <form onSubmit={handlePlaceOrder} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                    Order Quantity ({crop.unit})
                  </label>
                  <input
                    type="number"
                    required
                    min="0.5"
                    max={crop.quantityAvailable}
                    step="any"
                    value={orderQty}
                    onChange={(e) => setOrderQty(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                    Delivery / Pickup Coordination Address
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Your address or pickup point"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Pickup notes (optional)"
                  value={pickupNotes}
                  onChange={(e) => setPickupNotes(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
                <div className="text-xs font-bold text-agri-800 bg-agri-50 rounded-xl p-2.5">
                  Estimated Total: ₹{((Number(orderQty) || 0) * Number(crop.pricePerUnit || 0)).toLocaleString('en-IN')} (Direct pickup coordination — no online payment)
                </div>
                <button
                  type="submit"
                  disabled={submitting || crop.status !== 'AVAILABLE'}
                  className="w-full bg-earth-500 hover:bg-earth-600 text-slate-950 font-extrabold py-3 rounded-xl text-sm"
                >
                  {submitting ? 'Submitting...' : 'Place Pickup Order'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
