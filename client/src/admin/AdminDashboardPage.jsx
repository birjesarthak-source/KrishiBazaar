import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  Check,
  X,
  MapPin,
  Phone,
  Search,
  Users,
  Clock3,
  BadgeCheck,
  CircleX,
} from 'lucide-react';
import { adminService } from '../shared/services/adminService';
import LoadingSpinner from '../shared/components/LoadingSpinner';
import ErrorMessage from '../shared/components/ErrorMessage';

export default function AdminDashboardPage({ showToast }) {
  const [farmers, setFarmers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [busyId, setBusyId] = useState(null);
  const [search, setSearch] = useState('');

  const loadFarmers = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.getFarmers();
      setFarmers(res.data || []);
    } catch (err) {
      setError(err.message || 'Could not load farmers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFarmers();
  }, []);

  const counts = useMemo(() => {
    const verified = farmers.filter((f) => f.verificationStatus === 'VERIFIED').length;
    const rejected = farmers.filter((f) => f.verificationStatus === 'REJECTED').length;
    const pending = farmers.length - verified - rejected;
    return { total: farmers.length, pending, verified, rejected };
  }, [farmers]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return farmers.filter((farmer) => {
      const matchesFilter =
        filter === 'ALL' ||
        (filter === 'VERIFIED' && farmer.verificationStatus === 'VERIFIED') ||
        (filter === 'REJECTED' && farmer.verificationStatus === 'REJECTED') ||
        (filter === 'PENDING' &&
          farmer.verificationStatus !== 'VERIFIED' &&
          farmer.verificationStatus !== 'REJECTED');

      const matchesSearch =
        !query ||
        farmer.fullName?.toLowerCase().includes(query) ||
        farmer.mobileNumber?.toLowerCase().includes(query) ||
        farmer.village?.toLowerCase().includes(query) ||
        farmer.district?.toLowerCase().includes(query) ||
        farmer.state?.toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [farmers, filter, search]);

  const handleAction = async (id, action) => {
    setBusyId(id);
    try {
      const res =
        action === 'VERIFY'
          ? await adminService.verifyFarmer(id, 'Verified by Admin')
          : await adminService.rejectFarmer(id, 'Rejected by Admin');
      setFarmers((prev) => prev.map((f) => (f.id === id ? res.data : f)));
      showToast(action === 'VERIFY' ? 'Farmer verified!' : 'Farmer verification rejected.', 'success');
    } catch (err) {
      showToast(err.message || 'Action failed.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <LoadingSpinner label="Loading Farmer Verification Queue..." />;
  if (error) {
    return (
      <div className="max-w-5xl mx-auto p-6">
        <ErrorMessage message={error} onRetry={loadFarmers} />
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-72px)] bg-warm-grid">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        <div className="relative overflow-hidden bg-gradient-to-br from-agri-950 via-agri-900 to-agri-800 text-ivory rounded-[28px] p-6 sm:p-8 shadow-editorial">
          <div className="bg-grid-pattern absolute inset-0 opacity-30 pointer-events-none" />
          <div className="absolute -right-16 -top-20 w-64 h-64 rounded-full bg-gold-400/15 blur-3xl pointer-events-none" />
          <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-gold-300">
                <ShieldCheck className="w-4 h-4" /> Admin Verification
              </span>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold mt-2 tracking-tight">
                Farmer Account Verification
              </h1>
              <p className="text-sm text-sage-200 mt-2 leading-relaxed">
                Review farmer details, confirm identity checks, and keep the marketplace trustworthy.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 self-start lg:self-auto bg-white/10 border border-white/15 rounded-full px-4 py-2 text-xs font-semibold text-sage-100">
              <span className="w-2 h-2 rounded-full bg-emerald-300" />
              Verification queue live
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            { label: 'All farmers', value: counts.total, icon: Users, tone: 'text-agri-800 bg-agri-50' },
            { label: 'Pending', value: counts.pending, icon: Clock3, tone: 'text-earth-700 bg-earth-50' },
            { label: 'Verified', value: counts.verified, icon: BadgeCheck, tone: 'text-agri-800 bg-agri-50' },
            { label: 'Rejected', value: counts.rejected, icon: CircleX, tone: 'text-terracotta-700 bg-terracotta-50' },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="bg-white border border-line rounded-2xl p-4 sm:p-5 shadow-card">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-sage-500">
                      {stat.label}
                    </p>
                    <p className="font-display text-2xl sm:text-3xl font-bold text-charcoal mt-1">
                      {stat.value}
                    </p>
                  </div>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${stat.tone}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-white border border-line rounded-2xl p-4 sm:p-5 shadow-card">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'ALL', label: 'All' },
                { key: 'PENDING', label: 'Pending' },
                { key: 'VERIFIED', label: 'Verified' },
                { key: 'REJECTED', label: 'Rejected' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                    filter === tab.key
                      ? 'bg-agri-900 text-ivory shadow-sm'
                      : 'bg-cream text-sage-700 border border-line hover:border-agri-300 hover:text-agri-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <label className="relative block w-full md:w-[320px]">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-sage-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, phone, or location"
                className="w-full rounded-full border border-line bg-cream py-2.5 pl-10 pr-4 text-xs text-charcoal placeholder:text-sage-400 focus:outline-none focus:border-agri-700 focus:ring-2 focus:ring-agri-700/10"
              />
            </label>
          </div>
        </div>

        <div className="space-y-3">
          {filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-line p-10 text-center">
              <Search className="w-8 h-8 text-sage-300 mx-auto mb-3" />
              <h3 className="font-display text-lg font-semibold text-charcoal">No farmers found</h3>
              <p className="text-sm text-sage-500 mt-1">Try another status or search term.</p>
            </div>
          ) : (
            filtered.map((f) => {
            const isVerified = f.verificationStatus === 'VERIFIED';
            const isRejected = f.verificationStatus === 'REJECTED';
            return (
              <div
                key={f.id}
                className="bg-white rounded-2xl border border-line p-5 sm:p-6 shadow-card hover:border-agri-200 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-5"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-agri-50 border border-agri-100 text-agri-800 font-display font-bold flex items-center justify-center shrink-0">
                    {f.fullName?.charAt(0)?.toUpperCase() || 'F'}
                  </div>
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display font-semibold text-lg text-charcoal">{f.fullName}</h3>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                          isVerified
                            ? 'bg-agri-100 text-agri-800 border border-agri-200'
                            : isRejected
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : 'bg-earth-100 text-earth-700 border border-earth-200'
                        }`}
                      >
                        {f.verificationStatus}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-sage-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-agri-700" /> {f.mobileNumber}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-terracotta-500" /> {f.village}, {f.district}, {f.state}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 sm:pl-4">
                  <button
                    type="button"
                    disabled={busyId === f.id || isVerified}
                    onClick={() => handleAction(f.id, 'VERIFY')}
                    className="bg-agri-900 hover:bg-agri-800 disabled:bg-sage-200 disabled:text-sage-500 text-ivory text-xs font-semibold px-4 py-2.5 rounded-full inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" /> Verify
                  </button>
                  <button
                    type="button"
                    disabled={busyId === f.id || isRejected}
                    onClick={() => handleAction(f.id, 'REJECT')}
                    className="bg-terracotta-50 hover:bg-terracotta-100 disabled:opacity-40 text-terracotta-700 border border-terracotta-200 text-xs font-semibold px-4 py-2.5 rounded-full inline-flex items-center gap-1.5 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              </div>
            );
          })
          )}
        </div>
      </div>
    </div>
  );
}
