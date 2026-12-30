import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FileCheck2,
  Upload,
  CheckCircle2,
  Clock,
  RefreshCw,
  Loader2,
  Eye,
  XCircle,
  Lock,
} from 'lucide-react';
import { rtcService } from '../shared/services/rtcService';
import { uploadRtcDocumentToStorage } from '../supabase/supabaseClient';
import { resolveMediaUrl } from '../shared/services/api';

export default function RtcVerificationPage({ showToast }) {
  const { t } = useTranslation();
  const [statusData, setStatusData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reuploading, setReuploading] = useState(false);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');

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

  const handleFilePick = (e) => {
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
    setUploadMessage('');
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      showToast('Please select an RTC document to upload.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      // Upload directly to permanent Supabase Storage ('rtc-documents' bucket).
      // OCR extraction and field verification are performed exclusively by Admin.
      const documentUrl = await uploadRtcDocumentToStorage(selectedFile);
      const payload = {
        documentUrl,
        fileName: selectedFile.name,
        mimeType: selectedFile.type || 'application/octet-stream',
        fileSizeBytes: selectedFile.size,
      };
      const isRetry = Boolean(statusData?.latestApplication);
      if (isRetry) {
        await rtcService.resubmitApplication(payload);
      } else {
        await rtcService.submitApplication(payload);
      }
      const successMsg = 'RTC document uploaded successfully. Awaiting admin verification.';
      setUploadMessage(successMsg);
      showToast(successMsg, 'success');
      setSelectedFile(null);
      setPreviewUrl('');
      setReuploading(false);
      await loadStatus();
    } catch (err) {
      showToast(err.message || 'Could not upload RTC document.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const latest = statusData?.latestApplication;
  const rtcStatus = statusData?.rtcStatus || 'NOT_SUBMITTED';
  const history = statusData?.history || [];
  const showUploadForm = rtcStatus === 'NOT_SUBMITTED' || (rtcStatus === 'REJECTED' && reuploading);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-br from-agri-950 via-agri-900 to-agri-700 text-ivory rounded-3xl p-6 sm:p-8 shadow-editorial flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gold-300">
            <FileCheck2 className="w-4 h-4" /> {t('rtcPage.badge')}
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold mt-1">
            {t('rtcTitle')}
          </h1>
          <p className="text-xs sm:text-sm text-sage-200 mt-1">
            Upload your clear RTC/Pahani document. Our admin team will extract details and verify it.
          </p>
        </div>
        <span
          className={`px-4 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider self-start sm:self-center ${
            rtcStatus === 'VERIFIED'
              ? 'bg-emerald-400 text-agri-950'
              : rtcStatus === 'REJECTED'
              ? 'bg-rose-500 text-white'
              : rtcStatus === 'PENDING'
              ? 'bg-gold-300 text-agri-950'
              : 'bg-white/20 text-ivory'
          }`}
        >
          {rtcStatus.replace('_', ' ')}
        </span>
      </div>

      {/* Upload confirmation banner */}
      {uploadMessage && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3 text-sm font-semibold text-emerald-900">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{uploadMessage}</span>
        </div>
      )}

      {/* Status-specific guidance */}
      {rtcStatus === 'NOT_SUBMITTED' && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-sm text-amber-900">
          <Lock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Upload your RTC document to unlock crop selling.</p>
            <p className="text-xs text-amber-800 mt-0.5">
              Accepted formats: JPG, JPEG, PNG, or PDF (maximum 5 MB).
            </p>
          </div>
        </div>
      )}

      {rtcStatus === 'VERIFIED' && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-bold text-base text-emerald-900">RTC Verified</h2>
            <p className="text-sm text-emerald-800 mt-0.5">
              Your RTC has been successfully verified. You can now sell your crops on KrishiBazaar.
            </p>
          </div>
        </div>
      )}

      {rtcStatus === 'PENDING' && latest && (
        <div className="bg-white rounded-3xl border border-amber-200 p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2.5">
              <Clock className="w-5 h-5 text-amber-600" />
              <div>
                <h2 className="font-display text-lg font-semibold text-charcoal">
                  Your RTC is awaiting admin verification.
                </h2>
                <p className="text-xs text-sage-500">
                  Submitted on {latest.submittedAt ? new Date(latest.submittedAt).toLocaleString() : '—'} · Version v{latest.versionNo}
                </p>
              </div>
            </div>
            <a
              href={resolveMediaUrl(latest.documentUrl)}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-bold text-agri-800 hover:underline inline-flex items-center gap-1"
            >
              <Eye className="w-4 h-4" /> View Submitted Document
            </a>
          </div>
        </div>
      )}

      {rtcStatus === 'REJECTED' && latest && !reuploading && (
        <div className="bg-rose-50 border border-rose-300 rounded-2xl p-5 space-y-3">
          <div className="flex items-start gap-3">
            <XCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="font-bold text-base text-rose-900">RTC Verification Rejected</h2>
              <p className="text-sm font-semibold text-rose-800">
                Reason: {latest.rejectionReason || latest.adminComments || 'Please upload a clearer RTC document.'}
              </p>
              {latest.adminComments && latest.adminComments !== latest.rejectionReason && (
                <p className="text-xs text-rose-700">{latest.adminComments}</p>
              )}
              <p className="text-xs text-rose-700 pt-1">
                Crop selling remains disabled until your corrected RTC is verified by an administrator.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setReuploading(true)}
            className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Re-upload RTC
          </button>
        </div>
      )}

      {/* Upload-only form (no OCR, no extracted fields) */}
      {showUploadForm && (
        <form onSubmit={handleUploadSubmit} className="bg-white rounded-3xl border border-line p-6 sm:p-8 shadow-card space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-charcoal">
                {rtcStatus === 'REJECTED' ? 'Upload Corrected RTC Document' : 'Upload RTC / Pahani Document'}
              </h2>
              <p className="text-xs text-sage-500 mt-0.5">
                JPG, JPEG, PNG, or PDF · Maximum size 5 MB
              </p>
            </div>
            <label className="cursor-pointer bg-agri-900 hover:bg-agri-800 text-ivory text-xs font-bold px-5 py-3 rounded-xl inline-flex items-center gap-2 self-start">
              <Upload className="w-4 h-4" />
              {selectedFile ? 'Change File' : 'Choose RTC File'}
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                onChange={handleFilePick}
                className="hidden"
              />
            </label>
          </div>

          {selectedFile && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-sage-700">
                Selected: <span className="text-charcoal">{selectedFile.name}</span> ({(selectedFile.size / 1024).toFixed(1)} KB)
              </p>
              {previewUrl && (
                <div className="rounded-2xl border border-line overflow-hidden bg-slate-50 max-h-80 flex justify-center">
                  <img src={previewUrl} alt="RTC preview" className="max-h-80 object-contain" />
                </div>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto bg-agri-900 hover:bg-agri-800 disabled:bg-sage-300 text-ivory font-bold px-7 py-3.5 rounded-xl text-sm inline-flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? 'Uploading...' : 'Upload RTC Document'}
              </button>
            </div>
          )}
        </form>
      )}

      {/* Submission history (status & dates only, no OCR data) */}
      {!loading && history.length > 0 && (
        <div className="bg-white rounded-3xl border border-line p-6 shadow-card space-y-3">
          <h3 className="font-display text-lg font-semibold text-charcoal">{t('submissionHistory')}</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-sand/70 text-[10px] uppercase text-agri-900">
                <tr>
                  <th className="px-3 py-2 rounded-l-lg">Version</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Notes</th>
                  <th className="px-3 py-2 rounded-r-lg">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="px-3 py-2.5 font-bold">v{h.versionNo}</td>
                    <td className="px-3 py-2.5 font-bold">{h.status}</td>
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
