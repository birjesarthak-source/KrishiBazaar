import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Heart, MessageSquare, Package, User, Clock, ArrowUpRight, MapPin, CheckCircle2 } from 'lucide-react';
import { customerService } from '../shared/services/customerService';
import { negotiationService } from '../shared/services/negotiationService';
import CropCard from '../shared/components/CropCard';
import LoadingSpinner from '../shared/components/LoadingSpinner';
import ErrorMessage from '../shared/components/ErrorMessage';
import { localizeCropName, localizeDistrict, localizeState, localizeUnit } from '../i18n/localizeData';

export default function CustomerDashboardPage({ showToast }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'kn' ? 'kn' : 'en';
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

  if (loading) return <LoadingSpinner label={t('customerDash.loading')} />;
  if (error) {
    const visibleEnquiries = enquiries.filter((e) => e.status !== 'ACCEPTED');
  const completedPickups = orders.filter((o) => o.status === 'COMPLETED').length;

  return (
      <div className="max-w-6xl mx-auto p-6">
        <ErrorMessage message={error} onRetry={loadData} />
      </div>
    );
  }

  const visibleEnquiries = enquiries.filter((e) => e.status !== 'ACCEPTED');
  const completedPickups = orders.filter((o) => o.status === 'COMPLETED').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Editorial Hero */}
      <div className="relative overflow-hidden bg-agri-900 text-ivory rounded-[24px] p-7 sm:p-9 shadow-editorial flex flex-col sm:flex-row justify-between items-start sm:items-end gap-5">
        <div className="bg-grid-pattern absolute inset-0 opacity-40 pointer-events-none" />
        <div className="relative space-y-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-gold-300">
            <User className="w-3.5 h-3.5" /> {t('customerDash.buyerAccount')}
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
            {t('customerDash.hello', { name: profile?.fullName })}
          </h1>
          <p className="text-xs sm:text-sm text-sage-200 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-terracotta-300" />
              {localizeDistrict(profile?.district, lang)}, {localizeState(profile?.state, lang)}
            </span>
            <span>• {profile?.mobileNumber}</span>
          </p>
        </div>

        <Link
          to="/marketplace"
          className="relative inline-flex items-center gap-2 bg-ivory hover:bg-sand text-agri-900 font-semibold px-5 py-2.5 rounded-full text-sm shadow-sm transition-colors"
        >
          {t('customerDash.browseHarvests')} <ArrowUpRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Stat Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t('customerDash.savedCrops'), value: favourites.length, icon: Heart, accent: 'text-terracotta-500 bg-terracotta-50' },
          { label: t('customerDash.pickupOrders'), value: orders.length, icon: Package, accent: 'text-earth-700 bg-earth-50' },
          { label: t('customerDash.completedPickups', 'Completed Pickups'), value: completedPickups, icon: CheckCircle2, accent: 'text-emerald-700 bg-emerald-50' },
          { label: t('customerDash.recentlyViewed'), value: recentCrops.length, icon: Clock, accent: 'text-sage-700 bg-sand' },
        ].map((s) => {
          const Icon = s.icon;
          const visibleEnquiries = enquiries.filter((e) => e.status !== 'ACCEPTED');
  const completedPickups = orders.filter((o) => o.status === 'COMPLETED').length;

  return (
            <div key={s.label} className="bg-white rounded-2xl border border-line p-5 shadow-card flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold text-sage-500 uppercase tracking-wider">{s.label}</div>
                <div className="font-display text-3xl font-bold text-charcoal mt-1">{s.value}</div>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${s.accent}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Saved / Favourite Crops */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold text-charcoal">
            {t('customerDash.savedHarvests')}
          </h2>
          <Link to="/marketplace" className="text-xs font-semibold text-agri-800 hover:text-terracotta-600">
            {t('customerDash.findMore')}
          </Link>
        </div>
        {favourites.length === 0 ? (
          <div className="bg-white rounded-2xl border border-line p-8 text-center text-sm text-sage-500">
            {t('customerDash.savedEmpty')}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {favourites.map((crop) => (
              <CropCard key={crop.id} crop={crop} isFavourite />
            ))}
          </div>
        )}
      </section>

      {/* Recently Viewed */}
      {recentCrops.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-charcoal">{t('customerDash.recentlyViewed')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {recentCrops.slice(0, 4).map((crop) => (
              <CropCard key={crop.id} crop={crop} />
            ))}
          </div>
        </section>
      )}

      {/* Enquiries & Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-line p-6 shadow-card space-y-4">
          <h3 className="font-display text-xl font-semibold text-charcoal flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-agri-700" /> {t('customerDash.enquiriesCount', { count: visibleEnquiries.length })}
          </h3>
          {visibleEnquiries.length === 0 ? (
            <p className="text-sm text-sage-500">{t('customerDash.noEnquiries')}</p>
          ) : (
            <div className="space-y-3">
              {visibleEnquiries.map((e) => (
                <div key={e.id} className="p-4 rounded-xl border border-line bg-cream space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-charcoal">{localizeCropName(e.cropName, lang)}</span>
                    <span className="bg-white border border-line px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-agri-800">
                      {t(`common.status.${e.status}`, e.status)}
                    </span>
                  </div>
                  <p className="text-xs text-sage-600">
                    {t('customerDash.growerLine', { name: e.farmerName, mobile: e.farmerMobile, qty: e.requestedQuantity, unit: localizeUnit(e.unit, lang) })}
                  </p>
                  {e.farmerReply && (
                    <p className="text-xs font-semibold text-agri-800 pt-1">{t('customerDash.replyPrefix')} “{e.farmerReply}”</p>
                  )}
                  {e.status === 'COUNTERED' && (
                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await negotiationService.customerRespond(e.id, 'ACCEPT', 'Accepted farmer counteroffer');
                            showToast('Counteroffer accepted! You can now confirm your order.', 'success');
                            loadData();
                          } catch (err) {
                            showToast(err.message || 'Failed to accept counteroffer.', 'error');
                          }
                        }}
                        className="bg-agri-900 text-ivory text-xs font-semibold px-3 py-1 rounded-full"
                      >
                        {t('customerDash.acceptCounteroffer')}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await negotiationService.customerRespond(e.id, 'REJECT', 'Rejected farmer counteroffer');
                            showToast('Counteroffer rejected.', 'info');
                            loadData();
                          } catch (err) {
                            showToast(err.message || 'Failed to reject counteroffer.', 'error');
                          }
                        }}
                        className="bg-terracotta-50 text-terracotta-700 border border-terracotta-200 text-xs font-semibold px-3 py-1 rounded-full"
                      >
                        {t('customerDash.reject')}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-line p-6 shadow-card space-y-4">
          <h3 className="font-display text-xl font-semibold text-charcoal flex items-center gap-2">
            <Package className="w-5 h-5 text-terracotta-500" /> {t('customerDash.pickupOrdersCount', { count: orders.length })}
          </h3>
          {orders.length === 0 ? (
            <p className="text-sm text-sage-500">{t('customerDash.noOrders')}</p>
          ) : (
            <div className="space-y-3">
              {orders.map((o) => (
                <div key={o.id} className="p-4 rounded-xl border border-line bg-cream space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-charcoal">{t('farmerDash.orderNumber', { id: o.id })} · ₹{o.totalAmount}</span>
                    {o.status === 'COMPLETED' ? (
                      <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        {t('farmerDash.pickupCompleted', 'Pickup Completed')}
                      </span>
                    ) : (
                      <span className="bg-agri-100 text-agri-900 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">
                        {t(`common.status.${o.status}`, o.status)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-sage-700 font-medium">
                    {localizeCropName(o.items?.[0]?.cropName, lang)} ({o.items?.[0]?.quantity} {localizeUnit(o.items?.[0]?.unit, lang)}) · {o.farmerName} ({o.farmerMobile})
                  </p>
                  {o.status === 'PENDING' && (
                    <button
                      type="button"
                      onClick={() => handleCancelOrder(o.id)}
                      className="text-xs font-semibold text-terracotta-600 hover:underline"
                    >
                      {t('customerDash.cancelOrder')}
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
