import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Sprout, MapPin, Upload, ArrowLeft, AlertTriangle, ShieldAlert, Trash2, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { farmerService } from '../shared/services/farmerService';
import { cropService } from '../shared/services/cropService';
import { analyticsService } from '../shared/services/analyticsService';
import { rtcService } from '../shared/services/rtcService';
import { resolveMediaUrl } from '../shared/services/api';
import { useGeolocation } from '../shared/hooks/useGeolocation';
import { useAuth } from '../shared/hooks/useAuth';
import { localizeCropName, localizeUnit } from '../i18n/localizeData';
import { isSupabaseConfigured, uploadCropMediaToStorage } from '../supabase/supabaseClient';

const MAX_UPLOAD_TOTAL_BYTES = 4 * 1024 * 1024; // Stay under Vercel 4.5 MB request body limit

async function compressCropImage(file) {
  if (!file || !file.type?.startsWith('image/') || file.size <= 350 * 1024) {
    return file;
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };
    const img = new Image();
    const url = URL.createObjectURL(file);
    const timer = setTimeout(() => {
      URL.revokeObjectURL(url);
      finish(file);
    }, 3000);
    img.onload = () => {
      clearTimeout(timer);
      try {
        const maxDim = 1280;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(url);
            if (!blob || blob.size >= file.size) {
              finish(file);
            } else {
              const baseName = (file.name || 'crop').replace(/\.[^.]+$/, '');
              finish(new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' }));
            }
          },
          'image/jpeg',
          0.82
        );
      } catch {
        URL.revokeObjectURL(url);
        finish(file);
      }
    };
    img.onerror = () => {
      clearTimeout(timer);
      URL.revokeObjectURL(url);
      finish(file);
    };
    img.src = url;
  });
}

