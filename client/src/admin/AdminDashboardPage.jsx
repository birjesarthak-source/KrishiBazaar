import React, { useEffect, useMemo, useState } from 'react';
import { ShieldCheck, Check, X, MapPin, Phone } from 'lucide-react';
import { adminService } from '../shared/services/adminService';
import LoadingSpinner from '../shared/components/LoadingSpinner';
import ErrorMessage from '../shared/components/ErrorMessage';

export default function AdminDashboardPage({ showToast }) {
  const [farmers, setFarmers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [busyId, setBusyId] = useState(null);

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
    if (filter === 'ALL') return farmers;
    if (filter === 'VERIFIED') return farmers.filter((f) => f.verificationStatus === 'VERIFIED');
    if (filter === 'REJECTED') return farmers.filter((f) => f.verificationStatus === 'REJECTED');
    return farmers.filter((f) => f.verificationStatus !== 'VERIFIED' && f.verificationStatus !== 'REJECTED');
  }, [farmers, filter]);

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
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="bg-agri-900 text-ivory rounded-3xl p-6 sm:p-8 shadow-editorial flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-gold-300">
            <ShieldCheck className="w-4 h-4" /> Admin Verification
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold mt-1">
            Farmer Account Verification
          </h1>
          <p className="text-xs text-sage-200 mt-1">
            Review registered farmers and mark accounts as Verified or Rejected.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { key: 'ALL', label: `All (${counts.total})` },
            { key: 'PENDING', label: `Pending (${counts.pending})` },
            { key: 'VERIFIED', label: `Verified (${counts.verified})` },
            { key: 'REJECTED', label: `Rejected (${counts.rejected})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                filter === tab.key
                  ? 'bg-gold-300 text-agri-950'
                  : 'bg-white/10 text-ivory hover:bg-white/20'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-line p-8 text-center text-sm text-sage-500">
            No farmers in this category.
          </div>
        ) : (
          filtered.map((f) => {
            const isVerified = f.verificationStatus === 'VERIFIED';
            const isRejected = f.verificationStatus === 'REJECTED';
            return (
              <div
                key={f.id}
                className="bg-white rounded-2xl border border-line p-5 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-base text-charcoal">{f.fullName}</h3>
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
                  <div className="flex flex-wrap items-center gap-4 text-xs text-sage-600">
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-agri-700" /> {f.mobileNumber}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-terracotta-500" /> {f.village}, {f.district}, {f.state}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === f.id || isVerified}
                    onClick={() => handleAction(f.id, 'VERIFY')}
                    className="bg-agri-900 hover:bg-agri-800 disabled:bg-sage-200 disabled:text-sage-500 text-ivory text-xs font-semibold px-4 py-2 rounded-full inline-flex items-center gap-1 transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" /> Verify
                  </button>
                  <button
                    type="button"
                    disabled={busyId === f.id || isRejected}
                    onClick={() => handleAction(f.id, 'REJECT')}
                    className="bg-terracotta-50 hover:bg-terracotta-100 disabled:opacity-40 text-terracotta-700 border border-terracotta-200 text-xs font-semibold px-4 py-2 rounded-full inline-flex items-center gap-1 transition-colors"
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
  );
}
