import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sprout, MapPin, Upload, ShieldAlert, CheckCircle2, X, Mail, Loader2 } from 'lucide-react';
import { authService } from '../services/authService';
import { useAuth } from '../hooks/useAuth';
import { useGeolocation } from '../hooks/useGeolocation';
import {
  isSupabaseConfigured,
  isValidEmail,
  normalizeEmail,
  signUpWithEmailPassword,
  resendEmailOtp,
  verifyEmailOtp,
} from '../../supabase/supabaseClient';
import EmailOtpVerification from './EmailOtpVerification';

const RTC_ALLOWED_EXT = ['.pdf', '.jpg', '.jpeg', '.png'];
const RTC_ALLOWED_MIME = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
const RTC_MAX_BYTES = 5 * 1024 * 1024; // 5 MB

function validateRtcFile(file) {
  if (!file) {
    return 'RTC document is mandatory. Please upload your RTC document to complete registration.';
  }
  const name = (file.name || '').toLowerCase();
  const dotIdx = name.lastIndexOf('.');
  const ext = dotIdx >= 0 ? name.slice(dotIdx) : '';
  if (!RTC_ALLOWED_EXT.includes(ext)) {
    return 'Invalid file format. Only PDF, JPG, JPEG, and PNG files are accepted.';
  }
  const mime = (file.type || '').toLowerCase();
  if (mime && mime !== 'application/octet-stream' && !RTC_ALLOWED_MIME.includes(mime)) {
    return 'Invalid file type. Only PDF, JPG, JPEG, and PNG files are accepted.';
  }
  if (file.size <= 0) {
    return 'The selected file is empty. Please upload a valid RTC document.';
  }
  if (file.size > RTC_MAX_BYTES) {
    return 'File size exceeds the 5 MB limit. Please upload a smaller RTC document.';
  }
  return '';
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const DEMO_OTP_ENABLED = import.meta.env.VITE_DEMO_OTP_ENABLED !== 'false';
const DEMO_OTP_CODE = '123456';

export default function FarmerRegisterPage({ showToast }) {
  const navigate = useNavigate();
  const { saveSession } = useAuth();
  const { locating, detectLocation } = useGeolocation();

  const [step, setStep] = useState('FORM'); // 'FORM' | 'OTP' | 'SUCCESS'
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobileNumber: '',
    password: '',
    confirmPassword: '',
    state: '',
    district: '',
    village: '',
    farmAddress: '',
    latitude: '',
    longitude: '',
    showExactLocation: false,
  });

  const [documentFile, setDocumentFile] = useState(null);
  const [rtcError, setRtcError] = useState('');
  const rtcInputRef = useRef(null);
  const rtcSectionRef = useRef(null);
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Support voice-assisted field population
  useEffect(() => {
    const handler = (e) => {
      const { field, value } = e.detail || {};
      if (!field || !value) return;

      const map = {
        name: 'fullName',
        mobile: 'mobileNumber',
        email: 'email',
        state: 'state',
        district: 'district',
        village: 'village',
        address: 'farmAddress',
      };

      const targetKey = map[field];
      if (targetKey) {
        setForm((prev) => ({
          ...prev,
          [targetKey]:
            targetKey === 'mobileNumber'
              ? value.replace(/\D/g, '').slice(0, 10)
              : value,
        }));
      }
    };

    window.addEventListener('kb-voice-fill', handler);
    return () => window.removeEventListener('kb-voice-fill', handler);
  }, []);

  const handleDetectGps = async () => {
    try {
      const c = await detectLocation();
      setForm((prev) => ({
        ...prev,
        latitude: String(c.latitude),
        longitude: String(c.longitude),
      }));
      showToast('Farm GPS coordinates captured!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRtcFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setDocumentFile(null);
      setRtcError('RTC document is mandatory. Please upload your RTC document to complete registration.');
      return;
    }
    const validationError = validateRtcFile(file);
    if (validationError) {
      setDocumentFile(null);
      setRtcError(validationError);
      if (rtcInputRef.current) rtcInputRef.current.value = '';
      showToast(validationError, 'error');
      return;
    }
    setDocumentFile(file);
    setRtcError('');
  };

  const handleRemoveRtcFile = () => {
    setDocumentFile(null);
    setRtcError('');
    if (rtcInputRef.current) rtcInputRef.current.value = '';
  };

  // Step 1 -> Step 2: Validate form + mandatory RTC document, then send Supabase Email OTP
  const handleSendOtpStep = async (e) => {
    e.preventDefault();

    const cleanEmail = normalizeEmail(form.email);
    if (!isValidEmail(cleanEmail)) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }

    if (form.mobileNumber && !/^[6-9]\d{9}$/.test(form.mobileNumber)) {
      showToast('Enter a valid 10-digit Indian mobile number (or leave it blank).', 'error');
      return;
    }

    if (form.password !== form.confirmPassword) {
      showToast('Password and confirm password do not match.', 'error');
      return;
    }

    const fileError = validateRtcFile(documentFile);
    if (fileError) {
      setRtcError(fileError);
      showToast(fileError, 'error');
      rtcSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    if (DEMO_OTP_ENABLED) {
      setForm((prev) => ({ ...prev, email: cleanEmail }));
      setStep('OTP');
      showToast(`Demo mode active: enter OTP ${DEMO_OTP_CODE} to verify.`, 'info');
      return;
    }

    if (!isSupabaseConfigured) {
      showToast(
        'Supabase Auth is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
        'error'
      );
      return;
    }

    setSubmitting(true);
    try {
      await signUpWithEmailPassword(cleanEmail, form.password, {
        fullName: form.fullName.trim(),
        role: 'FARMER',
      });
      setForm((prev) => ({ ...prev, email: cleanEmail }));
      setStep('OTP');
      showToast('6-digit verification code sent to your email address.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to send verification code.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Verify OTP via Supabase Auth (type: 'signup'), then sync Farmer profile + RTC document
  const handleVerifyAndComplete = async (otpCode) => {
    if (DEMO_OTP_ENABLED) {
      if (otpCode !== DEMO_OTP_CODE) {
        throw new Error(`Invalid demo OTP. Enter ${DEMO_OTP_CODE} to continue.`);
      }
      const fd = new FormData();
      Object.entries({ ...form, email: normalizeEmail(form.email) }).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined) fd.append(k, String(v));
      });
      fd.append('document', documentFile);
      if (profilePhoto) fd.append('profilePhoto', profilePhoto);

      const res = await authService.registerFarmerMultipart(fd);
      saveSession(res.data);

      setStep('SUCCESS');
      showToast('Verified! Welcome to your KrishiBazaar farmer dashboard.', 'success');
      setTimeout(() => {
        navigate('/farmer/dashboard', { replace: true });
      }, 1200);
      return;
    }

    const authData = await verifyEmailOtp(form.email, otpCode, 'signup');
    const accessToken = authData.session.access_token;

    const fd = new FormData();
    Object.entries({ ...form, email: normalizeEmail(form.email) }).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined) fd.append(k, String(v));
    });
    fd.append('document', documentFile);
    if (profilePhoto) fd.append('profilePhoto', profilePhoto);

    const res = await authService.syncSupabaseFarmer(fd, accessToken);
    saveSession({ token: accessToken, user: res.data.user });

    setStep('SUCCESS');
    showToast('Email verified! Welcome to your KrishiBazaar farmer dashboard.', 'success');
    setTimeout(() => {
      navigate('/farmer/dashboard', { replace: true });
    }, 1200);
  };

  const handleResendOtp = async () => {
    if (DEMO_OTP_ENABLED) {
      showToast(`Demo OTP is ${DEMO_OTP_CODE}.`, 'info');
      return;
    }
    await resendEmailOtp(form.email, 'register');
    showToast('A new 6-digit verification code has been sent.', 'info');
  };

  if (step === 'OTP' || step === 'SUCCESS') {
    return (
      <EmailOtpVerification
        email={form.email}
        onVerify={handleVerifyAndComplete}
        onResend={handleResendOtp}
        onBack={() => setStep('FORM')}
        isSuccess={step === 'SUCCESS'}
        demoOtp={DEMO_OTP_ENABLED ? DEMO_OTP_CODE : ''}
        successTitle="Email Verified!"
        successSubtitle="Your farmer account and RTC document have been submitted. Redirecting to your dashboard..."
      />
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-9 shadow-xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-agri-100 text-agri-700 flex items-center justify-center">
            <Sprout className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-900">Farmer Registration</h2>
            <p className="text-xs text-slate-500">
              Create your direct seller account with Email OTP verification
            </p>
          </div>
        </div>

        <form onSubmit={handleSendOtpStep} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Email Address (OTP Verified) *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  placeholder="farmer@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Mobile Number (Optional)
              </label>
              <input
                type="tel"
                maxLength={10}
                placeholder="10-digit number"
                value={form.mobileNumber}
                onChange={(e) =>
                  setForm({
                    ...form,
                    mobileNumber: e.target.value.replace(/\D/g, '').slice(0, 10),
                  })
                }
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Profile Photo (Optional)
              </label>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp"
                onChange={(e) => setProfilePhoto(e.target.files?.[0] || null)}
                className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:bg-agri-50 file:text-agri-800 file:font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Password *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Confirm Password *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                State *
              </label>
              <input
                type="text"
                required
                placeholder="Karnataka"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                District *
              </label>
              <input
                type="text"
                required
                placeholder="Kolar"
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Village *
              </label>
              <input
                type="text"
                required
                placeholder="Malur"
                value={form.village}
                onChange={(e) => setForm({ ...form, village: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Complete Farm Address *
            </label>
            <input
              type="text"
              required
              placeholder="Survey No, Road, Landmark"
              value={form.farmAddress}
              onChange={(e) => setForm({ ...form, farmAddress: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="bg-agri-50/70 border border-agri-200/80 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-extrabold text-agri-900">
                Farm GPS Coordinates (Optional)
              </div>
              <button
                type="button"
                onClick={handleDetectGps}
                disabled={locating}
                className="bg-agri-600 hover:bg-agri-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5"
              >
                <MapPin className="w-3.5 h-3.5" />
                {locating ? 'Detecting...' : 'Use Browser Geolocation'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                step="any"
                placeholder="Latitude (e.g. 13.0040)"
                value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs"
              />
              <input
                type="number"
                step="any"
                placeholder="Longitude (e.g. 77.9380)"
                value={form.longitude}
                onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.showExactLocation}
                onChange={(e) => setForm({ ...form, showExactLocation: e.target.checked })}
                className="w-4 h-4 accent-agri-600"
              />
              I consent to display my exact pickup coordinates publicly (otherwise only approximate district area is shown).
            </label>
          </div>

          <div
            ref={rtcSectionRef}
            className={`rounded-2xl p-4 space-y-3 border ${
              rtcError ? 'bg-red-50/60 border-red-300' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div>
              <label className="block text-xs font-extrabold text-slate-800">
                Upload RTC Document (Mandatory) <span className="text-red-600">*</span>
              </label>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Please upload your RTC document for farmer verification.
              </p>
            </div>

            {documentFile ? (
              <div className="flex items-center justify-between gap-3 bg-white border border-green-300 rounded-xl p-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 truncate">{documentFile.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {formatFileSize(documentFile.size)} • Ready to upload
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveRtcFile}
                  aria-label="Remove RTC document"
                  className="text-xs font-bold text-red-600 hover:text-red-700 inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-red-50 shrink-0"
                >
                  <X className="w-3.5 h-3.5" /> Remove
                </button>
              </div>
            ) : (
              <label
                className={`flex items-center gap-2.5 cursor-pointer bg-white border border-dashed rounded-xl p-3.5 text-xs font-semibold transition-colors ${
                  rtcError
                    ? 'border-red-400 text-red-700 hover:bg-red-50/40'
                    : 'border-slate-300 text-slate-700 hover:border-agri-500 hover:bg-agri-50/30'
                }`}
              >
                <Upload className={`w-4 h-4 shrink-0 ${rtcError ? 'text-red-600' : 'text-agri-600'}`} />
                <div>
                  <span className="block">Click to upload RTC document</span>
                  <span className="text-[11px] font-normal text-slate-500">
                    Accepted formats: PDF, JPG, JPEG, PNG (Max size: 5 MB)
                  </span>
                </div>
                <input
                  ref={rtcInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  onChange={handleRtcFileChange}
                  className="hidden"
                />
              </label>
            )}

            {rtcError && (
              <p role="alert" className="text-xs font-bold text-red-600">
                {rtcError}
              </p>
            )}

            <div className="flex items-start gap-2 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Note: Automated format checks validate file type and size only. Uploaded RTC documents receive pending review status until verified through an authorised process.
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-agri-600 hover:bg-agri-700 disabled:bg-slate-300 text-white font-bold py-3.5 rounded-xl shadow-lg text-sm inline-flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Sending Verification Code...
              </>
            ) : (
              'Continue & Verify Email'
            )}
          </button>
        </form>

        <div className="text-center text-xs text-slate-500">
          Already registered?{' '}
          <Link to="/login" className="font-bold text-agri-700 hover:underline">
            Login here
          </Link>
        </div>
      </div>
    </div>
  );
}
