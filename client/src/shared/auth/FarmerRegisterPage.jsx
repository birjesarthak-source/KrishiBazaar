import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sprout, MapPin, Upload, ShieldAlert } from 'lucide-react';
import { authService } from '../services/authService';
import { useAuth } from '../hooks/useAuth';
import { useGeolocation } from '../hooks/useGeolocation';
import {
  isFirebaseTestOtpMode,
  resetOtpSession,
  sendTestOtp,
  verifyTestOtp,
} from '../../firebase/phoneOtp';

export default function FarmerRegisterPage({ showToast }) {
  const navigate = useNavigate();
  const { saveSession } = useAuth();
  const { locating, detectLocation } = useGeolocation();

  const [form, setForm] = useState({
    fullName: '',
    mobileNumber: '',
    email: '',
    password: '',
    confirmPassword: '',
    state: '',
    district: '',
    village: '',
    farmAddress: '',
    latitude: '',
    longitude: '',
    showExactLocation: false,
    documentType: 'FARMER_ID',
    documentNumber: '',
  });
  const [documentFile, setDocumentFile] = useState(null);
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // OTP states
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [verifiedMobileNumber, setVerifiedMobileNumber] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  const [demoOtpHint, setDemoOtpHint] = useState('');

  const clearOtpState = () => {
    setOtpSent(false);
    setOtpVerified(false);
    setVerifiedMobileNumber('');
    setOtpCode('');
    setDemoOtpHint('');
  };

  useEffect(() => {
    return () => {
      resetOtpSession();
    };
  }, []);

  // Support voice-assisted field population (never auto-submits)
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
              ? String(value).replace(/\D/g, '').slice(0, 10)
              : value,
        }));
        if (targetKey === 'mobileNumber') {
          clearOtpState();
          resetOtpSession();
        }
      }
    };
    window.addEventListener('kb-voice-fill', handler);
    return () => window.removeEventListener('kb-voice-fill', handler);
  }, []);

  const handleMobileChange = (value) => {
    const mobile = value.replace(/\D/g, '').slice(0, 10);
    setForm((prev) => ({ ...prev, mobileNumber: mobile }));
    clearOtpState();
    resetOtpSession();
  };

  const handleSendOtp = async () => {
    if (!/^\d{10}$/.test(form.mobileNumber)) {
      showToast('Enter a valid 10-digit mobile number.', 'error');
      return;
    }

    setOtpLoading(true);
    try {
      const otpResult = await sendTestOtp(form.mobileNumber);
      setOtpSent(true);
      setOtpVerified(false);
      setVerifiedMobileNumber('');
      setOtpCode('');
      if (otpResult?.mode === 'demo' && otpResult.demoCode) {
        setDemoOtpHint(otpResult.demoCode);
        showToast(
          `Firebase SMS billing is not enabled. Demo OTP: ${otpResult.demoCode}`,
          'success'
        );
      } else {
        setDemoOtpHint('');
        showToast(
          isFirebaseTestOtpMode
            ? 'Test OTP request successful. Enter your configured Firebase test code.'
            : 'OTP sent! Enter the 6-digit verification code.',
          'success'
        );
      }
    } catch (err) {
      showToast(err.message || 'Failed to request OTP.', 'error');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!/^\d{6}$/.test(otpCode)) {
      showToast('Enter the 6-digit OTP.', 'error');
      return;
    }

    setOtpLoading(true);
    try {
      await verifyTestOtp(otpCode);
      setOtpVerified(true);
      setVerifiedMobileNumber(form.mobileNumber);
      showToast('Mobile number verified successfully!', 'success');
    } catch (err) {
      showToast(err.message || 'OTP verification failed.', 'error');
    } finally {
      setOtpLoading(false);
    }
  };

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!otpVerified || verifiedMobileNumber !== form.mobileNumber) {
      showToast('Please verify your mobile number using OTP first.', 'error');
      return;
    }
    if (form.password !== form.confirmPassword) {
      showToast('Password and confirm password do not match.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined) {
          fd.append(k, String(v));
        }
      });
      if (documentFile) fd.append('document', documentFile);
      if (profilePhoto) fd.append('profilePhoto', profilePhoto);

      const res = await authService.registerFarmerMultipart(fd);
      saveSession(res.data);
      showToast('Farmer account registered! Verification status: ' + res.data.user.verificationStatus, 'success');
      navigate('/farmer/dashboard');
    } catch (err) {
      showToast(err.message || 'Farmer registration failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-9 shadow-xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-agri-100 text-agri-700 flex items-center justify-center">
            <Sprout className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-900">Farmer Registration</h2>
            <p className="text-xs text-slate-500">Create your direct seller account on KrishiBazaar</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Mobile Number (10 digits) *</label>
              <div className="flex gap-2">
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={form.mobileNumber}
                  onChange={(e) => handleMobileChange(e.target.value)}
                  className="min-w-0 flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                />
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={otpLoading || otpVerified}
                  className="shrink-0 bg-agri-600 hover:bg-agri-700 disabled:bg-slate-300 text-white text-xs font-bold px-3 rounded-xl"
                >
                  {otpLoading ? 'Please wait...' : otpSent ? 'Resend OTP' : 'Send OTP'}
                </button>
              </div>

              {otpVerified && verifiedMobileNumber === form.mobileNumber && (
                <p className="text-xs text-green-700 font-bold mt-2">
                  ✓ Mobile number verified
                </p>
              )}

              {otpSent && !otpVerified && (
                <div className="mt-3 space-y-2">
                  <label className="block text-xs font-bold text-slate-700">
                    Enter 6-digit OTP
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="Enter OTP"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="min-w-0 flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyOtp}
                      disabled={otpLoading || otpCode.length !== 6}
                      className="bg-green-600 hover:bg-green-700 disabled:bg-slate-300 text-white text-xs font-bold px-3 rounded-xl"
                    >
                      {otpLoading ? 'Checking...' : 'Verify OTP'}
                    </button>
                  </div>
                  {demoOtpHint ? (
                    <p className="text-[11px] text-amber-700 font-semibold">
                      Demo mode (Firebase SMS billing not enabled): enter OTP {demoOtpHint}
                    </p>
                  ) : isFirebaseTestOtpMode ? (
                    <p className="text-[11px] text-slate-500">
                      Development demo: use the Firebase test verification code configured in your project.
                    </p>
                  ) : null}
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Email (Optional)</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Profile Photo (Optional)</label>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp"
                onChange={(e) => setProfilePhoto(e.target.files?.[0] || null)}
                className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:bg-agri-50 file:text-agri-800 file:font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Password *</label>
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
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Confirm Password *</label>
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

          {/* Firebase reCAPTCHA container */}
          <div id="recaptcha-container"></div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">State *</label>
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
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">District *</label>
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
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Village *</label>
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
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Complete Farm Address *</label>
            <input
              type="text"
              required
              placeholder="Survey No, Road, Landmark"
              value={form.farmAddress}
              onChange={(e) => setForm({ ...form, farmAddress: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          {/* Geolocation with privacy consent */}
          <div className="bg-agri-50/70 border border-agri-200/80 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-extrabold text-agri-900">Farm GPS Coordinates (Optional)</div>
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

          {/* Supporting Document Upload + Honest Preliminary Check Notice */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="text-xs font-extrabold text-slate-800">
              Farmer ID / Supporting Document (Optional during signup; can be uploaded later)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={form.documentType}
                onChange={(e) => setForm({ ...form, documentType: e.target.value })}
                className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold"
              >
                <option value="FARMER_ID">Farmer ID / Kisan Card</option>
                <option value="LAND_RECORD_7_12">Land Record (7/12 / RTC)</option>
                <option value="AADHAR">Aadhar Card</option>
                <option value="PAN">PAN Card</option>
              </select>
              <input
                type="text"
                placeholder="Document Reference Number"
                value={form.documentNumber}
                onChange={(e) => setForm({ ...form, documentNumber: e.target.value })}
                className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <label className="flex items-center gap-2 cursor-pointer bg-white border border-dashed border-slate-300 rounded-xl p-3 text-xs font-semibold text-slate-700">
              <Upload className="w-4 h-4 text-agri-600" />
              <span>{documentFile ? documentFile.name : 'Upload PDF, JPG, or PNG (max 5 MB)'}</span>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => setDocumentFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
            <div className="flex items-start gap-2 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Note: Automated format checks validate file type, size, and number format only. Documents receive pending review status until verified through an authorised process.
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !otpVerified || verifiedMobileNumber !== form.mobileNumber}
            className="w-full bg-agri-600 hover:bg-agri-700 disabled:bg-slate-300 text-white font-bold py-3.5 rounded-xl shadow-lg text-sm"
          >
            {submitting
              ? 'Creating Farmer Account...'
              : !otpVerified
                ? 'Verify Mobile to Continue'
                : 'Create Farmer Account'}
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
