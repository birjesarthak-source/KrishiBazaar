import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Sprout,
  TrendingUp,
  IndianRupee,
  Compass,
  RefreshCw,
  MapPin,
  CloudSun,
  CloudRain,
  Droplets,
  Thermometer,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  BarChart3,
  Sun,
} from 'lucide-react';
import { REGION_CONFIG } from '../config/regionConfig';
import { analyticsService } from '../shared/services/analyticsService';
import LoadingSpinner from '../shared/components/LoadingSpinner';
import ErrorMessage from '../shared/components/ErrorMessage';
import { localizeCropName, localizeDistrict, localizeState, localizeSignal } from '../i18n/localizeData';

const DONUT_COLORS = ['#143628', '#25583D', '#C45D3E', '#D49A3A', '#6C9476', '#9BB9A1'];

const TOOLTIP_STYLE = {
  backgroundColor: 'rgba(255, 255, 255, 0.98)',
  border: '1px solid #E4DDD0',
  borderRadius: '16px',
  boxShadow: '0 14px 32px -8px rgba(20, 54, 40, 0.14)',
  fontSize: '12px',
  padding: '10px 14px',
};

function ScoreRing({ score }) {
  const pct = Math.max(0, Math.min(100, Number(score || 0)));
  const radius = 21;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;
  const stroke = pct >= 75 ? '#1E4D38' : pct >= 58 ? '#D49A3A' : '#C45D3E';
  return (
    <div className="relative w-14 h-14 shrink-0">
      <svg className="w-14 h-14 -rotate-90" viewBox="0 0 52 52">
        <circle cx="26" cy="26" r={radius} fill="none" stroke="#F2ECE0" strokeWidth="5" />
        <circle
          cx="26"
          cy="26"
          r={radius}
          fill="none"
          stroke={stroke}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="text-sm font-black text-charcoal">{pct}</span>
      </div>
    </div>
  );
}

function HeroStat({ icon: Icon, label, value, sub, gradient }) {
  return (
    <div className="group bg-white rounded-3xl border border-line p-5 shadow-card hover:shadow-editorial hover:-translate-y-0.5 transition-all duration-200">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-sage-500">{label}</p>
          <p className="font-display text-2xl sm:text-[26px] font-bold text-charcoal tracking-tight mt-1 truncate">
            {value}
          </p>
          {sub && <p className="text-[11px] font-medium text-sage-400 mt-1 truncate">{sub}</p>}
        </div>
        <div
          className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${gradient} text-ivory flex items-center justify-center shadow-md shrink-0 group-hover:scale-105 transition-transform`}
        >
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}

function TrendBadge({ direction }) {
  const { t } = useTranslation();
  if (direction === 'Upward' || direction === 'Rising') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
        <ArrowUpRight className="w-3 h-3" /> {t('analyticsPage.trendRising')}
      </span>
    );
  }
  if (direction === 'Softening') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200/80">
        <ArrowDownRight className="w-3 h-3" /> {t('analyticsPage.trendFalling')}
      </span>
    );
  }
  if (direction === 'Insufficient History') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200/80">
        <Sparkles className="w-3 h-3" /> {t('analyticsPage.trendNewToday')}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sand text-sage-700 border border-line">
      <Minus className="w-3 h-3" /> {t('analyticsPage.trendSteady')}
    </span>
  );
}

function shortDayLabel(isoDate) {
  try {
    return new Date(`${isoDate}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short' });
  } catch {
    return isoDate;
  }
}

