import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Tesseract from 'tesseract.js';
import {
  FileCheck2,
  Upload,
  AlertTriangle,
  CheckCircle2,
  Clock,
  RefreshCw,
  Loader2,
  Eye,
  XCircle,
} from 'lucide-react';
import { rtcService } from '../shared/services/rtcService';
import { resolveMediaUrl } from '../shared/services/api';

const EMPTY_FIELDS = {
  farmerName: '',
  fatherName: '',
  rtcNumber: '',
  surveyNumber: '',
  hissaNumber: '',
  village: '',
  hobli: '',
  taluk: '',
  district: '',
  landExtent: '',
};

export default function RtcVerificationPage({ showToast }) {
  const { t } = useTranslation();
  const [statusData, setStatusData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reuploading, setReuploading] = useState(false);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [runningOcr, setRunningOcr] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [stagedDoc, setStagedDoc] = useState(null);
  const [fields, setFields] = useState(EMPTY_FIELDS);
  const [submitting, setSubmitting] = useState(false);

  const loadStatus = async () => {
    setLoading(true);
    try {
      const res = await rtcService.getMyStatus();
      setStatusData(res.data);
    } catch (err) {
      showToast(err.message || 'Could not load RTC verification status.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFilePick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.toLowerCase();
    if (!['.jpg', '.jpeg', '.png', '.pdf'].some((x) => ext.endsWith(x))) {
      showToast('Unsupported format. Please upload JPG, JPEG, PNG, or PDF.', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('File size exceeds 5 MB limit.', 'error');
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(ext.endsWith('.pdf') ? '' : URL.createObjectURL(file));
    setStagedDoc(null);
    setRunningOcr(true);
    setOcrProgress(0);

    let rawOcrText = '';
    try {
      if (!ext.endsWith('.pdf')) {
        const ocrRes = await Tesseract.recognize(file, 'eng+kan', {
          logger: (m) => {
            if (m.status === 'recognizing text' && typeof m.progress === 'number') {
              setOcrProgress(Math.round(m.progress * 100));
            }
          },
        });
        rawOcrText = ocrRes?.data?.text || '';
      }
    } catch {
      rawOcrText = '';
    }

    try {
      const res = await rtcService.extractOcr(file, rawOcrText);
      const data = res.data;
      setStagedDoc(data);
      setFields({ ...EMPTY_FIELDS, ...(data.extractedFields || {}) });
      showToast('Document uploaded and OCR fields extracted. Please review & confirm.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to upload RTC document.', 'error');
    } finally {
      setRunningOcr(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stagedDoc?.documentUrl) {
      showToast('Please upload an RTC document first.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        documentUrl: stagedDoc.documentUrl,
        fileName: stagedDoc.fileName,
        mimeType: stagedDoc.mimeType,
        fileSizeBytes: stagedDoc.fileSizeBytes,
        ocrRawText: stagedDoc.ocrRawText,
        ocrExtractedFields: stagedDoc.extractedFields || {},
        farmerConfirmedFields: fields,
      };
      const isRetry = Boolean(statusData?.latestApplication);
      if (isRetry) {
        await rtcService.resubmitApplication(payload);
      } else {
        await rtcService.submitApplication(payload);
      }
      showToast('RTC application submitted for Admin verification!', 'success');
      setSelectedFile(null);
      setPreviewUrl('');
      setStagedDoc(null);
      setReuploading(false);
      await loadStatus();
    } catch (err) {
      showToast(err.message || 'Could not submit RTC application.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const latest = statusData?.latestApplication;
  const history = statusData?.history || [];
  const showUploadForm = !latest || latest.status === 'REJECTED' && reuploading || reuploading;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-gradient-to-br from-agri-950 via-agri-900 to-agri-700 text-ivory rounded-3xl p-6 sm:p-8 shadow-editorial flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gold-300">
            <FileCheck2 className="w-4 h-4" /> {t('rtcPage.badge')}
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold mt-1">
            {t('rtcTitle')}
          </h1>
          <p className="text-xs sm:text-sm text-sage-200 mt-1">{t('rtcSubtitle')}</p>
        </div>
        {latest && (
          <span
            className={`px-4 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider self-start sm:self-center ${
              latest.status === 'APPROVED'
                ? 'bg-emerald-400 text-agri-950'
                : latest.status === 'REJECTED'
                ? 'bg-rose-500 text-white'
                : 'bg-gold-300 text-agri-950'
            }`}
          >
            {t(`common.status.${latest.status}`, latest.status)} (v{latest.versionNo})
          </span>
        )}
      </div>

      {/* Instructions in English & Kannada */}
      <div className="bg-agri-50 border border-agri-200 rounded-2xl p-4 text-xs sm:text-sm text-agri-950 space-y-1.5">
        <p className="font-bold">{t('rtcInstructions')}</p>
        <p className="text-sage-700 text-xs">
          {t('rtcPage.instructionsSub')}
        </p>
      </div>

      {/* Rejection Notice + Reupload Action */}
      {latest?.status === 'REJECTED' && !reuploading && (
        <div className="bg-rose-50 border border-rose-300 rounded-2xl p-5 space-y-3">
          <div className="flex items-start gap-3">
            <XCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="font-bold text-base text-rose-900">{t('rejectionNoticeTitle')}</h2>
              <p className="text-xs sm:text-sm font-semibold text-rose-800">
                {t('rtcPage.reasonLabel', { reason: latest.rejectionReason || latest.adminComments })}
              </p>
              {latest.adminComments && latest.adminComments !== latest.rejectionReason && (
                <p className="text-xs text-rose-700">{latest.adminComments}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setReuploading(true)}
            className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            {t('reuploadRtc')}
          </button>
        </div>
      )}

      {/* Current Pending/Approved Summary */}
      {latest && latest.status !== 'REJECTED' && !reuploading && (
        <div className="bg-white rounded-3xl border border-line p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              {latest.status === 'APPROVED' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              ) : (
                <Clock className="w-5 h-5 text-amber-600" />
              )}
              <h2 className="font-display text-xl font-semibold text-charcoal">
                {t('rtcPage.appVersion', { version: latest.versionNo, status: t(`common.status.${latest.status}`, latest.status) })}
              </h2>
            </div>
            <a
              href={resolveMediaUrl(latest.documentUrl)}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-bold text-agri-800 hover:underline inline-flex items-center gap-1"
            >
              <Eye className="w-4 h-4" /> {t('rtcPage.viewUploadedDoc')}
            </a>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
            {[
              ['farmerName', latest.farmerName],
              ['surveyNumber', latest.surveyNumber],
              ['hissaNumber', latest.hissaNumber],
              ['rtcNumber', latest.rtcNumber],
              ['village', latest.village],
              ['hobli', latest.hobli],
              ['taluk', latest.taluk],
              ['district', latest.district],
              ['landExtent', latest.landExtent],
            ].map(([k, val]) => (
              <div key={k} className="bg-cream rounded-xl border border-line p-3">
                <div className="text-[10px] font-bold text-sage-500 uppercase">{t(k)}</div>
                <div className="font-bold text-charcoal mt-0.5">{val || '—'}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upload + OCR Review Form */}
      {showUploadForm && (
        <div className="bg-white rounded-3xl border border-line p-6 sm:p-8 shadow-card space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-charcoal">{t('uploadRtc')}</h2>
              <p className="text-xs text-sage-500">{t('rtcPage.formatsLimit')}</p>
            </div>
            <label className="cursor-pointer bg-agri-900 hover:bg-agri-800 text-ivory text-xs font-bold px-5 py-3 rounded-xl inline-flex items-center gap-2 self-start">
              <Upload className="w-4 h-4" />
              {selectedFile ? t('rtcPage.replaceDoc') : t('uploadRtc')}
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                onChange={handleFilePick}
                className="hidden"
              />
            </label>
          </div>

          {runningOcr && (
            <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs font-bold text-amber-900">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{t('runningOcr')} {ocrProgress > 0 ? `(${ocrProgress}%)` : ''}</span>
            </div>
          )}

          {previewUrl && (
            <div className="rounded-2xl border border-line overflow-hidden bg-slate-50 max-h-72 flex justify-center">
              <img src={previewUrl} alt="RTC preview" className="max-h-72 object-contain" />
            </div>
          )}

          {stagedDoc && (
            <form onSubmit={handleSubmit} className="space-y-5 pt-2 border-t border-line">
              <div className="space-y-1">
                <h3 className="font-display text-lg font-semibold text-charcoal">{t('ocrReviewTitle')}</h3>
                <p className="text-xs text-amber-700 font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  {t('ocrUnverifiedNote')}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Object.keys(EMPTY_FIELDS).map((key) => (
                  <div key={key}>
                    <label className="block text-[10px] font-bold text-sage-600 uppercase mb-1">
                      {t(key)}
                    </label>
                    <input
                      type="text"
                      value={fields[key]}
                      onChange={(e) => setFields((prev) => ({ ...prev, [key]: e.target.value }))}
                      placeholder={t('rtcPage.manualPlaceholder')}
                      className="w-full bg-cream border border-line rounded-xl px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:border-agri-700"
                    />
                  </div>
                ))}
              </div>

              {stagedDoc.ocrRawText && (
                <details className="bg-slate-50 border border-line rounded-xl p-3 text-xs">
                  <summary className="font-bold text-sage-700 cursor-pointer">
                    {t('rtcPage.rawOcrSummary')}
                  </summary>
                  <pre className="whitespace-pre-wrap text-[11px] text-slate-600 mt-2 max-h-40 overflow-y-auto">
                    {stagedDoc.ocrRawText}
                  </pre>
                </details>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto bg-agri-900 hover:bg-agri-800 disabled:bg-sage-300 text-ivory font-bold px-7 py-3.5 rounded-xl text-sm inline-flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {t('submitForVerification')}
              </button>
            </form>
          )}
        </div>
      )}

      {/* Audit History */}
      {!loading && history.length > 0 && (
        <div className="bg-white rounded-3xl border border-line p-6 shadow-card space-y-3">
          <h3 className="font-display text-lg font-semibold text-charcoal">{t('submissionHistory')}</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-sand/70 text-[10px] uppercase text-agri-900">
                <tr>
                  <th className="px-3 py-2 rounded-l-lg">{t('rtcPage.versionCol')}</th>
                  <th className="px-3 py-2">{t('adminDash.statusCol')}</th>
                  <th className="px-3 py-2">{t('rtcPage.actorCol')}</th>
                  <th className="px-3 py-2">{t('adminComments')}</th>
                  <th className="px-3 py-2 rounded-r-lg">{t('rtcPage.dateCol')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="px-3 py-2.5 font-bold">v{h.versionNo}</td>
                    <td className="px-3 py-2.5 font-bold">{t(`common.status.${h.status}`, h.status)}</td>
                    <td className="px-3 py-2.5 text-sage-600">{h.actorRole}</td>
                    <td className="px-3 py-2.5 text-sage-700">{h.comments || '—'}</td>
                    <td className="px-3 py-2.5 text-sage-500">
                      {h.createdAt ? new Date(h.createdAt).toLocaleString() : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
