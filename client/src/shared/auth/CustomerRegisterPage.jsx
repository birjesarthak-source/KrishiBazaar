
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { authService } from '../services/authService';
import { useAuth } from '../hooks/useAuth';
import { sendTestOtp, verifyTestOtp } from '../../firebase/phoneOtp';

export default function CustomerRegisterPage({ showToast }) {
  const navigate = useNavigate();
  const { saveSession } = useAuth();

  const [form, setForm] = useState({
    fullName: '',
    mobileNumber: '',
    email: '',
    password: '',
    confirmPassword: '',
    address: '',
    state: '',
    district: '',
  });

  const [submitting, setSubmitting] = useState(false);

  // OTP states
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [verifiedMobileNumber, setVerifiedMobileNumber] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);

  // Voice-assisted field population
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
        address: 'address',
      };

      if (map[field]) {
        const targetKey = map[field];

        setForm((prev) => ({
          ...prev,
          [targetKey]:
            targetKey === 'mobileNumber'
              ? value.replace(/\D/g, '').slice(0, 10)
              : value,
        }));

        if (targetKey === 'mobileNumber') {
          setOtpSent(false);
          setOtpVerified(false);
          setVerifiedMobileNumber('');
          setOtpCode('');
        }
      }
    };

    window.addEventListener('kb-voice-fill', handler);
    return () => window.removeEventListener('kb-voice-fill', handler);
  }, []);

  // Mobile number change
  const handleMobileChange = (value) => {
    const mobile = value.replace(/\D/g, '').slice(0, 10);

    setForm((prev) => ({
      ...prev,
      mobileNumber: mobile,
    }));

    setOtpSent(false);
    setOtpVerified(false);
    setVerifiedMobileNumber('');
    setOtpCode('');
  };

  // Send OTP
  const handleSendOtp = async () => {
    if (!/^\d{10}$/.test(form.mobileNumber)) {
      showToast('Enter a valid 10-digit mobile number.', 'error');
      return;
    }

    setOtpLoading(true);

    try {
      await sendTestOtp(form.mobileNumber);

      setOtpSent(true);
      setOtpVerified(false);
      setVerifiedMobileNumber('');
      setOtpCode('');

      showToast(
        'Test OTP request successful. Enter your configured Firebase test code.',
        'success'
      );
    } catch (err) {
      showToast(err.message || 'Failed to request OTP.', 'error');
    } finally {
      setOtpLoading(false);
    }
  };

  // Verify OTP
  const handleVerifyOtp = async () => {
    if (otpCode.length !== 6) {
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

  // Customer registration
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
      const res = await authService.registerCustomer(form);

      saveSession(res.data);

      showToast(
        'Customer account created! Welcome to KrishiBazaar.',
        'success'
      );

      navigate('/marketplace');
    } catch (err) {
      showToast(err.message || 'Registration failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-9 shadow-xl space-y-6">

        {/* Heading */}
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-earth-100 text-earth-700 flex items-center justify-center">
            <ShoppingBag className="w-6 h-6" />
          </div>

          <div>
            <h2 className="text-2xl font-black text-slate-900">
              Customer Registration
            </h2>
            <p className="text-xs text-slate-500">
              Buy fresh produce directly from farmers across India
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            {/* Full Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Full Name *
              </label>

              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) =>
                  setForm({ ...form, fullName: e.target.value })
                }
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            {/* Mobile Number and OTP */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Mobile Number (10 digits) *
              </label>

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
                  {otpLoading
                    ? 'Please wait...'
                    : otpSent
                      ? 'Resend OTP'
                      : 'Send OTP'}
                </button>
              </div>

              {otpVerified &&
                verifiedMobileNumber === form.mobileNumber && (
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
                      onChange={(e) =>
                        setOtpCode(
                          e.target.value.replace(/\D/g, '').slice(0, 6)
                        )
                      }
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

                  <p className="text-[11px] text-slate-500">
                    Development demo: use the Firebase test verification code configured in your project.
                  </p>
                </div>
              )}
            </div>

            {/* Email */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Email *
              </label>

              <input
                type="email"
                required
                value={form.email}
                onChange={(e) =>
                  setForm({ ...form, email: e.target.value })
                }
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Password *
              </label>

              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) =>
                  setForm({ ...form, password: e.target.value })
                }
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Confirm Password *
              </label>

              <input
                type="password"
                required
                minLength={6}
                value={form.confirmPassword}
                onChange={(e) =>
                  setForm({ ...form, confirmPassword: e.target.value })
                }
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {/* Firebase reCAPTCHA container */}
          <div id="recaptcha-container"></div>

          {/* Address */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Delivery / Pickup Coordination Address *
            </label>

            <input
              type="text"
              required
              value={form.address}
              onChange={(e) =>
                setForm({ ...form, address: e.target.value })
              }
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          {/* State and District */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                State *
              </label>

              <input
                type="text"
                required
                value={form.state}
                onChange={(e) =>
                  setForm({ ...form, state: e.target.value })
                }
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
                value={form.district}
                onChange={(e) =>
                  setForm({ ...form, district: e.target.value })
                }
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={
              submitting ||
              !otpVerified ||
              verifiedMobileNumber !== form.mobileNumber
            }
            className="w-full bg-agri-600 hover:bg-agri-700 disabled:bg-slate-300 text-white font-bold py-3.5 rounded-xl shadow-lg text-sm"
          >
            {submitting
              ? 'Creating Account...'
              : !otpVerified
                ? 'Verify Mobile to Continue'
                : 'Register as Customer'}
          </button>

        </form>

        <div className="text-center text-xs text-slate-500">
          Already registered?{' '}
          <Link
            to="/login"
            className="font-bold text-agri-700 hover:underline"
          >
            Login here
          </Link>
        </div>

      </div>
    </div>
  );
}
