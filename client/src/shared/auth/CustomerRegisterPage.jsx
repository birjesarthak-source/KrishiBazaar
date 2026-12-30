import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShoppingBag, Mail, Loader2 } from 'lucide-react';
import { authService } from '../services/authService';
import { useAuth } from '../hooks/useAuth';
import {
  isSupabaseConfigured,
  isValidEmail,
  normalizeEmail,
  sendRegistrationEmailOtp,
  resendEmailOtp,
  verifyEmailOtp,
} from '../../supabase/supabaseClient';
import EmailOtpVerification from './EmailOtpVerification';
import LanguageToggle from '../components/LanguageToggle';

export default function CustomerRegisterPage({ showToast }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { saveSession } = useAuth();

  const [step, setStep] = useState('FORM'); // 'FORM' | 'OTP' | 'SUCCESS'
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobileNumber: '',
    password: '',
    confirmPassword: '',
    address: '',
    state: '',
    district: '',
  });

  const [submitting, setSubmitting] = useState(false);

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

  // Step 1 -> Step 2: Validate registration fields and send Supabase Email OTP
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

    if (!isSupabaseConfigured) {
      showToast(
        'Supabase Email OTP is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in client/.env.',
        'error'
      );
      return;
    }

    setSubmitting(true);
    try {
      await sendRegistrationEmailOtp(cleanEmail, {
        fullName: form.fullName.trim(),
        role: 'CUSTOMER',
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

  // Step 3 -> Step 4: Verify OTP via Supabase Auth, then sync Customer profile
  const handleVerifyAndComplete = async (otpCode) => {
    const authData = await verifyEmailOtp(form.email, otpCode);
    const accessToken = authData.session.access_token;

    const payload = {
      ...form,
      email: normalizeEmail(form.email),
      mobileNumber: form.mobileNumber.trim() || '',
    };

    const res = await authService.syncSupabaseCustomer(payload, accessToken);
    saveSession({ token: accessToken, user: res.data.user });

    setStep('SUCCESS');
    showToast('Email verified! Welcome to KrishiBazaar.', 'success');
    setTimeout(() => {
      navigate('/customer/dashboard', { replace: true });
    }, 1200);
  };

  const handleResendOtp = async () => {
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
        successTitle={t('auth.emailVerified')}
        successSubtitle={t('auth.settingUpSession')}
      />
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-9 shadow-xl space-y-6">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-earth-100 text-earth-700 flex items-center justify-center">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-slate-900">{t('auth.customerRegTitle')}</h2>
              <p className="text-xs text-slate-500">
                {t('auth.customerRegSubtitle')}
              </p>
            </div>
          </div>
          <LanguageToggle />
        </div>

        <form onSubmit={handleSendOtpStep} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                {t('auth.fullNameReq')}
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
                {t('auth.mobileOptional')}
              </label>
              <input
                type="tel"
                maxLength={10}
                placeholder={t('auth.mobilePlaceholder')}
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

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                {t('auth.emailOtpReq')}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  placeholder="buyer@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                {t('auth.passwordReq')}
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
                {t('auth.confirmPasswordReq')}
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

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              {t('auth.deliveryAddressReq')}
            </label>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                {t('auth.stateReq')}
              </label>
              <input
                type="text"
                required
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                {t('auth.districtReq')}
              </label>
              <input
                type="text"
                required
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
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
                {t('auth.sendingVerificationCode')}
              </>
            ) : (
              t('auth.continueVerifyEmail')
            )}
          </button>
        </form>

        <div className="text-center text-xs text-slate-500">
          {t('auth.alreadyRegistered')}{' '}
          <Link to="/login" className="font-bold text-agri-700 hover:underline">
            {t('auth.loginHere')}
          </Link>
        </div>
      </div>
    </div>
  );
}