export default function AddCropPage({ showToast }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'kn' ? 'kn' : 'en';
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { locating, detectLocation } = useGeolocation();

  const [categories, setCategories] = useState(['Vegetables', 'Fruits', 'Grains', 'Pulses', 'Spices', 'Oilseeds']);
  const [form, setForm] = useState({
    cropName: '',
    categoryName: 'General',
    variety: '',
    quantityAvailable: '',
    unit: 'kg',
    pricePerUnit: '',
    harvestDate: new Date().toISOString().split('T')[0],
    expectedAvailabilityDate: new Date().toISOString().split('T')[0],
    cultivationType: 'CONVENTIONAL',
    description: '',
    pickupAddress: '',
    contactPhone: '',
    latitude: '',
    longitude: '',
    imageUrlText: '',
    videoUrl: '',
  });
  const [existingImages, setExistingImages] = useState([]);
  const [existingVideoUrl, setExistingVideoUrl] = useState('');
  const [imageFiles, setImageFiles] = useState([]);
  const [videoFile, setVideoFile] = useState(null);
  const [rtcStatus, setRtcStatus] = useState('LOADING'); // 'LOADING' | 'VERIFIED' | 'PENDING' | 'REJECTED' | 'NOT_SUBMITTED'
  const [rtcLatest, setRtcLatest] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [priceSummaries, setPriceSummaries] = useState([]);
  const [statePriceSummaries, setStatePriceSummaries] = useState([]);
  const [showBelowMinModal, setShowBelowMinModal] = useState(false);

  useEffect(() => {
    rtcService.getMyStatus()
      .then((res) => {
        setRtcStatus(res.data?.rtcStatus || 'NOT_SUBMITTED');
        setRtcLatest(res.data?.latestApplication || null);
      })
      .catch(() => setRtcStatus('NOT_SUBMITTED'));

    cropService.getCategories().then((res) => {
      if (res.data?.length) setCategories(res.data.map((c) => c.name));
    }).catch(() => {});

    analyticsService.getPrices(user?.district).then((res) => {
      setPriceSummaries(res.data?.cropSummaries || []);
    }).catch(() => {});

    analyticsService.getPrices('').then((res) => {
      setStatePriceSummaries(res.data?.cropSummaries || []);
    }).catch(() => {});

    if (isEdit) {
      cropService.getCropById(id).then((res) => {
        const c = res.data;
        const imgs = (c.media || []).filter((m) => m.mediaType === 'IMAGE').map((m) => m.mediaUrl).filter(Boolean);
        const firstVid = (c.media || []).find((m) => m.mediaType === 'VIDEO')?.mediaUrl || '';
        setExistingImages(imgs);
        setExistingVideoUrl(firstVid);
        setForm({
          cropName: c.cropName || '',
          categoryName: c.categoryName || 'Vegetables',
          variety: c.variety || '',
          quantityAvailable: String(c.quantityAvailable ?? ''),
          unit: c.unit || 'kg',
          pricePerUnit: String(c.pricePerUnit ?? ''),
          harvestDate: c.harvestDate || '',
          expectedAvailabilityDate: c.expectedAvailabilityDate || '',
          cultivationType: c.cultivationType || 'CONVENTIONAL',
          description: c.description || '',
          pickupAddress: c.pickupLocationDisplay || '',
          contactPhone: c.contactPhone || '',
          latitude: c.latitude != null ? String(c.latitude) : '',
          longitude: c.longitude != null ? String(c.longitude) : '',
          imageUrlText: '',
          videoUrl: '',
        });
      }).catch(() => showToast('Could not load crop for editing.', 'error'));
    }
  }, [id, isEdit, showToast]);

  const handleGps = async () => {
    try {
      const c = await detectLocation();
      setForm((prev) => ({
        ...prev,
        latitude: String(c.latitude),
        longitude: String(c.longitude),
      }));
      showToast('GPS coordinates captured!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const priceBounds = useMemo(() => {
    const rawCrop = (form.cropName || '').trim().toLowerCase();
    if (!rawCrop || (!priceSummaries.length && !statePriceSummaries.length)) return null;

    // Normalize repeated letters (e.g. "riice" -> "rice", "raddish" -> "radish")
    const collapse = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/(.)\1+/g, '$1');
    const levenshtein = (a, b) => {
      if (Math.abs(a.length - b.length) > 2) return 99;
      const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
      for (let j = 1; j <= b.length; j++) dp[0][j] = j;
      for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
          dp[i][j] = a[i - 1] === b[j - 1]
            ? dp[i - 1][j - 1]
            : 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]);
        }
      }
      return dp[a.length][b.length];
    };

    const findIn = (list) => {
      if (!list.length) return null;
      const collapsedCrop = collapse(rawCrop);
      return (
        list.find((s) => (s.cropName || '').toLowerCase() === rawCrop) ||
        list.find((s) => {
          const sc = (s.cropName || '').toLowerCase();
          return sc.includes(rawCrop) || rawCrop.includes(sc);
        }) ||
        list.find((s) => {
          const sc = collapse(s.cropName || '');
          return sc && (sc === collapsedCrop || (collapsedCrop.length >= 3 && (sc.includes(collapsedCrop) || collapsedCrop.includes(sc))));
        }) ||
        (rawCrop.length >= 4
          ? list.find((s) => {
              const base = (s.cropName || '').toLowerCase().split('(')[0].trim();
              return base.length >= 3 && levenshtein(rawCrop, base) <= 1;
            })
          : null)
      );
    };

    const districtMatch = findIn(priceSummaries);
    const match = districtMatch || findIn(statePriceSummaries);
    if (!match) return null;
    const isDistrictHit = Boolean(districtMatch);

    const unit = (form.unit || 'kg').toLowerCase();
    const factor = unit === 'kg' ? 0.01 : unit === 'tonne' ? 10 : 1;
    const min = Math.round(Number(match.minPrice || 0) * factor * 100) / 100;
    const modal = Math.round(Number(match.medianPrice || match.avgPrice || 0) * factor * 100) / 100;
    const max = Math.round(Number(match.maxPrice || 0) * factor * 100) / 100;
    if (min <= 0 && max <= 0 && modal <= 0) return null;

    return {
      cropName: match.cropName,
      min,
      modal,
      max,
      market: match.latestMarket || 'Karnataka APMC',
      district: match.district || user?.district || 'Karnataka',
      priceScope: isDistrictHit ? (match.priceScope || 'DISTRICT') : 'STATE_FALLBACK',
      latestDate: match.latestDate || '',
      unit,
    };
  }, [form.cropName, form.unit, priceSummaries, statePriceSummaries, user?.district]);

  const numericPrice = Number(form.pricePerUnit);
  const isBelowMin =
    Boolean(priceBounds && form.pricePerUnit !== '' && !Number.isNaN(numericPrice) && numericPrice > 0 && priceBounds.min > 0 && numericPrice < priceBounds.min);
  const isAboveMax =
    Boolean(priceBounds && form.pricePerUnit !== '' && !Number.isNaN(numericPrice) && priceBounds.max > 0 && numericPrice > priceBounds.max);

  const performSubmit = async () => {
    setSubmitError('');
    setSubmitting(true);
    try {
      if (isEdit) {
        const uploadedImageUrls = [];
        if (isSupabaseConfigured && imageFiles.length > 0) {
          const preparedImages = await Promise.all(imageFiles.map((file) => compressCropImage(file)));
          for (const file of preparedImages) {
            uploadedImageUrls.push(await uploadCropMediaToStorage(file, 'crops'));
          }
        }
        let finalVideoUrl = existingVideoUrl || '';
        if (isSupabaseConfigured && videoFile) {
          finalVideoUrl = await uploadCropMediaToStorage(videoFile, 'crops');
        }
        const finalImageUrls = [...existingImages, ...uploadedImageUrls];

        await farmerService.updateCrop(id, {
          cropName: form.cropName.trim(),
          categoryName: form.categoryName,
          variety: form.variety,
          quantityAvailable: Number(form.quantityAvailable),
          unit: form.unit,
          pricePerUnit: Number(form.pricePerUnit),
          harvestDate: form.harvestDate || new Date().toISOString().split('T')[0],
          expectedAvailabilityDate: form.expectedAvailabilityDate || null,
          cultivationType: form.cultivationType,
          description: form.description,
          pickupAddress: form.pickupAddress,
          contactPhone: form.contactPhone,
          latitude: form.latitude ? Number(form.latitude) : null,
          longitude: form.longitude ? Number(form.longitude) : null,
          imageUrls: finalImageUrls,
          videoUrl: finalVideoUrl,
        });
        showToast('Crop listing updated!', 'success');
      } else {
        const preparedImages = await Promise.all(imageFiles.map((file) => compressCropImage(file)));
        const uploadedImageUrls = [];
        let uploadedVideoUrl = form.videoUrl || null;

        if (isSupabaseConfigured) {
          for (const file of preparedImages) {
            uploadedImageUrls.push(await uploadCropMediaToStorage(file, 'crops'));
          }
          if (videoFile) {
            uploadedVideoUrl = await uploadCropMediaToStorage(videoFile, 'crops');
          }
          await farmerService.createCropJson({
            cropName: form.cropName.trim(),
            categoryName: form.categoryName,
            variety: form.variety,
            quantityAvailable: Number(form.quantityAvailable),
            unit: form.unit,
            pricePerUnit: Number(form.pricePerUnit),
            harvestDate: form.harvestDate || new Date().toISOString().split('T')[0],
            cultivationType: form.cultivationType,
            description: form.description,
            pickupAddress: form.pickupAddress,
            contactPhone: form.contactPhone,
            latitude: form.latitude ? Number(form.latitude) : null,
            longitude: form.longitude ? Number(form.longitude) : null,
            imageUrls: uploadedImageUrls,
            videoUrl: uploadedVideoUrl || null,
          });
        } else {
          const totalBytes =
            preparedImages.reduce((sum, f) => sum + (f?.size || 0), 0) + (videoFile?.size || 0);
          if (totalBytes > MAX_UPLOAD_TOTAL_BYTES) {
            const msg = 'Total photo/video size must be under 4 MB. Please select smaller files.';
            setSubmitError(msg);
            showToast(msg, 'error');
            setSubmitting(false);
            return;
          }

          const fd = new FormData();
          fd.append('cropName', form.cropName.trim());
          fd.append('categoryName', form.categoryName);
          if (form.variety) fd.append('variety', form.variety);
          fd.append('quantityAvailable', form.quantityAvailable);
          fd.append('unit', form.unit);
          fd.append('pricePerUnit', form.pricePerUnit);
          fd.append('harvestDate', form.harvestDate || new Date().toISOString().split('T')[0]);
          fd.append('cultivationType', form.cultivationType);
          fd.append('description', form.description);
          if (form.pickupAddress) fd.append('pickupAddress', form.pickupAddress);
          if (form.contactPhone) fd.append('contactPhone', form.contactPhone);
          if (form.latitude) fd.append('latitude', form.latitude);
          if (form.longitude) fd.append('longitude', form.longitude);
          preparedImages.forEach((file) => fd.append('images', file));
          if (videoFile) fd.append('video', videoFile);

          await farmerService.createCropMultipart(fd);
        }
        showToast('Crop listing published to marketplace!', 'success');
      }
      navigate('/farmer/manage-crops');
    } catch (err) {
      const msg = err.message || 'Could not save crop listing.';
      setSubmitError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!form.cropName || !form.cropName.trim()) {
      const msg = 'Please enter the crop name.';
      setSubmitError(msg);
      showToast(msg, 'error');
      return;
    }
    const qty = Number(form.quantityAvailable);
    if (!form.quantityAvailable || Number.isNaN(qty) || qty <= 0) {
      const msg = 'Please enter a valid quantity greater than 0.';
      setSubmitError(msg);
      showToast(msg, 'error');
      return;
    }
    const price = Number(form.pricePerUnit);
    if (!form.pricePerUnit || Number.isNaN(price) || price <= 0) {
      const msg = 'Please enter a valid selling price greater than 0.';
      setSubmitError(msg);
      showToast(msg, 'error');
      return;
    }
    if ((form.description || '').trim().length > 180) {
      const msg = 'Description cannot exceed 180 characters.';
      setSubmitError(msg);
      showToast(msg, 'error');
      return;
    }
    if (!form.pickupAddress || !form.pickupAddress.trim()) {
      const msg = 'Pickup address is required.';
      setSubmitError(msg);
      showToast(msg, 'error');
      return;
    }
    const cleanPhone = (form.contactPhone || '').trim();
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      const msg = 'Mobile number is required and must be a valid 10-digit Indian number (11-digit or invalid numbers are not allowed).';
      setSubmitError(msg);
      showToast(msg, 'error');
      return;
    }
    if (isBelowMin) {
      setShowBelowMinModal(true);
      return;
    }
    await performSubmit();
  };

  const rtcLocked = rtcStatus !== 'LOADING' && rtcStatus !== 'VERIFIED';

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      {rtcLocked && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-sm text-amber-950 space-y-0.5">
              <p className="font-bold">Crop selling is locked until your RTC is verified.</p>
              <p className="text-xs text-amber-900">
                {rtcStatus === 'PENDING'
                  ? 'Your RTC is awaiting admin verification.'
                  : rtcStatus === 'REJECTED'
                  ? `Your RTC was rejected: ${rtcLatest?.rejectionReason || rtcLatest?.adminComments || 'Please re-upload a corrected document.'}`
                  : 'Upload your RTC document to unlock crop selling.'}
              </p>
            </div>
          </div>
          <Link
            to="/farmer/rtc-verification"
            className="bg-agri-900 hover:bg-agri-800 text-ivory text-xs font-bold px-4 py-2.5 rounded-xl shrink-0 self-start sm:self-center"
          >
            {rtcStatus === 'REJECTED' ? 'Re-upload RTC' : rtcStatus === 'PENDING' ? 'View RTC' : 'Upload RTC'}
          </Link>
        </div>
      )}
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="text-xs font-semibold text-sage-600 hover:text-agri-900 inline-flex items-center gap-1.5 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> {t('common.back')}
      </button>

      <div className="bg-white rounded-3xl border border-line overflow-hidden shadow-editorial">
        <div className="relative bg-gradient-to-br from-agri-950 via-agri-900 to-agri-700 text-ivory px-7 py-6 flex items-center gap-3.5">
          <div className="bg-grid-pattern absolute inset-0 opacity-30 pointer-events-none" />
          <div className="relative w-11 h-11 rounded-2xl bg-white/15 border border-white/20 text-gold-300 flex items-center justify-center shrink-0">
            <Sprout className="w-6 h-6" />
          </div>
          <div className="relative">
            <h1 className="font-display text-2xl font-semibold text-ivory">
              {isEdit ? t('addCropPage.editTitle') : t('addCropPage.createTitle')}
            </h1>
            <p className="text-xs text-sage-200">{t('addCropPage.subtitle')}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-7 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">{t('addCropPage.cropNameReq')}</label>
              <input
                type="text"
                required
                placeholder="Tomato"
                value={form.cropName}
                onChange={(e) => setForm({ ...form, cropName: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">{t('addCropPage.variety')}</label>
              <input
                type="text"
                placeholder="Nattu Desi"
                value={form.variety}
                onChange={(e) => setForm({ ...form, variety: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">{t('addCropPage.quantityReq')}</label>
              <input
                type="number"
                required
                min="0.1"
                step="any"
                value={form.quantityAvailable}
                onChange={(e) => setForm({ ...form, quantityAvailable: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">{t('addCropPage.unitReq')}</label>
              <select
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold"
              >
                <option value="kg">kg</option>
                <option value="quintal">quintal</option>
                <option value="tonne">tonne</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">{t('addCropPage.pricePerUnitReq')}</label>
              <input
                type="number"
                required
                min="1"
                step="any"
                value={form.pricePerUnit}
                onChange={(e) => setForm({ ...form, pricePerUnit: e.target.value })}
                className={`w-full bg-slate-50 border rounded-xl px-3 py-2.5 text-sm ${
                  isAboveMax ? 'border-red-400 bg-red-50' : isBelowMin ? 'border-amber-400 bg-amber-50' : 'border-slate-200'
                }`}
              />
            </div>
          </div>

          {priceBounds && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-agri-900 bg-agri-50 border border-agri-200 rounded-xl px-3.5 py-3 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {t('addCropPage.mandiBenchmark')} <span className="font-bold">{localizeCropName(priceBounds.cropName, lang)}</span>: {t('addCropPage.min')}{' '}
                    <span className="font-bold">₹{priceBounds.min}</span> · {t('addCropPage.modal')}{' '}
                    <span className="font-bold text-agri-800">₹{priceBounds.modal}</span> · {t('addCropPage.max')}{' '}
                    <span className="font-bold">₹{priceBounds.max}</span> /{localizeUnit(priceBounds.unit, lang)}
                  </span>
                </div>
                <p className="text-[11px] text-sage-600">
                  {priceBounds.market} ({priceBounds.priceScope === 'DISTRICT' ? t('addCropPage.districtMatch') : t('addCropPage.nearestKarnatakaRef')})
                  {priceBounds.latestDate ? ` • ${priceBounds.latestDate}` : ''}
                </p>
              </div>
              {isBelowMin && (
                <div className="flex items-start gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    {t('addCropPage.belowMinWarning', { price: numericPrice, min: priceBounds.min, unit: priceBounds.unit })}
                  </span>
                </div>
              )}
              {isAboveMax && (
                <div className="flex items-start gap-2 text-xs text-sky-900 bg-sky-50 border border-sky-200 rounded-xl px-3.5 py-2.5">
                  <ShieldAlert className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                  <span>
                    {t('addCropPage.aboveMaxNotice', { price: numericPrice, max: priceBounds.max, unit: priceBounds.unit })}
                  </span>
                </div>
              )}
            </div>
          )}

          {showBelowMinModal && (
            <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-black text-slate-900">{t('addCropPage.belowMinModalTitle')}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {t('addCropPage.belowMinModalDesc')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowBelowMinModal(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    {t('addCropPage.editPrice')}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setShowBelowMinModal(false);
                      await performSubmit();
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
                  >
                    {t('addCropPage.continueAnyway')}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Date inputs removed per product simplification; backend defaults harvestDate to today */}

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-slate-700 uppercase">{t('addCropPage.description')}</label>
              <span className={`text-[11px] font-bold ${(form.description || '').length > 180 ? 'text-red-600' : 'text-sage-500'}`}>
                {(form.description || '').length} / 180
              </span>
            </div>
            <textarea
              rows="3"
              maxLength={180}
              placeholder={t('addCropPage.descriptionPlaceholder')}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">{t('addCropPage.pickupAddress')} *</label>
              <input
                type="text"
                required
                placeholder="Enter full pickup address"
                value={form.pickupAddress}
                onChange={(e) => setForm({ ...form, pickupAddress: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">{t('addCropPage.contactPhone')} *</label>
              <input
                type="tel"
                required
                inputMode="numeric"
                placeholder="10-digit mobile number"
                value={form.contactPhone}
                onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                className={`w-full bg-slate-50 border rounded-xl px-3.5 py-2.5 text-sm ${
                  form.contactPhone && !/^[6-9]\d{9}$/.test(form.contactPhone.trim())
                    ? 'border-red-400 bg-red-50'
                    : 'border-slate-200'
                }`}
              />
              {form.contactPhone && !/^[6-9]\d{9}$/.test(form.contactPhone.trim()) && (
                <p className="text-[11px] font-semibold text-red-600 mt-1">
                  Enter a valid 10-digit Indian mobile number (starting with 6–9).
                </p>
              )}
            </div>
          </div>

          {/* Media Section — Upload, Preview & Delete (no URL link boxes) */}
          <div className="bg-cream border border-line rounded-2xl p-4 space-y-3">
            <div className="text-xs font-bold text-agri-900">{t('addCropPage.mediaHeading')}</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="cursor-pointer bg-white border border-dashed border-agri-300 hover:border-agri-600 rounded-xl p-3 text-xs font-semibold text-sage-700 flex items-center gap-2 transition-colors">
                <Upload className="w-4 h-4 text-agri-700" />
                <span>{t('addCropPage.uploadPhotos')}</span>
                <input
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.webp"
                  onChange={(e) => {
                    const picked = Array.from(e.target.files || []);
                    if (picked.length) {
                      setImageFiles((prev) => [...prev, ...picked]);
                    }
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>
              <label className="cursor-pointer bg-white border border-dashed border-agri-300 hover:border-agri-600 rounded-xl p-3 text-xs font-semibold text-sage-700 flex items-center gap-2 transition-colors">
                <Upload className="w-4 h-4 text-agri-700" />
                <span>{videoFile ? videoFile.name : t('addCropPage.uploadVideo')}</span>
                <input
                  type="file"
                  accept=".mp4,.webm,.mov"
                  onChange={(e) => {
                    const vid = e.target.files?.[0] || null;
                    if (vid) {
                      setVideoFile(vid);
                      setExistingVideoUrl('');
                    }
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>
            </div>

            {(existingImages.length > 0 || imageFiles.length > 0) && (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3 pt-1">
                {existingImages.map((url, idx) => (
                  <div key={`existing-${idx}`} className="relative rounded-xl overflow-hidden border border-line bg-white aspect-square group">
                    <img src={resolveMediaUrl(url)} alt={`Crop photo ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setExistingImages((prev) => prev.filter((_, i) => i !== idx))}
                      title="Delete photo"
                      className="absolute top-1.5 right-1.5 p-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white shadow-sm"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {imageFiles.map((file, idx) => (
                  <div key={`new-${idx}-${file.name}`} className="relative rounded-xl overflow-hidden border border-agri-300 bg-white aspect-square">
                    <img src={URL.createObjectURL(file)} alt={file.name} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setImageFiles((prev) => prev.filter((_, i) => i !== idx))}
                      title="Remove photo"
                      className="absolute top-1.5 right-1.5 p-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white shadow-sm"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {(existingVideoUrl || videoFile) && (
              <div className="flex items-center justify-between bg-white border border-line rounded-xl px-3 py-2 text-xs">
                <span className="font-semibold text-charcoal truncate">
                  Video: {videoFile ? videoFile.name : 'Uploaded video'}
                </span>
                <button
                  type="button"
                  onClick={() => { setVideoFile(null); setExistingVideoUrl(''); }}
                  className="text-rose-600 hover:text-rose-700 font-bold inline-flex items-center gap-1 shrink-0 ml-2"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              </div>
            )}
          </div>

          {/* Farm GPS */}
          <div className="bg-agri-50 border border-agri-200 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-agri-900">{t('addCropPage.gpsHeading')}</span>
              <button
                type="button"
                onClick={handleGps}
                disabled={locating}
                className="bg-agri-900 hover:bg-agri-800 text-ivory text-xs font-semibold px-3.5 py-1.5 rounded-full flex items-center gap-1 transition-colors"
              >
                <MapPin className="w-3.5 h-3.5 text-gold-300" /> {locating ? t('marketplacePage.locating') : t('addCropPage.detectGps')}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                step="any"
                placeholder={t('auth.latitudePlaceholder')}
                value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                className="bg-white border border-line rounded-xl px-3 py-2 text-xs"
              />
              <input
                type="number"
                step="any"
                placeholder={t('auth.longitudePlaceholder')}
                value={form.longitude}
                onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                className="bg-white border border-line rounded-xl px-3 py-2 text-xs"
              />
            </div>
          </div>

          {submitError && (
            <div role="alert" className="flex items-start gap-2.5 rounded-2xl bg-red-50 border border-red-300 px-4 py-3 text-xs font-semibold text-red-800">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || rtcLocked}
            className="w-full bg-agri-900 hover:bg-agri-800 disabled:bg-sage-300 text-ivory font-semibold py-3.5 rounded-full shadow-editorial text-sm transition-colors"
          >
            {rtcLocked
              ? 'Verify RTC to Unlock Publishing'
              : submitting
              ? t('addCropPage.saving')
              : isEdit
              ? t('addCropPage.updateBtn')
              : t('addCropPage.publishBtn')}
          </button>
        </form>
      </div>
    </div>
  );
}
