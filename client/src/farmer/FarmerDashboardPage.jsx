import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Sprout,
  Plus,
  Package,
  MessageSquare,
  Check,
  CheckCircle2,
  X,
  Phone,
  ListChecks,
  MapPin,
  BarChart3,
  ShieldCheck,
  Lock,
  Clock,
  XCircle,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { farmerService } from '../shared/services/farmerService';
import { negotiationService } from '../shared/services/negotiationService';
import { rtcService } from '../shared/services/rtcService';
import LoadingSpinner from '../shared/components/LoadingSpinner';
import ErrorMessage from '../shared/components/ErrorMessage';
import { localizeCropName, localizeDistrict, localizeState, localizeUnit } from '../i18n/localizeData';

export default function FarmerDashboardPage({ showToast }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'kn' ? 'kn' : 'en';
  const [dashboard, setDashboard] = useState(null);
  const [profile, setProfile] = useState(null);
  const [enquiries, setEnquiries] = useState([]);
  const [orders, setOrders] = useState([]);
  const [rtcInfo, setRtcInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, profRes, enqRes, ordRes, rtcRes] = await Promise.all([
        farmerService.getDashboard(),
        farmerService.getProfile(),
        farmerService.getFarmerEnquiries(),
        farmerService.getFarmerOrders(),
        rtcService.getMyStatus().catch(() => ({ data: null })),
      ]);
      setDashboard(dashRes.data);
      setProfile(profRes.data);
      setEnquiries(enqRes.data || []);
      setOrders(ordRes.data || []);
      setRtcInfo(rtcRes.data || null);
    } catch (err) {
      setError(err.message || 'Unable to load farmer studio.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const visibleEnquiries = useMemo(
    () => enquiries.filter((e) => e.status !== 'ACCEPTED'),
    [enquiries]
  );

  const orderRevenue = useMemo(
    () =>
      orders
        .filter((o) => o.status === 'COMPLETED')
        .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0),
    [orders]
  );

  const handleEnquiryAction = async (id, status) => {
    const reply = status === 'ACCEPTED' ? 'Available for pickup. Please call to coordinate.' : 'Currently out of stock.';
    try {
      await farmerService.updateEnquiryStatus(id, { status, farmerReply: reply });
      showToast(
        status === 'ACCEPTED'
          ? t('farmerDash.movedToPickup', 'Enquiry accepted and moved to Pickup Orders.')
          : `Enquiry ${status.toLowerCase()}.`,
        'success'
      );
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleOrderAction = async (id, status) => {
    try {
      await farmerService.updateOrderStatus(id, status);
      showToast(
        status === 'COMPLETED'
          ? t('farmerDash.pickupCompletedToast', 'Pickup marked completed. Available quantity and dashboard updated.')
          : `Order updated to ${status}.`,
        'success'
      );
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label={t('farmerDash.loading')} />;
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
            <Sprout className="w-3.5 h-3.5" /> {t('farmerStudio')}
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
            {t('farmerDash.welcome', { name: profile?.fullName })}
          </h1>
          <p className="text-xs sm:text-sm text-sage-200 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-terracotta-300" />
              {profile?.village}, {localizeDistrict(profile?.district, lang)}, {localizeState(profile?.state, lang)}
            </span>
            <span className="bg-white/10 border border-white/15 px-2.5 py-0.5 rounded-full text-[11px] font-semibold">
              {t(`common.status.${profile?.verificationStatus}`, profile?.verificationStatus)}
            </span>
          </p>
        </div>

        <div className="relative flex flex-wrap gap-2.5">
          {rtcInfo?.rtcStatus === 'VERIFIED' || profile?.verificationStatus === 'VERIFIED' ? (
            <Link
              to="/farmer/add-crop"
              className="bg-terracotta-500 hover:bg-terracotta-600 text-ivory font-semibold px-5 py-2.5 rounded-full text-sm inline-flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" /> {t('farmerDash.listHarvest')}
            </Link>
          ) : (
            <Link
              to="/farmer/rtc-verification"
              className="bg-white/15 border border-white/25 text-ivory/90 font-semibold px-5 py-2.5 rounded-full text-sm inline-flex items-center gap-1.5"
              title="Complete RTC verification to unlock crop selling"
            >
              <Lock className="w-4 h-4 text-gold-300" /> {t('farmerDash.listHarvest')}
            </Link>
          )}
          <Link
            to="/farmer/manage-crops"
            className="bg-white/10 hover:bg-white/20 border border-white/20 text-ivory font-semibold px-4 py-2.5 rounded-full text-sm inline-flex items-center gap-1.5 transition-colors"
          >
            <ListChecks className="w-4 h-4" /> {t('farmerDash.manage')}
          </Link>
          <Link
            to="/farmer/rtc-verification"
            className="bg-white/10 hover:bg-white/20 border border-white/20 text-ivory font-semibold px-4 py-2.5 rounded-full text-sm inline-flex items-center gap-1.5 transition-colors"
          >
            {t('rtcVerification')}
          </Link>
          <Link
            to="/analytics"
            className="bg-white/10 hover:bg-white/20 border border-white/20 text-gold-300 font-semibold px-4 py-2.5 rounded-full text-sm inline-flex items-center gap-1.5 transition-colors"
          >
            <BarChart3 className="w-4 h-4" /> {t('farmerDash.insights')}
          </Link>
        </div>
      </div>

      {/* Mandatory RTC Verification Status Card */}
      {(() => {
        const rtcStatus = rtcInfo?.rtcStatus || (profile?.verificationStatus === 'VERIFIED' ? 'VERIFIED' : profile?.verificationStatus === 'REJECTED' ? 'REJECTED' : 'NOT_SUBMITTED');
        const latestRtc = rtcInfo?.latestApplication;
        const isVerified = rtcStatus === 'VERIFIED';
        const isPending = rtcStatus === 'PENDING';
        const isRejected = rtcStatus === 'REJECTED';
        return (
          <div className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-card ${
            isVerified
              ? 'bg-emerald-50 border-emerald-200'
              : isRejected
              ? 'bg-rose-50 border-rose-200'
              : 'bg-amber-50 border-amber-200'
          }`}>
            <div className="flex items-start gap-3">
              {isVerified ? (
                <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
              ) : isRejected ? (
                <XCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
              ) : isPending ? (
                <Clock className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <Lock className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-sm text-charcoal">RTC Verification</span>
                  <span className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                    isVerified
                      ? 'bg-emerald-200 text-emerald-900'
                      : isRejected
                      ? 'bg-rose-200 text-rose-900'
                      : 'bg-amber-200 text-amber-900'
                  }`}>
                    {rtcStatus.replace('_', ' ')}
                  </span>
                </div>
                {isVerified ? (
                  <p className="text-xs sm:text-sm text-emerald-800 font-medium">
                    Your RTC has been successfully verified. You can now sell your crops on KrishiBazaar.
                  </p>
                ) : isPending ? (
                  <p className="text-xs sm:text-sm text-amber-900 font-medium">
                    Your RTC is awaiting admin verification. Crop selling is locked until approved.
                  </p>
                ) : isRejected ? (
                  <div className="text-xs sm:text-sm text-rose-800 space-y-0.5">
                    <p className="font-medium">
                      Rejected: {latestRtc?.rejectionReason || latestRtc?.adminComments || 'Please upload a clearer RTC document.'}
                    </p>
                    <p className="text-xs text-rose-700">Crop selling stays disabled until your corrected RTC is verified.</p>
                  </div>
                ) : (
                  <p className="text-xs sm:text-sm text-amber-900 font-medium">
                    Upload your RTC document to unlock crop selling.
                  </p>
                )}
                {latestRtc?.submittedAt && (
                  <p className="text-[11px] text-sage-600">
                    Submitted: {new Date(latestRtc.submittedAt).toLocaleDateString()}
                  </p>
                )}
              </div>
            </div>
            {!isVerified && (
              <Link
                to="/farmer/rtc-verification"
                className={`px-5 py-2.5 rounded-xl text-xs font-bold shrink-0 self-start sm:self-center text-white ${
                  isRejected ? 'bg-rose-600 hover:bg-rose-700' : 'bg-agri-900 hover:bg-agri-800'
                }`}
              >
                {isRejected ? 'Re-upload RTC' : isPending ? 'View RTC' : 'Upload RTC'}
              </Link>
            )}
          </div>
        );
      })()}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: t('farmerDash.totalListings'), val: dashboard?.totalListings ?? 0, tone: 'text-charcoal' },
          { label: t('farmerDash.available'), val: dashboard?.availableCrops ?? 0, tone: 'text-agri-700' },
          { label: t('farmerDash.orderRevenue'), val: `₹${Math.round(orderRevenue).toLocaleString('en-IN')}`, tone: 'text-emerald-700' },
        ].map((card) => (
          <div key={card.label} className="bg-white rounded-2xl border border-line p-5 shadow-card">
            <div className="text-[11px] font-bold text-sage-500 uppercase tracking-wider">{card.label}</div>
            <div className={`font-display text-3xl font-bold mt-1.5 truncate ${card.tone}`}>{card.val}</div>
          </div>
        ))}
      </div>

      {/* Inventory Chart */}
      <div className="bg-white rounded-2xl border border-line p-6 shadow-card space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-xl font-semibold text-charcoal">{t('farmerDash.listedQuantities')}</h3>
            <p className="text-xs text-sage-500 mt-0.5">{t('farmerDash.listedQuantitiesDesc')}</p>
          </div>
          <Sprout className="w-5 h-5 text-agri-600" />
        </div>
        {dashboard?.cropBreakdown?.length ? (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={dashboard.cropBreakdown.map((d) => ({ ...d, cropLabel: localizeCropName(d.cropName, lang) }))}
                barCategoryGap="28%"
              >
                <defs>
                  <linearGradient id="farmerBar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1E4D38" />
                    <stop offset="100%" stopColor="#6C9476" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" stroke="#EAECE6" vertical={false} />
                <XAxis dataKey="cropLabel" tick={{ fontSize: 11, fill: '#566352' }} axisLine={false} tickLine={false} />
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
            {t('farmerDash.emptyChart')}
          </div>
        )}
      </div>

      {/* Enquiries & Pickup Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-line p-6 shadow-card space-y-4">
          <h3 className="font-display text-xl font-semibold text-charcoal flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-agri-700" /> {t('farmerDash.buyerEnquiries', { count: visibleEnquiries.length })}
          </h3>
          {visibleEnquiries.length === 0 ? (
            <p className="text-sm text-sage-500">{t('farmerDash.noEnquiries')}</p>
          ) : (
            <div className="space-y-3">
              {visibleEnquiries.map((e) => (
                <div key={e.id} className="p-4 rounded-xl border border-line bg-cream space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-bold text-sm text-charcoal">{localizeCropName(e.cropName, lang)}</span>
                      <p className="text-xs text-sage-600 mt-0.5">
                        {e.customerName} ({e.customerMobile}) · {e.requestedQuantity} {localizeUnit(e.unit, lang)}
                        {e.offeredPricePerUnit ? ` @ ₹${e.offeredPricePerUnit}/${localizeUnit(e.unit, lang)}` : ''}
                      </p>
                    </div>
                    <span className="bg-white border border-line px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-agri-800 shrink-0">
                      {t(`common.status.${e.status}`, e.status)}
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
                          <Check className="w-3.5 h-3.5" /> {t('farmerDash.accept')}
                        </button>
                        <button
                          onClick={() => handleEnquiryAction(e.id, 'REJECTED')}
                          className="bg-terracotta-50 text-terracotta-700 border border-terracotta-200 text-xs font-semibold px-3.5 py-1.5 rounded-full inline-flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" /> {t('farmerDash.decline')}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const raw = window.prompt(
                              `Enter counteroffer price (₹/${e.unit}) for ${e.cropName}:`
                            );
                            if (!raw) return;
                            const price = Number(raw);
                            if (!price || price <= 0) {
                              showToast('Please enter a valid positive price.', 'error');
                              return;
                            }
                            try {
                              await negotiationService.sendCounterOffer(e.id, price, `Counteroffer: ₹${price}/${e.unit}`);
                              showToast(`Counteroffer of ₹${price}/${e.unit} sent!`, 'success');
                              loadAll();
                            } catch (err) {
                              showToast(err.message || 'Could not send counteroffer.', 'error');
                            }
                          }}
                          className="bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold px-3.5 py-1.5 rounded-full inline-flex items-center gap-1"
                        >
                          {t('farmerDash.counteroffer')}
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
            <Package className="w-5 h-5 text-terracotta-500" /> {t('farmerDash.pickupOrders', { count: orders.length })}
          </h3>
          {orders.length === 0 ? (
            <p className="text-sm text-sage-500">{t('farmerDash.noOrders')}</p>
          ) : (
            <div className="space-y-3">
              {orders.map((o) => (
                <div key={o.id} className="p-4 rounded-xl border border-line bg-cream space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-bold text-sm text-charcoal">
                        {localizeCropName(o.items?.[0]?.cropName, lang)} ({o.items?.[0]?.quantity} {localizeUnit(o.items?.[0]?.unit, lang)})
                      </span>
                      <p className="text-xs font-semibold text-agri-800">₹{o.totalAmount} · {t('farmerDash.orderNumber', { id: o.id })}</p>
                    </div>
                    {o.status === 'COMPLETED' ? (
                      <span className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        {t('farmerDash.pickupCompleted', 'Pickup Completed')}
                      </span>
                    ) : (
                      <span className="bg-agri-100 text-agri-900 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0">
                        {t(`common.status.${o.status}`, o.status)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-sage-600">
                    {o.customerName} ({o.customerMobile}) · {o.deliveryAddress}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {o.status === 'COMPLETED' ? (
                      <div className="inline-flex items-center gap-1.5 text-emerald-700 text-xs font-semibold">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        {t('farmerDash.pickupCompleted', 'Pickup Completed')}
                      </div>
                    ) : o.status !== 'CANCELLED' ? (
                      <button
                        type="button"
                        onClick={() => handleOrderAction(o.id, 'COMPLETED')}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-1.5 rounded-full inline-flex items-center gap-1.5 shadow-sm transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {t('farmerDash.pickupCompleted', 'Pickup Completed')}
                      </button>
                    ) : null}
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
