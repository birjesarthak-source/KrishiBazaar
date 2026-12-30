import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Tesseract from 'tesseract.js';
import {
  ShieldCheck,
  Check,
  X,
  MapPin,
  Phone,
  FileCheck2,
  Eye,
  ZoomIn,
  ZoomOut,
  Download,
  ScanText,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { adminService } from '../shared/services/adminService';
import { resolveMediaUrl } from '../shared/services/api';
import LoadingSpinner from '../shared/components/LoadingSpinner';
import ErrorMessage from '../shared/components/ErrorMessage';

const REJECTION_REASONS = [
  'Document image is blurry',
  'Survey number is not readable',
  'Farmer name does not match',
  'RTC document is incomplete',
  'Required information is missing',
  'Document appears invalid and requires clarification',
];

const RTC_FIELD_KEYS = [
  'farmerName',
  'fatherName',
  'rtcNumber',
  'surveyNumber',
  'hissaNumber',
  'village',
  'hobli',
  'taluk',
  'district',
  'landExtent',
];

function safeParseJson(str) {
  try {
    return str ? JSON.parse(str) : {};
  } catch {
    return {};
  }
}

export default function AdminDashboardPage({ showToast }) {
  const { t } = useTranslation();
  const [section, setSection] = useState('RTC'); // 'RTC' | 'FARMERS'
  const [farmers, setFarmers] = useState([]);
  const [rtcData, setRtcData] = useState({ counts: { total: 0, pending: 0, approved: 0, rejected: 0 }, applications: [] });
  const [rtcFilter, setRtcFilter] = useState('ALL');
  const [selectedRtc, setSelectedRtc] = useState(null);
  const [rtcEditFields, setRtcEditFields] = useState({});
  const [rtcFieldConfidence, setRtcFieldConfidence] = useState({});
  const [extractingOcr, setExtractingOcr] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [rejectReason, setRejectReason] = useState(REJECTION_REASONS[0]);
  const [adminComment, setAdminComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [busyId, setBusyId] = useState(null);

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [fRes, rRes] = await Promise.all([
        adminService.getFarmers(),
        adminService.getRtcApplications(rtcFilter).catch(() => ({ data: { counts: { total: 0, pending: 0, approved: 0, rejected: 0 }, applications: [] } })),
      ]);
      setFarmers(fRes.data || []);
      setRtcData(rRes.data || { counts: { total: 0, pending: 0, approved: 0, rejected: 0 }, applications: [] });
    } catch (err) {
      setError(err.message || 'Could not load verification queue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rtcFilter]);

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

  const openRtcModal = (app) => {
    setSelectedRtc(app);
    setZoom(1);
    setAdminComment('');
    const ocr = safeParseJson(app.ocrExtractedJson);
    const confirmed = safeParseJson(app.farmerConfirmedJson);
    const initial = {};
    const conf = {};
    RTC_FIELD_KEYS.forEach((k) => {
      const val = confirmed[k] || ocr[k] || app[k] || '';
      initial[k] = val;
      conf[k] = val ? 'extracted' : 'missing';
    });
    setRtcEditFields(initial);
    setRtcFieldConfidence(conf);
  };

  const handleExtractOcr = async (app) => {
    setExtractingOcr(true);
    setOcrProgress(0);
    let rawText = '';
    try {
      const docUrl = resolveMediaUrl(app.documentUrl);
      const isPdf = (app.fileName || '').toLowerCase().endsWith('.pdf');
      if (!isPdf) {
        const res = await Tesseract.recognize(docUrl, 'eng+kan', {
          logger: (m) => {
            if (m.status === 'recognizing text' && typeof m.progress === 'number') {
              setOcrProgress(Math.round(m.progress * 100));
            }
          },
        });
        rawText = res?.data?.text || '';
      }
      const apiRes = await adminService.extractRtcOcr(app.id, rawText);
      const data = apiRes.data || {};
      const extracted = data.extractedFields || {};
      setRtcEditFields((prev) => {
        const next = { ...prev };
        RTC_FIELD_KEYS.forEach((k) => {
          next[k] = extracted[k] || '';
        });
        return next;
      });
      setRtcFieldConfidence(data.fieldConfidence || {});
      showToast(
        isPdf
          ? 'PDF preview loaded. Please verify and fill fields manually.'
          : 'OCR details extracted for Admin review!',
        'success'
      );
    } catch (err) {
      showToast(err.message || 'Could not extract OCR details.', 'error');
    } finally {
      setExtractingOcr(false);
    }
  };

  const handleApproveRtc = async (id) => {
    setBusyId(id);
    try {
      await adminService.approveRtc(id, adminComment || 'Verified and approved by Admin', rtcEditFields);
      showToast('RTC verified and approved! Farmer can now sell crops.', 'success');
      setSelectedRtc(null);
      setAdminComment('');
      await loadAll();
    } catch (err) {
      showToast(err.message || 'Could not approve RTC.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectRtc = async (id) => {
    if (!rejectReason.trim() && !adminComment.trim()) {
      showToast('Please select or enter a mandatory rejection reason.', 'error');
      return;
    }
    setBusyId(id);
    try {
      await adminService.rejectRtc(id, rejectReason, adminComment || rejectReason);
      showToast('RTC rejected with mandatory comments and farmer notified.', 'info');
      setSelectedRtc(null);
      setAdminComment('');
      await loadAll();
    } catch (err) {
      showToast(err.message || 'Could not reject RTC.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <LoadingSpinner label={t('adminDash.loading')} />;
  if (error) {
    return (
      <div className="max-w-5xl mx-auto p-6">
        <ErrorMessage message={error} onRetry={loadAll} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="bg-agri-900 text-ivory rounded-3xl p-6 sm:p-8 shadow-editorial flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-gold-300">
            <ShieldCheck className="w-4 h-4" /> {t('adminDash.badge')}
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold mt-1">
            {section === 'RTC' ? t('adminRtcQueue') : t('adminDash.farmerQueueTitle')}
          </h1>
          <p className="text-xs text-sage-200 mt-1">
            {t('adminDash.subtitle')}
          </p>
        </div>

        <div className="inline-flex bg-white/10 p-1 rounded-2xl gap-1 self-start">
          <button
            type="button"
            onClick={() => setSection('RTC')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              section === 'RTC' ? 'bg-gold-300 text-agri-950' : 'text-ivory hover:bg-white/10'
            }`}
          >
            <FileCheck2 className="w-3.5 h-3.5 inline mr-1.5" />
            {t('adminDash.rtcTab', { count: rtcData.counts?.total || 0 })}
          </button>
          <button
            type="button"
            onClick={() => setSection('FARMERS')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              section === 'FARMERS' ? 'bg-gold-300 text-agri-950' : 'text-ivory hover:bg-white/10'
            }`}
          >
            {t('adminDash.farmersTab', { count: counts.total })}
          </button>
        </div>
      </div>

      {section === 'RTC' ? (
        <div className="space-y-5">
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: t('adminDash.totalApps'), val: rtcData.counts?.total || 0, cls: 'text-charcoal' },
              { label: t('adminDash.pendingReview'), val: rtcData.counts?.pending || 0, cls: 'text-amber-700' },
              { label: t('approved'), val: rtcData.counts?.approved || 0, cls: 'text-emerald-700' },
              { label: t('rejected'), val: rtcData.counts?.rejected || 0, cls: 'text-rose-700' },
            ].map((k) => (
              <div key={k.label} className="bg-white rounded-2xl border border-line p-4 shadow-card">
                <p className="text-[10px] font-bold uppercase text-sage-500">{k.label}</p>
                <p className={`font-display text-2xl font-bold mt-1 ${k.cls}`}>{k.val}</p>
              </div>
            ))}
          </div>

          {/* Filter pills */}
          <div className="flex flex-wrap gap-2">
            {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setRtcFilter(s)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border ${
                  rtcFilter === s
                    ? 'bg-agri-900 text-ivory border-agri-900'
                    : 'bg-white text-sage-700 border-line hover:bg-sand'
                }`}
              >
                {t(`common.status.${s}`, s)}
              </button>
            ))}
          </div>

          {/* RTC Table */}
          <div className="bg-white rounded-3xl border border-line shadow-card overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-sand/80 text-[10px] uppercase text-agri-900">
                <tr>
                  <th className="px-4 py-3">{t('adminDash.farmerCol')}</th>
                  <th className="px-4 py-3">{t('adminDash.locationCol')}</th>
                  <th className="px-4 py-3">{t('adminDash.surveyHissaCol')}</th>
                  <th className="px-4 py-3">{t('adminDash.submittedCol')}</th>
                  <th className="px-4 py-3">{t('adminDash.statusCol')}</th>
                  <th className="px-4 py-3 text-right">{t('adminDash.actionCol')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {(rtcData.applications || []).length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-4 py-8 text-center text-sage-500">
                      {t('adminDash.noApps')}
                    </td>
                  </tr>
                ) : (
                  (rtcData.applications || []).map((app) => (
                    <tr key={app.id} className="hover:bg-cream/60">
                      <td className="px-4 py-3 font-bold text-charcoal">
                        {app.farmerName || `Farmer #${app.farmerId}`}
                        <div className="text-[10px] font-medium text-sage-500">ID #{app.farmerId} • v{app.versionNo}</div>
                      </td>
                      <td className="px-4 py-3 text-sage-700">
                        {[app.village, app.taluk, app.district].filter(Boolean).join(', ') || '—'}
                      </td>
                      <td className="px-4 py-3 font-semibold text-charcoal">
                        {app.surveyNumber || '—'}{app.hissaNumber ? ` / ${app.hissaNumber}` : ''}
                      </td>
                      <td className="px-4 py-3 text-sage-500">
                        {app.submittedAt ? new Date(app.submittedAt).toLocaleDateString() : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          app.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800'
                          : app.status === 'REJECTED' ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                        }`}>
                          {t(`common.status.${app.status}`, app.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openRtcModal(app)}
                          className="bg-agri-900 text-ivory px-3 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" /> {t('viewDetails')}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              { key: 'ALL', label: `${t('common.status.ALL')} (${counts.total})` },
              { key: 'PENDING', label: `${t('common.status.PENDING')} (${counts.pending})` },
              { key: 'VERIFIED', label: `${t('common.status.VERIFIED')} (${counts.verified})` },
              { key: 'REJECTED', label: `${t('common.status.REJECTED')} (${counts.rejected})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  filter === tab.key
                    ? 'bg-agri-900 text-ivory border-agri-900'
                    : 'bg-white text-sage-700 border-line hover:bg-sand'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filtered.length === 0 ? (
              <div className="bg-white rounded-2xl border border-line p-8 text-center text-sm text-sage-500">
                {t('adminDash.noFarmers')}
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
                          {t(`common.status.${f.verificationStatus}`, f.verificationStatus)}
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
                        <Check className="w-3.5 h-3.5" /> {t('adminDash.verify')}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === f.id || isRejected}
                        onClick={() => handleAction(f.id, 'REJECT')}
                        className="bg-terracotta-50 hover:bg-terracotta-100 disabled:opacity-40 text-terracotta-700 border border-terracotta-200 text-xs font-semibold px-4 py-2 rounded-full inline-flex items-center gap-1 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" /> {t('adminDash.reject')}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Split-Screen RTC Document Inspection Modal */}
      {selectedRtc && (() => {
        const ocr = safeParseJson(selectedRtc.ocrExtractedJson);
        const confirmed = safeParseJson(selectedRtc.farmerConfirmedJson);
        const docUrl = resolveMediaUrl(selectedRtc.documentUrl);
        const isPdf = (selectedRtc.fileName || '').toLowerCase().endsWith('.pdf');
        return (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-6xl w-full max-h-[92vh] overflow-y-auto shadow-2xl p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-charcoal">
                    {t('adminDash.inspectionTitle', { name: selectedRtc.farmerName, version: selectedRtc.versionNo })}
                  </h2>
                  <p className="text-xs text-sage-500">{t('adminDash.statusCol')}: {t(`common.status.${selectedRtc.status}`, selectedRtc.status)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRtc(null)}
                  className="p-2 rounded-full hover:bg-sand text-charcoal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* LEFT: Original Document Preview + Zoom + Download */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-sage-600">{t('adminDash.originalDoc')}</span>
                    <div className="flex items-center gap-2">
                      {!isPdf && (
                        <>
                          <button type="button" onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))} className="p-1.5 border border-line rounded-lg">
                            <ZoomOut className="w-4 h-4" />
                          </button>
                          <button type="button" onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))} className="p-1.5 border border-line rounded-lg">
                            <ZoomIn className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      <a
                        href={docUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-sand text-charcoal text-xs font-bold inline-flex items-center gap-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Open
                      </a>
                      <a
                        href={docUrl}
                        download={selectedRtc.fileName}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-sand text-charcoal text-xs font-bold inline-flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" /> {t('downloadDocument')}
                      </a>
                    </div>
                  </div>
                  <div className="border border-line rounded-2xl bg-slate-50 h-96 overflow-auto flex items-center justify-center p-2">
                    {isPdf ? (
                      <iframe src={docUrl} title="RTC PDF Preview" className="w-full h-full rounded-xl" />
                    ) : (
                      <img
                        src={docUrl}
                        alt="RTC document"
                        style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }}
                        className="max-h-full object-contain transition-transform"
                      />
                    )}
                  </div>
                </div>

                {/* RIGHT: Admin-Side OCR Extraction + Editable Verification Form */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h3 className="text-xs font-bold uppercase text-sage-600">
                      RTC Details (Editable by Admin)
                    </h3>
                    <button
                      type="button"
                      disabled={extractingOcr}
                      onClick={() => handleExtractOcr(selectedRtc)}
                      className="bg-agri-900 hover:bg-agri-800 disabled:bg-sage-300 text-ivory text-xs font-bold px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5"
                    >
                      {extractingOcr ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ScanText className="w-3.5 h-3.5" />}
                      {extractingOcr ? `Extracting${ocrProgress > 0 ? ` (${ocrProgress}%)` : '...'}` : 'Extract RTC Details'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
                    {RTC_FIELD_KEYS.map((f) => {
                      const val = rtcEditFields[f] ?? '';
                      const isMissing = !val.trim() || rtcFieldConfidence[f] === 'missing';
                      return (
                        <div key={f}>
                          <label className="flex items-center justify-between text-[10px] font-bold uppercase mb-1 text-sage-600">
                            <span>{t(f)}</span>
                            <span className={isMissing ? 'text-amber-700' : 'text-emerald-700'}>
                              {isMissing ? 'Missing' : 'Extracted'}
                            </span>
                          </label>
                          <input
                            type="text"
                            value={val}
                            onChange={(e) => {
                              const v = e.target.value;
                              setRtcEditFields((prev) => ({ ...prev, [f]: v }));
                              setRtcFieldConfidence((prev) => ({ ...prev, [f]: v.trim() ? 'extracted' : 'missing' }));
                            }}
                            placeholder="Enter manually if needed"
                            className={`w-full rounded-xl px-3 py-2 text-xs font-medium border focus:outline-none focus:border-agri-700 ${
                              isMissing ? 'bg-amber-50/70 border-amber-300' : 'bg-cream border-line'
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-line">
                    <label className="block text-xs font-bold text-charcoal">
                      {t('mandatoryRejectionReason')}
                    </label>
                    <select
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      className="w-full bg-cream border border-line rounded-xl px-3 py-2 text-xs font-medium"
                    >
                      {REJECTION_REASONS.map((r) => (
                        <option key={r} value={r}>{t(`adminDash.reasons.${r}`, r)}</option>
                      ))}
                    </select>
                    <textarea
                      rows={2}
                      placeholder={t('adminDash.commentsPlaceholder')}
                      value={adminComment}
                      onChange={(e) => setAdminComment(e.target.value)}
                      className="w-full bg-cream border border-line rounded-xl px-3 py-2 text-xs"
                    />
                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="button"
                        disabled={busyId === selectedRtc.id}
                        onClick={() => handleApproveRtc(selectedRtc.id)}
                        className="flex-1 bg-agri-900 hover:bg-agri-800 text-ivory font-bold py-2.5 rounded-xl text-xs inline-flex items-center justify-center gap-1.5"
                      >
                        <Check className="w-4 h-4" /> {t('approveRtc')}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === selectedRtc.id}
                        onClick={() => handleRejectRtc(selectedRtc.id)}
                        className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 rounded-xl text-xs inline-flex items-center justify-center gap-1.5"
                      >
                        <X className="w-4 h-4" /> {t('rejectRtc')}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
