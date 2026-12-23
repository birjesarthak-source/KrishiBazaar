import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  Sprout,
  TrendingUp,
  IndianRupee,
  Compass,
  AlertTriangle,
  Database,
  RefreshCw,
} from 'lucide-react';
import { analyticsService } from '../shared/services/analyticsService';
import LoadingSpinner from '../shared/components/LoadingSpinner';
import ErrorMessage from '../shared/components/ErrorMessage';

const PIE_COLORS = ['#1b511f', '#2e7d32', '#5ab468', '#eab308', '#ca8a04', '#0ea5e9'];

export default function AnalyticsDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'supply';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [supply, setSupply] = useState(null);
  const [demand, setDemand] = useState(null);
  const [prices, setPrices] = useState(null);
  const [trends, setTrends] = useState(null);
  const [recommendations, setRecommendations] = useState(null);

  const [selectedCropTrend, setSelectedCropTrend] = useState('');
  const [recState, setRecState] = useState('');
  const [recSeason, setRecSeason] = useState('');
  const [mandiStatus, setMandiStatus] = useState(null);
  const [mandiCommodity, setMandiCommodity] = useState('');
  const [mandiState, setMandiState] = useState('');
  const [syncingMandi, setSyncingMandi] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t && ['supply', 'demand', 'prices', 'recommendations'].includes(t)) {
      setActiveTab(t);
    }
  }, [searchParams]);

  const loadAnalytics = async () => {
    setLoading(true);
    setError('');
    try {
      const [supRes, demRes, priRes, treRes, recRes, statusRes] = await Promise.all([
        analyticsService.getSupply(),
        analyticsService.getDemand(),
        analyticsService.getPrices(),
        analyticsService.getTrends(selectedCropTrend),
        analyticsService.getRecommendations(recState, recSeason),
        analyticsService.getMandiStatus().catch(() => ({ data: null })),
      ]);
      setSupply(supRes.data);
      setDemand(demRes.data);
      setPrices(priRes.data);
      setTrends(treRes.data);
      setRecommendations(recRes.data);
      setMandiStatus(statusRes.data);
    } catch (err) {
      setError(err.message || 'Failed to load analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const handleTrendFilter = async (crop) => {
    setSelectedCropTrend(crop);
    try {
      const res = await analyticsService.getTrends(crop);
      setTrends(res.data);
    } catch {
      // ignore
    }
  };

  const handleSyncMandi = async (e) => {
    e.preventDefault();
    setSyncingMandi(true);
    setSyncFeedback(null);
    try {
      const res = await analyticsService.syncLiveMandi({
        commodity: mandiCommodity.trim() || undefined,
        state: mandiState.trim() || undefined,
      });
      setSyncFeedback({ ok: true, message: res.data?.message || res.message });
      await loadAnalytics();
    } catch (err) {
      setSyncFeedback({ ok: false, message: err.message || 'Live mandi sync failed.' });
    } finally {
      setSyncingMandi(false);
    }
  };

  const handleRecFilter = async (e) => {
    e.preventDefault();
    try {
      const res = await analyticsService.getRecommendations(recState, recSeason);
      setRecommendations(res.data);
    } catch {
      // ignore
    }
  };

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  if (loading) return <LoadingSpinner label="Loading Agricultural Analytics..." />;
  if (error) return <div className="max-w-6xl mx-auto p-6"><ErrorMessage message={error} onRetry={loadAnalytics} /></div>;

  const tabs = [
    { id: 'supply', label: 'Crop Supply', icon: Sprout },
    { id: 'demand', label: 'Crop Demand', icon: TrendingUp },
    { id: 'prices', label: 'Market Prices & Trends', icon: IndianRupee },
    { id: 'recommendations', label: 'Crop Recommendations', icon: Compass },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-agri-950 via-agri-900 to-agri-800 text-white rounded-3xl p-7 sm:p-9 shadow-xl space-y-3">
        <span className="bg-earth-400/20 text-earth-200 border border-earth-400/30 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider inline-block">
          Agricultural Market Intelligence
        </span>
        <h1 className="text-2xl sm:text-3xl font-black">Crop Supply, Demand & Market Price Analytics</h1>
        <p className="text-xs sm:text-sm text-emerald-100/85 max-w-3xl">
          Understand live platform supply, real customer enquiry demand, indicative reference mandi prices, and seasonal planning guidance before your next cultivation cycle.
        </p>
      </div>

      {/* Sub-Navigation */}
      <div className="flex flex-wrap gap-2 bg-slate-100 p-1.5 rounded-2xl w-fit border border-slate-200">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => switchTab(t.id)}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${activeTab === t.id ? 'bg-white text-agri-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* A. CROP SUPPLY DASHBOARD */}
      {activeTab === 'supply' && supply && (
        <div className="space-y-6">
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-3 text-xs font-bold text-emerald-900 flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-600" />
            <span>{supply.dataLabel} • Total Available Lots: {supply.totalAvailableListings}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm lg:col-span-7 space-y-4">
              <h3 className="text-lg font-black text-slate-900">Farmers & Quantity Available by Crop</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={supply.cropSupply}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="cropName" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="totalQuantity" name="Available Quantity" fill="#2e7d32" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="farmerCount" name="Farmers Growing" fill="#eab308" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm lg:col-span-5 space-y-4">
              <h3 className="text-lg font-black text-slate-900">Crop Availability by State & District</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={supply.regionalSupply}
                      dataKey="listingCount"
                      nameKey="regionLabel"
                      cx="50%"
                      cy="50%"
                      outerRadius={95}
                      label
                    >
                      {supply.regionalSupply.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* B. CROP DEMAND DASHBOARD */}
      {activeTab === 'demand' && demand && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm lg:col-span-7 space-y-4">
              <div>
                <span className="text-[10px] font-extrabold uppercase bg-agri-100 text-agri-800 px-2.5 py-1 rounded-full">
                  Actual Customer Activity
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-2">
                  Searches, Enquiries & Order Quantities
                </h3>
                <p className="text-xs text-slate-500">{demand.actualDemandNote}</p>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={demand.actualDemand}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="cropName" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="searchCount" name="Customer Searches" fill="#1b511f" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="enquiryCount" name="Direct Enquiries" fill="#eab308" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-amber-200 p-6 shadow-sm lg:col-span-5 space-y-4">
              <div>
                <span className="text-[10px] font-extrabold uppercase bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full">
                  Estimated Baseline (Reference Only)
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-2">Estimated Seasonal Demand Index</h3>
                <p className="text-xs text-slate-500">{demand.estimatedDemandNote}</p>
              </div>

              <div className="space-y-3">
                {demand.estimatedDemand.map((row, idx) => (
                  <div key={idx} className="bg-amber-50/60 border border-amber-200/70 rounded-2xl p-3.5">
                    <div className="flex justify-between text-xs font-extrabold text-slate-800 mb-1.5">
                      <span>{row.cropName} ({row.periodLabel})</span>
                      <span>Score: {row.estimatedDemandScore}/100</span>
                    </div>
                    <div className="h-2 bg-amber-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-earth-500 rounded-full"
                        style={{ width: `${row.estimatedDemandScore}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* C. MARKET PRICE & TREND DASHBOARD */}
      {activeTab === 'prices' && prices && (
        <div className="space-y-6">
          {/* Live External AGMARKNET Filter & Refresh Bar (API key managed securely on backend) */}
          <form onSubmit={handleSyncMandi} className="bg-white rounded-3xl border border-agri-200 p-5 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-extrabold uppercase text-agri-700">
                  AGMARKNET Daily Market Feed (data.gov.in)
                </span>
                <h3 className="text-base font-black text-slate-900">
                  Mandi Price Feed & Regional Refresh
                </h3>
              </div>
              <span className={`text-xs font-bold px-3 py-1 rounded-full ${mandiStatus?.serverKeyConfigured ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                {mandiStatus?.serverKeyConfigured ? 'Live Backend API Connected' : 'Demo Fallback (Backend Key Not Configured)'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Filter by Commodity (e.g. Onion, Tomato)"
                value={mandiCommodity}
                onChange={(e) => setMandiCommodity(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs"
              />
              <input
                type="text"
                placeholder="Filter by State (e.g. Maharashtra)"
                value={mandiState}
                onChange={(e) => setMandiState(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs"
              />
              <button
                type="submit"
                disabled={syncingMandi}
                className="bg-agri-600 hover:bg-agri-700 disabled:bg-slate-300 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncingMandi ? 'animate-spin' : ''}`} />
                {syncingMandi ? 'Refreshing Prices...' : 'Refresh Live Mandi Prices'}
              </button>
            </div>

            {syncFeedback && (
              <div className={`text-xs font-semibold px-3 py-2 rounded-xl ${syncFeedback.ok ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-amber-50 text-amber-900 border border-amber-200'}`}>
                {syncFeedback.message}
              </div>
            )}
          </form>

          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong>Transparency Notice:</strong> {prices.disclaimer}{' '}
              <span className="font-bold">Last Updated: {new Date(prices.lastUpdated).toLocaleDateString()}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {prices.cropSummaries.map((c) => (
              <div key={c.cropName} className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-lg font-black text-slate-900">{c.cropName}</h4>
                  <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${c.isDemoData ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                    {c.isDemoData ? 'Demo Data' : 'Live AGMARKNET'}
                  </span>
                </div>
                <div className="text-2xl font-black text-agri-700">
                  ₹{c.avgPrice} <span className="text-xs font-semibold text-slate-500">/ {c.unit} avg</span>
                </div>
                <div className="flex justify-between text-xs text-slate-600 pt-2 border-t border-slate-100">
                  <span>Min: <strong>₹{c.minPrice}</strong></span>
                  <span>Max: <strong>₹{c.maxPrice}</strong></span>
                </div>
                <div className="text-[11px] text-slate-400">
                  {c.latestMarket} • {c.dataSource}
                </div>
              </div>
            ))}
          </div>

          {/* Historical Trend Chart */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-black text-slate-900">Historical Reference Price Trends</h3>
                <p className="text-xs text-slate-500">Compare min, average, and max prices across dates and markets</p>
              </div>
              <select
                value={selectedCropTrend}
                onChange={(e) => handleTrendFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-bold"
              >
                <option value="">All Crops</option>
                {prices.cropSummaries.map((c) => (
                  <option key={c.cropName} value={c.cropName}>{c.cropName}</option>
                ))}
              </select>
            </div>

            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trends?.points || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="avgPrice" name="Average ₹/qtl" stroke="#2e7d32" strokeWidth={3} />
                  <Line type="monotone" dataKey="maxPrice" name="Max ₹/qtl" stroke="#eab308" strokeWidth={2} />
                  <Line type="monotone" dataKey="minPrice" name="Min ₹/qtl" stroke="#64748b" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* D. INDICATIVE CROP RECOMMENDATION SYSTEM */}
      {activeTab === 'recommendations' && recommendations && (
        <div className="space-y-6">
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 text-xs text-amber-950 flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong>Indicative Guidance Only (No Profit Guarantee):</strong> {recommendations.disclaimer}
            </div>
          </div>

          <form onSubmit={handleRecFilter} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">State Context</label>
              <input
                type="text"
                placeholder="e.g. Karnataka"
                value={recState}
                onChange={(e) => setRecState(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Season</label>
              <select
                value={recSeason}
                onChange={(e) => setRecSeason(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold"
              >
                <option value="">Auto ({recommendations.seasonContext})</option>
                <option value="Kharif">Kharif</option>
                <option value="Rabi">Rabi</option>
                <option value="Zaid (Summer)">Zaid (Summer)</option>
              </select>
            </div>
            <button
              type="submit"
              className="bg-agri-600 hover:bg-agri-700 text-white font-bold px-4 py-2 rounded-xl text-xs"
            >
              Update Guidance
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {recommendations.recommendations.map((rec) => (
              <div key={rec.cropName} className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-lg font-black text-slate-900">{rec.cropName}</h4>
                  <span className="text-[11px] font-extrabold bg-agri-100 text-agri-800 px-2.5 py-1 rounded-full">
                    {rec.indicativeTrend}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{rec.rationale}</p>
                <div className="pt-2 border-t border-slate-100 text-[11px] font-semibold text-slate-500">
                  Evaluate local soil, weather & water availability before sowing.
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