function shortDateLabel(isoDate) {
  try {
    return new Date(`${isoDate}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  } catch {
    return isoDate;
  }
}

export default function AnalyticsDashboardPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'kn' ? 'kn' : 'en';
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'overview';
  const normalizedTab =
    initialTab === 'supply' || initialTab === 'demand'
      ? 'overview'
      : ['overview', 'prices', 'weather', 'recommendations'].includes(initialTab)
      ? initialTab
      : 'overview';

  const [activeTab, setActiveTab] = useState(normalizedTab);
  const [district, setDistrict] = useState(REGION_CONFIG.defaultDistrict);
  const [season, setSeason] = useState('');
  const [selectedCropTrend, setSelectedCropTrend] = useState('');
  const [trendDays, setTrendDays] = useState(30);
  const [mandiCommodity, setMandiCommodity] = useState('');
  const [weatherRange, setWeatherRange] = useState('30d');
  const [costCalc, setCostCalc] = useState({
    seed: '3000',
    fertilizer: '4500',
    labour: '6000',
    irrigation: '2000',
    other: '1500',
    expectedYieldKg: '1500',
    expectedPricePerKg: '22',
  });

  const [supply, setSupply] = useState(null);
  const [demand, setDemand] = useState(null);
  const [prices, setPrices] = useState(null);
  const [trends, setTrends] = useState(null);
  const [insights, setInsights] = useState(null);
  const [recommendations, setRecommendations] = useState(null);
  const [weather, setWeather] = useState(null);

  const [syncingMandi, setSyncingMandi] = useState(false);
  const [syncingCore, setSyncingCore] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t === 'supply' || t === 'demand') setActiveTab('overview');
    else if (t && ['overview', 'prices', 'weather', 'recommendations'].includes(t)) setActiveTab(t);
  }, [searchParams]);

  const loadAnalytics = async (activeDistrict = district, activeSeason = season) => {
    setLoading(true);
    setError('');
    try {
      const [supRes, demRes, priRes, treRes, insRes, recRes, weaRes] = await Promise.all([
        analyticsService.getSupply(),
        analyticsService.getDemand(),
        analyticsService.getPrices(activeDistrict),
        analyticsService.getTrends(selectedCropTrend, activeDistrict),
        analyticsService.getInsights(activeDistrict).catch(() => ({ data: null })),
        analyticsService.getRecommendations(REGION_CONFIG.state, activeSeason, activeDistrict),
        analyticsService.getWeather(activeDistrict).catch(() => ({ data: null })),
      ]);
      setSupply(supRes.data);
      setDemand(demRes.data);
      setPrices(priRes.data);
      setTrends(treRes.data);
      setInsights(insRes.data);
      setRecommendations(recRes.data);
      setWeather(weaRes.data || insRes.data?.weather || null);
    } catch (err) {
      setError(err.message || 'Failed to load Karnataka analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
    // Auto-sync live district prices and weather every 5 minutes
    const interval = setInterval(() => {
      loadAnalytics(district, season);
    }, 5 * 60 * 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDistrictChange = async (nextDistrict) => {
    setDistrict(nextDistrict);
    try {
      const [priRes, treRes, insRes, weaRes, recRes] = await Promise.all([
        analyticsService.getPrices(nextDistrict),
        analyticsService.getTrends(selectedCropTrend, nextDistrict),
        analyticsService.getInsights(nextDistrict).catch(() => ({ data: null })),
        analyticsService.getWeather(nextDistrict).catch(() => ({ data: null })),
        analyticsService.getRecommendations(REGION_CONFIG.state, season, nextDistrict),
      ]);
      setPrices(priRes.data);
      setTrends(treRes.data);
      setInsights(insRes.data);
      setWeather(weaRes.data || insRes.data?.weather || null);
      setRecommendations(recRes.data);
    } catch {
      // keep existing UI state on transient error
    }
  };

  const handleSeasonChange = async (nextSeason) => {
    setSeason(nextSeason);
    try {
      const recRes = await analyticsService.getRecommendations(REGION_CONFIG.state, nextSeason, district);
      setRecommendations(recRes.data);
    } catch {
      // ignore
    }
  };

  const handleTrendFilter = async (crop, nextDays = trendDays) => {
    setSelectedCropTrend(crop);
    setTrendDays(nextDays);
    try {
      const res = await analyticsService.getTrends(crop, district, nextDays);
      setTrends(res.data);
    } catch {
      // ignore
    }
  };

  const handleSyncKarnataka = async (e) => {
    e.preventDefault();
    setSyncingMandi(true);
    setSyncFeedback(null);
    try {
      const res = await analyticsService.syncLiveMandi({
        commodity: mandiCommodity.trim() || undefined,
        state: REGION_CONFIG.state,
      });
      setSyncFeedback({ ok: true, message: res.data?.message || res.message });
      await loadAnalytics();
    } catch (err) {
      setSyncFeedback({ ok: false, message: err.message || 'Could not sync Karnataka APMCs.' });
    } finally {
      setSyncingMandi(false);
    }
  };

  const handleSyncCore = async () => {
    setSyncingCore(true);
    setSyncFeedback(null);
    try {
      const res = await analyticsService.syncCoreMandi({ state: REGION_CONFIG.state });
      setSyncFeedback({ ok: true, message: res.data?.message || res.message });
      await loadAnalytics();
    } catch (err) {
      setSyncFeedback({ ok: false, message: err.message || 'Could not sync core crops.' });
    } finally {
      setSyncingCore(false);
    }
  };

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const weatherChartData = useMemo(() => {
    const raw =
      weatherRange === '30d' && (weather?.dailyForecast30d || []).length > 0
        ? weather.dailyForecast30d
        : weatherRange === '16d' && (weather?.dailyForecast16d || []).length > 0
        ? weather.dailyForecast16d
        : weather?.dailyForecast || [];
    return raw.map((d) => ({
      ...d,
      day: shortDayLabel(d.date),
      shortDate: shortDateLabel(d.date),
    }));
  }, [weather, weatherRange]);

  const farmAvgByCrop = useMemo(() => {
    const map = new Map();
    (supply?.cropSupply || []).forEach((s) => {
      if (s.avgFarmPricePerKg != null) {
        map.set(s.cropName.toLowerCase(), Number(s.avgFarmPricePerKg));
      }
    });
    return map;
  }, [supply]);

  const kpis = useMemo(() => {
    const cropList = supply?.cropSupply || [];
    const totalKg = cropList.reduce((sum, c) => sum + Number(c.totalQuantity || 0), 0);
    const markets = prices?.distinctMarkets ?? insights?.dataQuality?.distinctMarkets ?? 0;
    const summaries = prices?.cropSummaries || [];
    const tomatoSummary = summaries.find((c) => c.cropName.toLowerCase() === 'tomato');
    const featuredCrop = tomatoSummary || summaries[0] || null;
    const rain7d = weather?.available ? `${weather.totalRainfall7dMm} mm` : '—';
    const tempRange = weather?.available ? `${weather.avgMinTempC}–${weather.avgMaxTempC}°C` : 'Loading...';
    return { totalKg, cropCount: cropList.length, markets, featuredCrop, rain7d, tempRange };
  }, [supply, prices, insights, weather]);

  if (loading) return <LoadingSpinner label={t('analyticsPage.loading')} />;
  if (error) {
    return (
      <div className="max-w-6xl mx-auto p-6">
        <ErrorMessage message={error} onRetry={() => loadAnalytics()} />
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: t('analyticsPage.tabs.overview'), icon: BarChart3 },
    { id: 'prices', label: t('analyticsPage.tabs.prices'), icon: IndianRupee },
    { id: 'weather', label: t('analyticsPage.tabs.weather'), icon: CloudSun },
    { id: 'recommendations', label: t('analyticsPage.tabs.recommendations'), icon: Compass },
  ];

  const districts = recommendations?.availableDistricts || insights?.availableDistricts || REGION_CONFIG.districts;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
      {/* Harmonized Botanical Forest Karnataka Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-agri-950 via-agri-900 to-agri-700 text-ivory rounded-[2rem] p-6 sm:p-8 shadow-editorial">
        <div className="bg-grid-pattern absolute inset-0 opacity-35 pointer-events-none" />
        <div className="absolute -top-20 -right-16 w-64 h-64 bg-gold-400/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 left-12 w-56 h-56 bg-terracotta-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 bg-white/10 backdrop-blur-sm border border-white/20 px-3 py-1 rounded-full text-[11px] font-bold text-ivory">
                <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
                {t('common.phaseLabel')}
              </span>
              <span className="inline-flex items-center gap-1 bg-gold-400/20 border border-gold-300/30 px-3 py-1 rounded-full text-[11px] font-bold text-gold-200">
                <Sparkles className="w-3 h-3" /> {t('analyticsPage.liveApmcsWeather')}
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight leading-tight text-ivory">
              {t('analyticsPage.title')}
            </h1>
            <p className="text-sm text-sage-200 leading-relaxed">
              {t('analyticsPage.subtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 bg-white/15 backdrop-blur-sm border border-white/25 rounded-2xl px-3.5 py-2">
              <MapPin className="w-4 h-4 text-gold-300 shrink-0" />
              <select
                value={district}
                onChange={(e) => handleDistrictChange(e.target.value)}
                className="bg-transparent text-ivory text-xs sm:text-sm font-bold focus:outline-none cursor-pointer pr-1"
                aria-label="Select Karnataka district"
              >
                <option value="" className="text-charcoal bg-ivory">
                  {t('analyticsPage.allKarnataka')}
                </option>
                {districts.map((d) => (
                  <option key={d} value={d} className="text-charcoal bg-ivory">
                    {localizeDistrict(d, lang)}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => loadAnalytics()}
              className="inline-flex items-center gap-2 bg-ivory text-agri-900 hover:bg-sand text-xs sm:text-sm font-bold px-4 py-2.5 rounded-2xl shadow-sm transition-all"
            >
              <RefreshCw className="w-4 h-4" />
              {t('analyticsPage.refresh')}
            </button>
          </div>
        </div>
      </div>

      {/* 4 Harmonized Gradient KPI Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <HeroStat
          icon={Sprout}
          label={t('analyticsPage.freshStockListed')}
          value={`${Math.round(kpis.totalKg).toLocaleString()} kg`}
          sub={t('analyticsPage.cropsInKarnataka', { count: kpis.cropCount })}
          gradient="from-agri-700 to-agri-900"
        />
        <HeroStat
          icon={IndianRupee}
          label={kpis.featuredCrop ? t('analyticsPage.cropMandi', { crop: localizeCropName(kpis.featuredCrop.cropName, lang) }) : t('analyticsPage.mandiRate')}
          value={kpis.featuredCrop ? `₹${kpis.featuredCrop.medianPricePerKg}/kg` : '—'}
          sub={kpis.featuredCrop ? t('analyticsPage.perQuintal', { price: kpis.featuredCrop.medianPrice }) : t('analyticsPage.syncApmcs')}
          gradient="from-terracotta-500 to-terracotta-600"
        />
        <HeroStat
          icon={MapPin}
          label={t('analyticsPage.activeApmcs')}
          value={kpis.markets}
          sub={t('analyticsPage.liveMarkets')}
          gradient="from-gold-400 to-earth-600"
        />
        <HeroStat
          icon={CloudRain}
          label={t('analyticsPage.rain7dLabel', { district: localizeDistrict(district, lang) })}
          value={kpis.rain7d}
          sub={kpis.tempRange}
          gradient="from-agri-500 to-agri-700"
        />
      </div>

      {/* Clean Pill Tabs */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="inline-flex flex-wrap gap-1.5 bg-white p-1.5 rounded-2xl border border-line shadow-card">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchTab(tab.id)}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${
                  active
                    ? 'bg-gradient-to-r from-agri-900 to-agri-700 text-ivory shadow-sm'
                    : 'text-sage-600 hover:text-charcoal hover:bg-cream'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <span className="text-[11px] font-medium text-sage-500">
          {recommendations?.agroZone ? `${district} · ${recommendations.agroZone}` : 'Karnataka Region · Live Data'}
        </span>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Supply Bar Chart with SVG Gradient */}
          <div className="bg-white rounded-[1.75rem] border border-line p-6 shadow-card lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-xl font-semibold text-charcoal">{t('analyticsPage.availableCropsTitle')}</h3>
                <p className="text-xs text-sage-500 mt-0.5">{t('analyticsPage.availableCropsSub')}</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-agri-50 text-agri-800 border border-agri-200 text-[11px] font-bold">
                {t('common.live')}
              </span>
            </div>

            <div className="h-72">
              {supply?.cropSupply?.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={(supply.cropSupply || []).slice(0, 8).map((s) => ({ ...s, cropLabel: localizeCropName(s.cropName, lang) }))}
                    barCategoryGap="24%"
                  >
                    <defs>
                      <linearGradient id="supplyGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#143628" stopOpacity={0.95} />
                        <stop offset="100%" stopColor="#6C9476" stopOpacity={0.85} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="4 4" stroke="#EAECE6" vertical={false} />
                    <XAxis dataKey="cropLabel" tick={{ fontSize: 11, fill: '#424D3F', fontWeight: 600 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#94A18D' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                      cursor={{ fill: 'rgba(20, 54, 40, 0.05)' }}
                      formatter={(val) => [`${Number(val).toLocaleString()} kg`, t('analyticsPage.availableCropsTitle')]}
                    />
                    <Bar dataKey="totalQuantity" fill="url(#supplyGrad)" radius={[12, 12, 4, 4]} maxBarSize={54} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-sm text-sage-400">
                  {t('analyticsPage.noListings')}
                </div>
              )}
            </div>
          </div>

          {/* Donut Chart with Centered Total */}
          <div className="bg-white rounded-[1.75rem] border border-line p-6 shadow-card lg:col-span-5 flex flex-col justify-between space-y-4">
            <div>
              <h3 className="font-display text-xl font-semibold text-charcoal">{t('analyticsPage.stockByDistrict')}</h3>
              <p className="text-xs text-sage-500 mt-0.5">{t('analyticsPage.stockByDistrictSub')}</p>
            </div>

            <div className="relative h-60">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={(supply?.regionalSupply || []).map((r) => ({ ...r, districtLabel: localizeDistrict(r.district || r.regionLabel, lang) }))}
                    dataKey="totalQuantity"
                    nameKey="districtLabel"
                    cx="50%"
                    cy="50%"
                    innerRadius={64}
                    outerRadius={94}
                    paddingAngle={4}
                    cornerRadius={6}
                  >
                    {(supply?.regionalSupply || []).map((_, i) => (
                      <Cell key={i} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(val) => [`${Number(val).toLocaleString()} kg`, t('analyticsPage.totalKg')]}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="font-display text-xl font-bold text-charcoal">
                  {Math.round(kpis.totalKg).toLocaleString()}
                </span>
                <span className="text-[11px] font-semibold text-sage-400">{t('analyticsPage.totalKg')}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 justify-center">
              {(supply?.regionalSupply || []).map((r, i) => (
                <span
                  key={r.regionLabel}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal bg-cream border border-line px-3 py-1 rounded-full"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: DONUT_COLORS[i % DONUT_COLORS.length] }}
                  />
                  {localizeDistrict(r.district || r.regionLabel, lang)}
                </span>
              ))}
            </div>
          </div>

          {/* Buyer Demand */}
          <div className="bg-white rounded-[1.75rem] border border-line p-6 shadow-card lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-xl font-semibold text-charcoal">{t('analyticsPage.buyersWantTitle')}</h3>
                <p className="text-xs text-sage-500 mt-0.5">{t('analyticsPage.buyersWantSub')}</p>
              </div>
              <TrendingUp className="w-5 h-5 text-earth-500" />
            </div>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={(demand?.actualDemand || []).map((d) => ({ ...d, cropLabel: localizeCropName(d.cropName, lang) }))} barGap={8}>
                  <defs>
                    <linearGradient id="enqGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#D49A3A" />
                      <stop offset="100%" stopColor="#EED49B" />
                    </linearGradient>
                    <linearGradient id="searchGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#C45D3E" />
                      <stop offset="100%" stopColor="#EEC3AA" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" stroke="#EAECE6" vertical={false} />
                  <XAxis dataKey="cropLabel" tick={{ fontSize: 12, fill: '#424D3F', fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94A18D' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(212, 154, 58, 0.08)' }} />
                  <Bar dataKey="enquiryCount" name={t('analyticsPage.enquiries')} fill="url(#enqGrad)" radius={[10, 10, 4, 4]} maxBarSize={36} />
                  <Bar dataKey="searchCount" name={t('analyticsPage.searches')} fill="url(#searchGrad)" radius={[10, 10, 4, 4]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Seasonal Popularity Meters */}
          <div className="bg-white rounded-[1.75rem] border border-line p-6 shadow-card lg:col-span-5 space-y-4">
            <div>
              <h3 className="font-display text-xl font-semibold text-charcoal">{t('analyticsPage.seasonalPopTitle')}</h3>
              <p className="text-xs text-sage-500 mt-0.5">{t('analyticsPage.seasonalPopSub')}</p>
            </div>

            <div className="space-y-3.5">
              {(demand?.estimatedDemand || []).map((row, i) => {
                const colors = [
                  'from-agri-700 to-agri-400',
                  'from-earth-500 to-gold-300',
                  'from-terracotta-500 to-terracotta-300',
                  'from-sage-600 to-sage-400',
                ];
                return (
                  <div key={row.cropName} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-sage-700">
                      <span>{localizeCropName(row.cropName, lang)}</span>
                      <span className="text-charcoal font-black">{row.estimatedDemandScore}%</span>
                    </div>
                    <div className="h-3 bg-sand rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${colors[i % colors.length]} transition-all duration-700`}
                        style={{ width: `${row.estimatedDemandScore}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Farm-Gate vs. Mandi Comparison */}
          {(insights?.farmVsMandi || []).length > 0 && (
            <div className="lg:col-span-12 bg-white rounded-[1.75rem] border border-line p-6 shadow-card space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-xl font-semibold text-charcoal">
                    {t('analyticsPage.farmVsMandiTitle')}
                  </h3>
                  <p className="text-xs text-sage-500 mt-0.5">
                    {t('analyticsPage.farmVsMandiSub')}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-agri-50 text-agri-800 border border-agri-200 text-[11px] font-bold">
                  {t('analyticsPage.matched', { count: insights.farmVsMandi.length })}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-sand/80 text-agri-900 uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="px-4 py-2.5 rounded-l-xl">{t('analyticsPage.cropCol')}</th>
                      <th className="px-4 py-2.5">{t('district')}</th>
                      <th className="px-4 py-2.5">{t('analyticsPage.farmKgCol')}</th>
                      <th className="px-4 py-2.5">{t('analyticsPage.mandiKgCol')}</th>
                      <th className="px-4 py-2.5">{t('analyticsPage.spreadCol')}</th>
                      <th className="px-4 py-2.5 rounded-r-xl">{t('analyticsPage.signalCol')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {insights.farmVsMandi.map((row, idx) => {
                      const spread = Number(row.spreadPct || 0);
                      return (
                        <tr key={`${row.cropName}-${row.district}-${idx}`} className="hover:bg-cream/80 transition-colors">
                          <td className="px-4 py-3 font-bold text-charcoal">{localizeCropName(row.cropName, lang)}</td>
                          <td className="px-4 py-3 text-sage-600">{localizeDistrict(row.district, lang)}</td>
                          <td className="px-4 py-3 font-bold text-agri-900">₹{row.farmPricePerKg}</td>
                          <td className="px-4 py-3 text-charcoal">₹{row.mandiMedianPerKg}</td>
                          <td className={`px-4 py-3 font-bold ${spread < 0 ? 'text-agri-700' : 'text-terracotta-600'}`}>
                            {spread > 0 ? '+' : ''}{row.spreadPct}%
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                spread < -5
                                  ? 'bg-agri-50 text-agri-900 border-agri-200'
                                  : spread > 10
                                  ? 'bg-terracotta-50 text-terracotta-700 border-terracotta-200'
                                  : 'bg-gold-50 text-gold-700 border-gold-200'
                              }`}
                            >
                              {localizeSignal(row.signal, lang)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MARKET PRICES (Big ₹/kg cards + Low-High Track + Farm Direct) */}
      {activeTab === 'prices' && prices && (
        <div className="space-y-6">
          <form
            onSubmit={handleSyncKarnataka}
            className="bg-white rounded-3xl border border-line p-4 shadow-card flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center"
          >
            <input
              type="text"
              placeholder={t('analyticsPage.searchCropPlaceholder')}
              value={mandiCommodity}
              onChange={(e) => setMandiCommodity(e.target.value)}
              className="flex-1 bg-cream border border-line rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-medium focus:outline-none focus:border-agri-700"
            />
            <button
              type="submit"
              disabled={syncingMandi || syncingCore}
              className="bg-agri-900 hover:bg-agri-800 disabled:bg-sage-300 text-ivory font-semibold px-5 py-2.5 rounded-2xl text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${syncingMandi ? 'animate-spin' : ''}`} />
              {t('analyticsPage.syncKarnataka')}
            </button>
            <button
              type="button"
              disabled={syncingCore || syncingMandi}
              onClick={handleSyncCore}
              className="bg-gradient-to-r from-gold-400 to-earth-500 hover:from-gold-300 hover:to-earth-400 disabled:opacity-50 text-agri-950 font-extrabold px-5 py-2.5 rounded-2xl text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-all"
            >
              <Sprout className={`w-4 h-4 ${syncingCore ? 'animate-spin' : ''}`} />
              {syncingCore ? t('analyticsPage.syncing') : t('analyticsPage.refreshTopCrops')}
            </button>
          </form>

          {syncFeedback && (
            <div
              className={`rounded-2xl px-4 py-2.5 text-xs font-semibold flex items-center gap-2 ${
                syncFeedback.ok
                  ? 'bg-agri-50 text-agri-900 border border-agri-200'
                  : 'bg-earth-50 text-earth-700 border border-earth-200'
              }`}
            >
              {syncFeedback.ok ? (
                <CheckCircle2 className="w-4 h-4 text-agri-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-earth-600 shrink-0" />
              )}
              <span>{syncFeedback.message}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(prices.cropSummaries || []).slice(0, 12).map((c) => {
              const minKg = Math.round(Number(c.minPrice || 0) / 100);
              const maxKg = Math.max(minKg + 1, Math.round(Number(c.maxPrice || 0) / 100));
              const medKg = Number(c.medianPricePerKg ?? 0);
              const pos =
                maxKg > minKg
                  ? Math.min(100, Math.max(0, ((medKg - minKg) / (maxKg - minKg)) * 100))
                  : 50;
              const farmKg = farmAvgByCrop.get(c.cropName.toLowerCase()) ?? null;
              const isReliable = Number(c.sampleCount || 0) >= 3;
              const relText = c.reliabilityLabel === 'Recent data'
                ? t('analyticsPage.reliabilityRecent')
                : c.reliabilityLabel === 'Stale data'
                ? t('analyticsPage.reliabilityStale')
                : c.reliabilityLabel === 'Limited data'
                ? t('analyticsPage.reliabilityLimited')
                : (isReliable ? t('analyticsPage.reliabilityRecent') : t('analyticsPage.reliabilityLimited'));

              return (
                <div
                  key={c.cropName}
                  className="bg-white rounded-3xl border border-line p-5 shadow-card hover:shadow-editorial hover:-translate-y-0.5 transition-all duration-200 space-y-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-display text-base font-bold text-charcoal leading-tight">
                      {localizeCropName(c.cropName, lang)}
                    </h4>
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-bold shrink-0 ${
                        c.reliabilityLabel === 'Recent data'
                          ? 'text-emerald-700'
                          : c.reliabilityLabel === 'Stale data'
                          ? 'text-rose-600'
                          : 'text-amber-700'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          c.reliabilityLabel === 'Recent data'
                            ? 'bg-emerald-500'
                            : c.reliabilityLabel === 'Stale data'
                            ? 'bg-rose-500'
                            : 'bg-amber-400'
                        }`}
                      />
                      {relText}
                    </span>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-sage-400">{t('analyticsPage.mandiPriceLabel')}</p>
                    <div className="flex items-baseline gap-1">
                      <span className="font-display text-3xl font-bold text-agri-800 tracking-tight">
                        ₹{c.medianPricePerKg}
                      </span>
                      <span className="text-xs font-bold text-sage-400">/ kg</span>
                    </div>
                    <p className="text-[11px] font-medium text-sage-400 mt-0.5">
                      ₹{c.medianPrice} / qtl • {c.priceMethod || 'IQR-Trimmed Median'} ({c.marketCount} APMC{c.marketCount === 1 ? '' : 's'})
                    </p>
                  </div>

                  {farmKg != null && (
                    <div
                      className={`rounded-2xl px-3 py-1.5 text-[11px] font-bold flex items-center justify-between ${
                        farmKg <= medKg
                          ? 'bg-agri-50 text-agri-900 border border-agri-200'
                          : 'bg-earth-50 text-earth-700 border border-earth-200'
                      }`}
                    >
                      <span>{t('analyticsPage.farmDirect')}</span>
                      <span>₹{farmKg}/kg</span>
                    </div>
                  )}

                  {/* Low ──●── High Track */}
                  <div className="space-y-1.5">
                    <div className="relative h-2 bg-sand rounded-full">
                      <div className="absolute inset-0 rounded-full bg-gradient-to-r from-sage-300 via-agri-500 to-gold-400" />
                      <span
                        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-white border-[3px] border-agri-900 shadow"
                        style={{ left: `${pos}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] font-bold text-sage-400">
                      <span>{t('analyticsPage.lowPrice', { price: minKg })}</span>
                      <span>{t('analyticsPage.highPrice', { price: maxKg })}</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-sage-500 pt-2 border-t border-line truncate">
                    {t('analyticsPage.topMarket')} <span className="font-bold text-charcoal">{c.latestMarket}</span>
                  </p>
                </div>
              );
            })}
          </div>

          {/* Smooth Price Trend Chart */}
          <div className="bg-white rounded-[1.75rem] border border-line p-6 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="font-display text-xl font-semibold text-charcoal">{t('analyticsPage.priceTrendTitle')}</h3>
                  <TrendBadge direction={prices.cropSummaries?.[0]?.trendDirection} />
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-agri-50 text-agri-800 border border-agri-200">
                    {prices.priceScope === 'DISTRICT' ? `${prices.district} APMC` : 'Karnataka Median'}
                  </span>
                </div>
                <p className="text-xs text-sage-500">
                  {trends?.singleDateMode
                    ? t('analyticsPage.sameDayTrendSub')
                    : t('analyticsPage.dailyTrendSub')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex bg-cream border border-line rounded-xl p-1 gap-1">
                  {[7, 30, 90].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => handleTrendFilter(selectedCropTrend, d)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                        trendDays === d ? 'bg-agri-900 text-ivory' : 'text-sage-600 hover:text-charcoal'
                      }`}
                    >
                      {d}d
                    </button>
                  ))}
                </div>
                <select
                  value={selectedCropTrend}
                  onChange={(e) => handleTrendFilter(e.target.value, trendDays)}
                  className="bg-cream border border-line rounded-2xl px-4 py-2 text-xs font-bold text-charcoal focus:outline-none focus:border-agri-700"
                >
                  <option value="">{t('analyticsPage.allKarnatakaCrops')}</option>
                  {(prices.cropSummaries || []).map((c) => (
                    <option key={c.cropName} value={c.cropName}>
                      {localizeCropName(c.cropName, lang)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="h-72">
              {(trends?.points || []).length >= 2 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={(trends?.points || []).slice(-30)}>
                    <defs>
                      <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#1E4D38" stopOpacity={0.32} />
                        <stop offset="100%" stopColor="#1E4D38" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="4 4" stroke="#EAECE6" vertical={false} />
                    <XAxis
                      dataKey={trends?.singleDateMode ? 'timeLabel' : 'date'}
                      tickFormatter={(v) => (trends?.singleDateMode ? v : shortDateLabel(v))}
                      tick={{ fontSize: 11, fill: '#566352', fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis tick={{ fontSize: 11, fill: '#94A18D' }} axisLine={false} tickLine={false} unit="₹" />
                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                      labelFormatter={(_, payload) => payload?.[0]?.payload?.dateTimeLabel || payload?.[0]?.payload?.date || ''}
                    />
                    <Area
                      type="monotone"
                      dataKey="avgPricePerKg"
                      name="Modal ₹/kg"
                      stroke="#1E4D38"
                      strokeWidth={2.5}
                      fill="url(#trendGrad)"
                      dot={{ r: 4, fill: '#1E4D38', strokeWidth: 2, stroke: '#fff' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="emaPricePerKg"
                      name="EMA Trend ₹/kg"
                      stroke="#C45D3E"
                      strokeWidth={2.5}
                      strokeDasharray="5 4"
                      fill="none"
                      dot={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (prices?.cropSummaries || []).length > 0 ? (
                <div className="h-full flex flex-col">
                  <p className="text-[11px] font-semibold text-sage-500 mb-2">
                    {t('analyticsPage.singleDaySnapshot', { date: trends?.points?.[0]?.dateTimeLabel || prices?.cropSummaries?.[0]?.latestDate || '' })}
                  </p>
                  <div className="flex-1 min-h-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={(prices?.cropSummaries || [])
                          .filter((c) => !selectedCropTrend || c.cropName.toLowerCase().includes(selectedCropTrend.toLowerCase()))
                          .slice(0, 10)
                          .map((c) => {
                            const displayName = localizeCropName(c.cropName, lang);
                            return {
                              crop: displayName.length > 14 ? `${displayName.slice(0, 13)}…` : displayName,
                              fullCrop: displayName,
                              minKg: Math.round((Number(c.minPrice || 0) / 100) * 100) / 100,
                              modalKg: Number(c.medianPricePerKg || 0),
                              maxKg: Math.round((Number(c.maxPrice || 0) / 100) * 100) / 100,
                            };
                          })}
                        barGap={4}
                        barCategoryGap="24%"
                      >
                        <CartesianGrid strokeDasharray="4 4" stroke="#EAECE6" vertical={false} />
                        <XAxis dataKey="crop" tick={{ fontSize: 10, fill: '#566352', fontWeight: 600 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: '#94A18D' }} axisLine={false} tickLine={false} unit="₹" />
                        <Tooltip
                          contentStyle={TOOLTIP_STYLE}
                          labelFormatter={(_, payload) => payload?.[0]?.payload?.fullCrop || ''}
                        />
                        <Bar dataKey="minKg" name="Min ₹/kg" fill="#9BB9A1" radius={[6, 6, 0, 0]} maxBarSize={22} />
                        <Bar dataKey="modalKg" name="Modal ₹/kg" fill="#1E4D38" radius={[6, 6, 0, 0]} maxBarSize={22} />
                        <Bar dataKey="maxKg" name="Max ₹/kg" fill="#C45D3E" radius={[6, 6, 0, 0]} maxBarSize={22} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-sage-500">
                  {t('analyticsPage.noPriceData')}
                </div>
              )}
            </div>
          </div>

          {/* Live Farm-Gate vs. Mandi Comparison */}
          {(insights?.farmVsMandi || []).length > 0 && (
            <div className="bg-white rounded-[1.75rem] border border-line p-6 shadow-card space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-xl font-semibold text-charcoal">
                    {t('analyticsPage.farmVsMandiTitle')}
                  </h3>
                  <p className="text-xs text-sage-500 mt-0.5">
                    {t('analyticsPage.farmVsMandiSub')}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-agri-50 text-agri-800 border border-agri-200 text-[11px] font-bold">
                  {t('analyticsPage.matched', { count: insights.farmVsMandi.length })}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-sand/80 text-agri-900 uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="px-4 py-2.5 rounded-l-xl">{t('analyticsPage.cropCol')}</th>
                      <th className="px-4 py-2.5">{t('district')}</th>
                      <th className="px-4 py-2.5">{t('analyticsPage.farmKgCol')}</th>
                      <th className="px-4 py-2.5">{t('analyticsPage.mandiKgCol')}</th>
                      <th className="px-4 py-2.5">{t('analyticsPage.spreadCol')}</th>
                      <th className="px-4 py-2.5 rounded-r-xl">{t('analyticsPage.signalCol')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {insights.farmVsMandi.map((row, idx) => {
                      const spread = Number(row.spreadPct || 0);
                      return (
                        <tr key={`${row.cropName}-${row.district}-${idx}`} className="hover:bg-cream/80 transition-colors">
                          <td className="px-4 py-3 font-bold text-charcoal">{localizeCropName(row.cropName, lang)}</td>
                          <td className="px-4 py-3 text-sage-600">{localizeDistrict(row.district, lang)}</td>
                          <td className="px-4 py-3 font-bold text-agri-900">₹{row.farmPricePerKg}</td>
                          <td className="px-4 py-3 text-charcoal">₹{row.mandiMedianPerKg}</td>
                          <td className={`px-4 py-3 font-bold ${spread < 0 ? 'text-agri-700' : 'text-terracotta-600'}`}>
                            {spread > 0 ? '+' : ''}{row.spreadPct}%
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                spread < -5
                                  ? 'bg-agri-50 text-agri-900 border-agri-200'
                                  : spread > 10
                                  ? 'bg-terracotta-50 text-terracotta-700 border-terracotta-200'
                                  : 'bg-gold-50 text-gold-700 border-gold-200'
                              }`}
                            >
                              {localizeSignal(row.signal, lang)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: WEATHER */}
      {activeTab === 'weather' && (
        <div className="space-y-6">
          {weather?.available ? (
            <>
              <div className="bg-gradient-to-br from-sky-700 via-sky-600 to-teal-600 text-ivory rounded-[2rem] p-6 sm:p-8 shadow-editorial flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 bg-white/20 px-3 py-1 rounded-full text-[11px] font-bold">
                    <Sun className="w-3.5 h-3.5" /> {t('analyticsPage.weatherBadge')}
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
                    {localizeDistrict(weather.hub, lang)}, {localizeState('Karnataka', lang)}
                  </h2>
                  <p className="text-xs sm:text-sm text-sky-50/90">
                    {t('analyticsPage.weatherSub')}
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <div className="bg-white/15 backdrop-blur-sm border border-white/20 rounded-2xl px-4 py-3 text-center min-w-[92px]">
                    <Thermometer className="w-4 h-4 mx-auto mb-1 text-gold-200" />
                    <p className="text-lg font-black">{weather.avgMaxTempC}°C</p>
                    <p className="text-[10px] font-semibold text-sky-100">{t('analyticsPage.avgHigh')}</p>
                  </div>
                  <div className="bg-white/15 backdrop-blur-sm border border-white/20 rounded-2xl px-4 py-3 text-center min-w-[92px]">
                    <CloudRain className="w-4 h-4 mx-auto mb-1 text-sky-100" />
                    <p className="text-lg font-black">{weather.totalRainfall7dMm}mm</p>
                    <p className="text-[10px] font-semibold text-sky-100">{t('analyticsPage.rain7d')}</p>
                  </div>
                  <div className="bg-white/15 backdrop-blur-sm border border-white/20 rounded-2xl px-4 py-3 text-center min-w-[92px]">
                    <CloudRain className="w-4 h-4 mx-auto mb-1 text-teal-100" />
                    <p className="text-lg font-black">{weather.totalRainfall30dMm ?? weather.totalRainfall7dMm}mm</p>
                    <p className="text-[10px] font-semibold text-sky-100">{t('analyticsPage.rain30d')}</p>
                  </div>
                  <div className="bg-white/15 backdrop-blur-sm border border-white/20 rounded-2xl px-4 py-3 text-center min-w-[92px]">
                    <Droplets className="w-4 h-4 mx-auto mb-1 text-teal-100" />
                    <p className="text-lg font-black">{weather.avgHumidityPct}%</p>
                    <p className="text-[10px] font-semibold text-sky-100">{t('analyticsPage.humidity')}</p>
                  </div>
                </div>
              </div>

              {(weather.alerts || []).length > 0 && (
                <div className="space-y-2.5">
                  {weather.alerts.map((al, i) => (
                    <div
                      key={`${al.type}-${i}`}
                      className={`rounded-2xl border px-4 py-3.5 flex items-start gap-3 ${
                        al.severity === 'CRITICAL'
                          ? 'bg-rose-50 border-rose-300 text-rose-900'
                          : al.severity === 'WARNING'
                          ? 'bg-amber-50 border-amber-300 text-amber-900'
                          : 'bg-sky-50 border-sky-200 text-sky-900'
                      }`}
                    >
                      <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-extrabold uppercase tracking-wide">
                          {al.title} ({al.severity})
                        </p>
                        <p className="text-xs mt-0.5 opacity-90">{al.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="bg-white rounded-[1.75rem] border border-line p-6 shadow-card space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-charcoal">
                      {t('analyticsPage.tempRainNextDays', { days: weatherRange === '30d' ? 30 : weatherRange === '16d' ? 16 : 7 })}
                    </h3>
                    <p className="text-xs text-sage-500 mt-0.5">
                      {t('analyticsPage.tempRainSub')}
                    </p>
                  </div>
                  <div className="inline-flex bg-cream border border-line rounded-xl p-1 gap-1">
                    {['7d', '16d', '30d'].map((rng) => (
                      <button
                        key={rng}
                        type="button"
                        onClick={() => setWeatherRange(rng)}
                        className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all ${
                          weatherRange === rng
                            ? 'bg-agri-900 text-ivory shadow-sm'
                            : 'text-sage-600 hover:text-charcoal'
                        }`}
                      >
                        {rng === '7d' ? t('analyticsPage.days7') : rng === '16d' ? t('analyticsPage.days16') : t('analyticsPage.days30')}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={weatherChartData}>
                      <defs>
                        <linearGradient id="rainBarGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#0284c7" stopOpacity={0.9} />
                          <stop offset="100%" stopColor="#bae6fd" stopOpacity={0.6} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="4 4" stroke="#EAECE6" vertical={false} />
                      <XAxis dataKey={weatherRange === '7d' ? 'day' : 'shortDate'} tick={{ fontSize: 11, fill: '#424D3F', fontWeight: 600 }} axisLine={false} tickLine={false} />
                      <YAxis yAxisId="temp" tick={{ fontSize: 11, fill: '#C45D3E' }} axisLine={false} tickLine={false} unit="°" />
                      <YAxis yAxisId="rain" orientation="right" tick={{ fontSize: 11, fill: '#0284c7' }} axisLine={false} tickLine={false} unit="mm" />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Bar yAxisId="rain" dataKey="rainfallMm" name="Rain (mm)" fill="url(#rainBarGrad)" radius={[8, 8, 2, 2]} maxBarSize={32} />
                      <Line yAxisId="temp" type="monotone" dataKey="maxTempC" name="High (°C)" stroke="#C45D3E" strokeWidth={2.5} dot={{ r: weatherRange === '30d' ? 2 : 4, fill: '#C45D3E', stroke: '#fff', strokeWidth: 1.5 }} />
                      <Line yAxisId="temp" type="monotone" dataKey="minTempC" name="Low (°C)" stroke="#143628" strokeWidth={2} strokeDasharray="4 4" dot={false} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                {weatherChartData.slice(0, weatherRange === '7d' ? 7 : 14).map((d) => (
                  <div key={d.date} className="bg-white rounded-2xl border border-line p-3.5 text-center shadow-card space-y-1.5">
                    <p className="text-xs font-extrabold text-charcoal">{d.day}</p>
                    <p className="text-[10px] font-medium text-sage-400">{d.shortDate}</p>
                    <p className="text-base font-black text-terracotta-500">{d.maxTempC}°</p>
                    <p className="text-[11px] font-semibold text-sage-400">{t('analyticsPage.lowTemp', { temp: d.minTempC })}</p>
                    <div className="pt-1 border-t border-line text-[10px] font-bold text-sky-700">
                      {d.rainfallMm} mm • {d.humidityPct}%
                    </div>
                  </div>
                ))}
              </div>

              {weather.advisories?.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {weather.advisories.map((tip, idx) => (
                    <div key={idx} className="bg-agri-50 border border-agri-200 rounded-2xl p-4 flex items-start gap-3 text-xs sm:text-sm font-medium text-agri-950">
                      <CheckCircle2 className="w-5 h-5 text-agri-700 shrink-0 mt-0.5" />
                      <span>{tip}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="bg-white rounded-3xl border border-line p-10 text-center text-sm text-sage-500">
              {t('analyticsPage.weatherUnavailable')}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: WHAT TO GROW (District-Specific 31-District Profiles + ScoreRing) */}
      {activeTab === 'recommendations' && recommendations && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-3xl border border-line p-4 shadow-card">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-bold text-charcoal">
              <MapPin className="w-4 h-4 text-terracotta-500" />
              <span>{t('analyticsPage.suggestionsFor')} <span className="text-agri-800">{localizeDistrict(district || 'Karnataka', lang)}, {localizeState('Karnataka', lang)}</span></span>
              {recommendations.agroZone && (
                <span className="px-2.5 py-0.5 rounded-full bg-agri-50 border border-agri-200 text-agri-900 text-[11px] font-semibold">
                  {recommendations.agroZone}
                </span>
              )}
              {recommendations.soilType && (
                <span className="px-2.5 py-0.5 rounded-full bg-earth-50 border border-earth-200 text-earth-700 text-[11px] font-semibold">
                  {recommendations.soilType}
                </span>
              )}
            </div>
            <div className="flex gap-1.5 bg-sand p-1 rounded-2xl">
              {['', 'Rabi', 'Kharif', 'Zaid (Summer)'].map((s) => {
                const label = s === ''
                  ? t('analyticsPage.autoSeason', { season: recommendations.seasonContext })
                  : s === 'Rabi'
                  ? t('analyticsPage.rabi')
                  : s === 'Kharif'
                  ? t('analyticsPage.kharif')
                  : t('analyticsPage.zaid');
                const active = season === s;
                return (
                  <button
                    key={s || 'auto'}
                    type="button"
                    onClick={() => handleSeasonChange(s)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      active ? 'bg-white text-agri-900 shadow-sm' : 'text-sage-600 hover:text-charcoal'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {(recommendations.recommendations || []).map((rec) => {
              const score = rec.suitabilityScore ?? 0;
              const tier =
                score >= 75
                  ? { label: rec.matchTag || 'High Potential', style: 'bg-agri-50 text-agri-800 border-agri-200' }
                  : score >= 58
                  ? { label: rec.matchTag || 'Good Option', style: 'bg-earth-50 text-earth-700 border-earth-200' }
                  : { label: rec.matchTag || 'Watch Market', style: 'bg-sand text-sage-700 border-line' };

              return (
                <div
                  key={rec.cropName}
                  className="bg-white rounded-[1.75rem] border border-line p-5 shadow-card hover:shadow-editorial hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <span className={`inline-block text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${tier.style}`}>
                        {tier.label}
                      </span>
                      <h4 className="font-display text-lg font-bold text-charcoal">{localizeCropName(rec.cropName, lang)}</h4>
                    </div>
                    <ScoreRing score={score} />
                  </div>

                  <p className="text-xs sm:text-sm text-sage-600 leading-relaxed">{rec.rationale}</p>

                  <div className="pt-3 border-t border-line flex items-center justify-between gap-2">
                    <TrendBadge direction={rec.indicativeTrend} />
                    {Number(rec.referencePricePerKg || 0) > 0 && (
                      <span className="text-xs font-extrabold text-agri-800 bg-agri-50 px-2.5 py-1 rounded-full">
                        ₹{rec.referencePricePerKg}/kg
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Interactive Cultivation Cost & Estimated Profit Calculator */}
          {(() => {
            const totalCost =
              (Number(costCalc.seed) || 0) +
              (Number(costCalc.fertilizer) || 0) +
              (Number(costCalc.labour) || 0) +
              (Number(costCalc.irrigation) || 0) +
              (Number(costCalc.other) || 0);
            const expectedRevenue =
              (Number(costCalc.expectedYieldKg) || 0) * (Number(costCalc.expectedPricePerKg) || 0);
            const estimatedProfit = expectedRevenue - totalCost;
            return (
              <div className="bg-white rounded-[1.75rem] border border-line p-6 shadow-card space-y-4">
                <div>
                  <h3 className="font-display text-xl font-semibold text-charcoal">
                    {t('analyticsPage.costCalcTitle')}
                  </h3>
                  <p className="text-xs text-sage-500 mt-0.5">
                    {t('analyticsPage.costCalcSub')}
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                  {[
                    { key: 'seed', label: t('analyticsPage.seedCost') },
                    { key: 'fertilizer', label: t('analyticsPage.fertilizerCost') },
                    { key: 'labour', label: t('analyticsPage.labourCost') },
                    { key: 'irrigation', label: t('analyticsPage.irrigationCost') },
                    { key: 'other', label: t('analyticsPage.otherCost') },
                    { key: 'expectedYieldKg', label: t('analyticsPage.yieldKg') },
                    { key: 'expectedPricePerKg', label: t('analyticsPage.sellPriceKg') },
                  ].map((f) => (
                    <div key={f.key}>
                      <label className="block text-[10px] font-bold text-sage-500 uppercase mb-1">
                        {f.label}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={costCalc[f.key]}
                        onChange={(e) => setCostCalc((prev) => ({ ...prev, [f.key]: e.target.value }))}
                        className="w-full bg-cream border border-line rounded-xl px-3 py-2 text-xs font-bold text-charcoal focus:outline-none focus:border-agri-700"
                      />
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  <div className="rounded-2xl bg-sand/70 border border-line px-4 py-3">
                    <p className="text-[10px] font-bold uppercase text-sage-500">{t('analyticsPage.totalCost')}</p>
                    <p className="font-display text-xl font-bold text-charcoal">₹{Math.round(totalCost).toLocaleString('en-IN')}</p>
                  </div>
                  <div className="rounded-2xl bg-agri-50 border border-agri-200 px-4 py-3">
                    <p className="text-[10px] font-bold uppercase text-agri-700">{t('analyticsPage.estRevenue')}</p>
                    <p className="font-display text-xl font-bold text-agri-900">₹{Math.round(expectedRevenue).toLocaleString('en-IN')}</p>
                  </div>
                  <div className={`rounded-2xl border px-4 py-3 ${estimatedProfit >= 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'}`}>
                    <p className={`text-[10px] font-bold uppercase ${estimatedProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{t('analyticsPage.estProfit')}</p>
                    <p className={`font-display text-xl font-bold ${estimatedProfit >= 0 ? 'text-emerald-900' : 'text-rose-900'}`}>
                      {estimatedProfit >= 0 ? '' : '-'}₹{Math.abs(Math.round(estimatedProfit)).toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
              </div>
            );
          })()}

          <p className="text-[11px] text-sage-400 text-center px-4">
            {t('analyticsPage.advisoryDisclaimer')}
          </p>
        </div>
      )}
    </div>
  );
}
