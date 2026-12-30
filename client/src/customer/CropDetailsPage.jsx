import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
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
import { resolveMediaUrl, FALLBACK_CROP_IMAGE } from '../shared/services/api';
import { useAuth } from '../shared/hooks/useAuth';
import FarmMap from '../shared/components/FarmMap';
import LoadingSpinner from '../shared/components/LoadingSpinner';
import ErrorMessage from '../shared/components/ErrorMessage';
import { localizeCropName, localizeDistrict, localizeState, localizeUnit, localizeMetaBadge } from '../i18n/localizeData';

export default function CropDetailsPage({ showToast }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'kn' ? 'kn' : 'en';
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

  if (loading) return <LoadingSpinner label={t('cropDetails.loading')} />;
  if (error || !crop) return <div className="max-w-4xl mx-auto p-6"><ErrorMessage message={error || t('cropDetails.notFound')} /></div>;

  const mediaItems = crop.media?.length
    ? crop.media
    : [{ id: 0, mediaType: 'IMAGE', mediaUrl: FALLBACK_CROP_IMAGE }];
  const activeMedia = mediaItems[selectedMediaIdx] || mediaItems[0];
  const cleanPhone = (crop.contactPhone || '').replace(/\D/g, '');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="text-xs font-semibold text-sage-600 hover:text-agri-900 inline-flex items-center gap-1.5 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> {t('cropDetails.backToMarketplace')}
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Media gallery & Map */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-white rounded-2xl border border-line overflow-hidden shadow-card">
            <div className="aspect-[16/10] sm:h-[420px] sm:aspect-auto bg-sand relative">
              {activeMedia.mediaType === 'VIDEO' ? (
                <video
                  src={resolveMediaUrl(activeMedia.mediaUrl)}
                  controls
                  className="w-full h-full object-cover"
                />
              ) : (
                <img
                  src={resolveMediaUrl(activeMedia.mediaUrl)}
                  alt={crop.cropName}
                  onError={(e) => { e.currentTarget.src = FALLBACK_CROP_IMAGE; }}
                  className="w-full h-full object-cover"
                />
              )}
              <div className="absolute top-4 left-4 flex gap-2">
                <span className="bg-ivory/95 backdrop-blur-sm text-agri-900 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full shadow-sm">
                  {t(`common.categories.${crop.categoryName}`, crop.categoryName)}
                </span>
              </div>
            </div>

            {mediaItems.length > 1 && (
              <div className="p-3 flex gap-2.5 overflow-x-auto bg-cream border-t border-line">
                {mediaItems.map((m, idx) => (
                  <button
                    key={m.id || idx}
                    type="button"
                    onClick={() => setSelectedMediaIdx(idx)}
                    className={`w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                      idx === selectedMediaIdx ? 'border-agri-900' : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    {m.mediaType === 'VIDEO' ? (
                      <div className="w-full h-full bg-charcoal text-ivory text-[10px] font-bold flex items-center justify-center">
                        VIDEO
                      </div>
                    ) : (
                      <img
                        src={resolveMediaUrl(m.mediaUrl)}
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
          <div className="bg-white rounded-2xl border border-line p-6 shadow-card space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-sage-600 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-terracotta-500" />
                {crop.farmerVillage}, {localizeDistrict(crop.farmerDistrict, lang)}, {localizeState(crop.farmerState, lang)}
              </span>
              <span className="bg-agri-50 border border-agri-200 text-agri-800 px-2.5 py-0.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-agri-600" /> {crop.farmerVerificationStatus === 'VERIFIED' ? t('cropDetails.verifiedGrower') : t('cropDetails.pendingReview')}
              </span>
            </div>

            <div>
              <h1 className="font-display text-3xl font-semibold text-charcoal leading-tight">
                {localizeCropName(crop.cropName, lang)}
              </h1>
              {crop.variety && (
                <p className="text-sm font-medium text-sage-500 mt-0.5">{t('cropDetails.variety')}: {crop.variety}</p>
              )}
            </div>

            <p className="text-sm text-sage-700 leading-relaxed">{crop.description}</p>

            <div className="grid grid-cols-2 gap-3 pt-4 border-t border-line">
              <div className="bg-cream border border-line rounded-xl p-3.5">
                <div className="text-[10px] font-bold text-sage-500 uppercase tracking-wider">{t('cropDetails.farmGatePrice')}</div>
                <div className="font-display text-2xl font-bold text-agri-900 mt-0.5">
                  ₹{crop.pricePerUnit} <span className="font-sans text-xs font-medium text-sage-500">/ {localizeUnit(crop.unit, lang)}</span>
                </div>
              </div>
              <div className="bg-cream border border-line rounded-xl p-3.5">
                <div className="text-[10px] font-bold text-sage-500 uppercase tracking-wider">{t('cropDetails.availableStock')}</div>
                <div className="font-display text-2xl font-bold text-charcoal mt-0.5">
                  {crop.quantityAvailable} <span className="font-sans text-xs font-medium text-sage-500">{localizeUnit(crop.unit, lang)}</span>
                </div>
              </div>
            </div>

            <div className="text-xs text-sage-700 space-y-2 bg-sand/60 rounded-xl p-4 border border-line">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-terracotta-500 shrink-0" />
                <span>{t('cropDetails.harvested')}: <strong className="text-charcoal">{crop.harvestDate}</strong></span>
              </div>
              <div>{t('cropDetails.grower')}: <strong className="text-charcoal">{crop.farmerName}</strong></div>
              <div>{t('cropDetails.pickupArea')}: <strong className="text-charcoal">{crop.pickupLocationDisplay}</strong></div>
              {(crop.qualityGrade || crop.packagingType || crop.minOrderQty || crop.shelfLifeDays || crop.moisturePercent) && (
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 pt-2.5 mt-2 border-t border-line">
                  {crop.qualityGrade && (
                    <div>{t('cropDetails.grade')}: <strong className="text-charcoal">{localizeMetaBadge(crop.qualityGrade, lang)}</strong></div>
                  )}
                  {crop.packagingType && (
                    <div>{t('cropDetails.pack')}: <strong className="text-charcoal">{localizeMetaBadge(crop.packagingType, lang)}</strong></div>
                  )}
                  {crop.minOrderQty != null && (
                    <div>{t('cropDetails.minOrder')}: <strong className="text-charcoal">{crop.minOrderQty} {localizeUnit(crop.unit, lang)}</strong></div>
                  )}
                  {crop.shelfLifeDays != null && (
                    <div>{t('cropDetails.shelfLife')}: <strong className="text-charcoal">{crop.shelfLifeDays} {t('cropDetails.days')}</strong></div>
                  )}
                  {crop.moisturePercent != null && (
                    <div>{t('cropDetails.moisture')}: <strong className="text-charcoal">{crop.moisturePercent}%</strong></div>
                  )}
                  {crop.demoListing && (
                    <div className="text-[11px] text-earth-700 font-semibold col-span-2">
                      {t('cropDetails.demoNote')}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <a
                href={`tel:+91${cleanPhone}`}
                className="bg-agri-900 hover:bg-agri-800 text-ivory font-semibold py-3 rounded-full text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <Phone className="w-4 h-4 text-gold-300" /> {t('cropDetails.callFarmer')}
              </a>
              <a
                href={`https://wa.me/91${cleanPhone}?text=${encodeURIComponent(`Hello ${crop.farmerName}, I saw ${crop.cropName} on KrishiBazaar.`)}`}
                target="_blank"
                rel="noreferrer"
                className="bg-white hover:bg-agri-50 border border-line text-agri-900 font-semibold py-3 rounded-full text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-agri-600" /> {t('cropDetails.whatsapp')}
              </a>
            </div>
          </div>

          {/* Enquiry / Direct Pickup Order Panel */}
          <div className="bg-white rounded-2xl border border-line p-6 shadow-card space-y-4">
            <div className="grid grid-cols-2 gap-1.5 bg-sand p-1 rounded-full">
              <button
                type="button"
                onClick={() => setActionMode('enquiry')}
                className={`py-2 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                  actionMode === 'enquiry' ? 'bg-white text-agri-900 shadow-sm' : 'text-sage-600'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" /> {t('cropDetails.sendEnquiryTab')}
              </button>
              <button
                type="button"
                onClick={() => setActionMode('order')}
                className={`py-2 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                  actionMode === 'order' ? 'bg-white text-agri-900 shadow-sm' : 'text-sage-600'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" /> {t('cropDetails.pickupOrderTab')}
              </button>
            </div>

            {actionMode === 'enquiry' ? (
              <form onSubmit={handleSendEnquiry} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-sage-600 uppercase tracking-wider mb-1">
                      {t('cropDetails.requiredQty', { unit: crop.unit })}
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      step="any"
                      value={enqQty}
                      onChange={(e) => setEnqQty(e.target.value)}
                      className="w-full bg-cream border border-line rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-agri-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-sage-600 uppercase tracking-wider mb-1">
                      {t('cropDetails.offerPrice', { unit: crop.unit })}
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="any"
                      value={enqOffer}
                      onChange={(e) => setEnqOffer(e.target.value)}
                      className="w-full bg-cream border border-line rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-agri-700"
                    />
                  </div>
                </div>
                <textarea
                  rows="2"
                  required
                  placeholder={t('cropDetails.enquiryPlaceholder')}
                  value={enqMessage}
                  onChange={(e) => setEnqMessage(e.target.value)}
                  className="w-full bg-cream border border-line rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-agri-700"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-agri-900 hover:bg-agri-800 text-ivory font-semibold py-3 rounded-full text-sm transition-colors"
                >
                  {submitting ? t('cropDetails.sending') : t('cropDetails.sendEnquiryBtn')}
                </button>
              </form>
            ) : (
              <form onSubmit={handlePlaceOrder} className="space-y-3">
                <div>
                  <label className="block text-[10px] font-bold text-sage-600 uppercase tracking-wider mb-1">
                    {t('cropDetails.orderQty', { unit: crop.unit })}
                  </label>
                  <input
                    type="number"
                    required
                    min="0.5"
                    max={crop.quantityAvailable}
                    step="any"
                    value={orderQty}
                    onChange={(e) => setOrderQty(e.target.value)}
                    className="w-full bg-cream border border-line rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-agri-700"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-sage-600 uppercase tracking-wider mb-1">
                    {t('cropDetails.deliveryAddress')}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={t('cropDetails.addressPlaceholder')}
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    className="w-full bg-cream border border-line rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-agri-700"
                  />
                </div>
                <input
                  type="text"
                  placeholder={t('cropDetails.pickupNotesPlaceholder')}
                  value={pickupNotes}
                  onChange={(e) => setPickupNotes(e.target.value)}
                  className="w-full bg-cream border border-line rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-agri-700"
                />
                <div className="text-xs font-semibold text-agri-900 bg-agri-50 border border-agri-100 rounded-xl p-3">
                  {t('cropDetails.estimatedTotal')} <strong>₹{((Number(orderQty) || 0) * Number(crop.pricePerUnit || 0)).toLocaleString('en-IN')}</strong> · {t('cropDetails.directPickupNote')}
                </div>
                <button
                  type="submit"
                  disabled={submitting || crop.status !== 'AVAILABLE'}
                  className="w-full bg-terracotta-500 hover:bg-terracotta-600 text-ivory font-semibold py-3 rounded-full text-sm transition-colors"
                >
                  {submitting ? t('cropDetails.submitting') : t('cropDetails.placeOrderBtn')}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
