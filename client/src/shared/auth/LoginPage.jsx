import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, KeyRound, Sprout, ShoppingBag, ShieldCheck, Mail, Loader2 } from 'lucide-react';
import { authService } from '../services/authService';
import { useAuth } from '../hooks/useAuth';
import { KrishiMark } from '../components/KrishiLogo';
import {
  isSupabaseConfigured,
  isValidEmail,
  normalizeEmail,
  signInWithEmailPassword,
  sendLoginEmailOtp,
  resendEmailOtp,
  verifyEmailOtp,
} from '../../supabase/supabaseClient';
import EmailOtpVerification from './EmailOtpVerification';

export default function LoginPage({ showToast }) {
  const [searchParams] = useSearchParams();
  const initialRoleHint = searchParams.get('role') || 'FARMER';

  const navigate = useNavigate();
  const { saveSession } = useAuth();

  const [authMode, setAuthMode] = useState('PASSWORD'); // 'PASSWORD' | 'EMAIL_OTP' | 'FORGOT'
  const [otpStep, setOtpStep] = useState('EMAIL'); // 'EMAIL' | 'OTP' | 'SUCCESS'

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [otpEmail, setOtpEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const [resetMobile, setResetMobile] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const redirectByRole = (role) => {
    if (role === 'ADMIN') {
      navigate('/admin/dashboard', { replace: true });
    } else if (role === 'FARMER') {
      navigate('/farmer/dashboard', { replace: true });
    } else {
      navigate('/customer/dashboard', { replace: true });
    }
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    const trimmed = identifier.trim();
    setLoading(true);
    try {
      if (isValidEmail(trimmed) && isSupabaseConfigured) {
        try {
          const authData = await signInWithEmailPassword(trimmed, password);
          const accessToken = authData.session.access_token;
          const meRes = await authService.getMe(accessToken);
          saveSession({ token: accessToken, user: meRes.data });
          showToast(`Welcome back, ${meRes.data.fullName}!`, 'success');
          redirectByRole(meRes.data.role);
          return;
        } catch (supaErr) {
          const msg = (supaErr?.message || '').toLowerCase();
          if (msg.includes('email not confirmed')) {
            throw new Error('Please verify your email with the 6-digit OTP before signing in.');
          }
          // Fall through to legacy backend login for pre-Supabase accounts
        }
      }
      const res = await authService.login(trimmed, password);
      saveSession(res.data);
      showToast(`Welcome back, ${res.data.user.fullName}!`, 'success');
      redirectByRole(res.data.user.role);
    } catch (err) {
      showToast(err.message || 'Login failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSendLoginOtp = async (e) => {
    e.preventDefault();
    const cleanEmail = normalizeEmail(otpEmail);
    if (!isValidEmail(cleanEmail)) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    if (!isSupabaseConfigured) {
      showToast(
        'Supabase Auth is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
        'error'
      );
      return;
    }
    setLoading(true);
    try {
      await sendLoginEmailOtp(cleanEmail);
      setOtpEmail(cleanEmail);
      setOtpStep('OTP');
      showToast('6-digit login code sent to your email.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not send login OTP.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyLoginOtp = async (otpCode) => {
    const authData = await verifyEmailOtp(otpEmail, otpCode, 'email');
    const accessToken = authData.session.access_token;
    const meRes = await authService.getMe(accessToken);
    if (!meRes?.data) {
      throw new Error('No KrishiBazaar profile found for this email. Please complete registration first.');
    }

    saveSession({ token: accessToken, user: meRes.data });
    setOtpStep('SUCCESS');
    showToast(`Welcome back, ${meRes.data.fullName}!`, 'success');
    setTimeout(() => {
      redirectByRole(meRes.data.role);
    }, 1000);
  };

  const handleResendLoginOtp = async () => {
    await resendEmailOtp(otpEmail, 'login');
    showToast('A new login OTP has been sent to your email.', 'info');
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authService.forgotPassword({
        mobileNumber: resetMobile.trim(),
        newPassword,
        confirmPassword,
      });
      showToast('Password updated! You can now log in.', 'success');
      setAuthMode('PASSWORD');
      setIdentifier(resetMobile.trim());
      setPassword('');
    } catch (err) {
      showToast(err.message || 'Password reset failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = (role) => {
    setAuthMode('PASSWORD');
    if (role === 'ADMIN') {
      setIdentifier('9000000000');
      setPassword('admin123');
    } else if (role === 'FARMER') {
      setIdentifier('9845012345');
      setPassword('farmer123');
    } else {
      setIdentifier('9123456780');
      setPassword('customer123');
    }
  };

  if (authMode === 'EMAIL_OTP' && (otpStep === 'OTP' || otpStep === 'SUCCESS')) {
    return (
      <EmailOtpVerification
        email={otpEmail}
        onVerify={handleVerifyLoginOtp}
        onResend={handleResendLoginOtp}
        onBack={() => setOtpStep('EMAIL')}
        isSuccess={otpStep === 'SUCCESS'}
        successTitle="Signed In!"
        successSubtitle="Your email has been verified. Redirecting to your dashboard..."
      />
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white rounded-3xl border border-line p-7 sm:p-9 shadow-editorial space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            {authMode === 'FORGOT' ? (
              <div className="w-12 h-12 bg-terracotta-50 border border-terracotta-100 text-terracotta-600 rounded-2xl flex items-center justify-center">
                <KeyRound className="w-6 h-6" />
              </div>
            ) : authMode === 'EMAIL_OTP' ? (
              <div className="w-12 h-12 bg-agri-50 border border-agri-200 text-agri-700 rounded-2xl flex items-center justify-center">
                <Mail className="w-6 h-6" />
              </div>
            ) : (
              <KrishiMark className="w-12 h-12" />
            )}
          </div>
          <h2 className="font-display text-3xl font-semibold text-charcoal pt-1">
            {authMode === 'FORGOT' ? 'Reset Password' : 'Welcome back'}
          </h2>
          <p className="text-xs text-sage-600">
            {authMode === 'FORGOT'
              ? 'Enter your registered mobile number to set a new password'
              : `Sign in with Email OTP or password (${initialRoleHint === 'CUSTOMER' ? 'Buyer' : 'Farmer & Buyer'} access)`}
          </p>
        </div>

        {authMode !== 'FORGOT' && (
          <div className="grid grid-cols-2 gap-1.5 bg-cream p-1 rounded-full border border-line">
            <button
              type="button"
              onClick={() => setAuthMode('PASSWORD')}
              className={`py-2 rounded-full text-xs font-semibold transition-colors ${
                authMode === 'PASSWORD'
                  ? 'bg-agri-900 text-ivory shadow-sm'
                  : 'text-sage-700 hover:text-charcoal'
              }`}
            >
              Password Login
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('EMAIL_OTP');
                setOtpStep('EMAIL');
              }}
              className={`py-2 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                authMode === 'EMAIL_OTP'
                  ? 'bg-agri-900 text-ivory shadow-sm'
                  : 'text-sage-700 hover:text-charcoal'
              }`}
            >
              <Mail className="w-3.5 h-3.5" /> Email OTP
            </button>
          </div>
        )}

        {authMode === 'PASSWORD' && (
          <form onSubmit={handlePasswordLogin} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-sage-600 uppercase tracking-wider mb-1">
                Mobile Number or Email
              </label>
              <input
                type="text"
                required
                placeholder="9845012345 or name@example.com"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full bg-cream border border-line rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-agri-700"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[10px] font-bold text-sage-600 uppercase tracking-wider">Password</label>
                <button
                  type="button"
                  onClick={() => setAuthMode('FORGOT')}
                  className="text-xs font-semibold text-terracotta-600 hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <input
                type="password"
                required
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-cream border border-line rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-agri-700"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-agri-900 hover:bg-agri-800 disabled:bg-sage-300 text-ivory font-semibold py-3.5 rounded-full shadow-sm text-sm flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? 'Signing In...' : 'Sign in'} <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {authMode === 'EMAIL_OTP' && otpStep === 'EMAIL' && (
          <form onSubmit={handleSendLoginOtp} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-sage-600 uppercase tracking-wider mb-1">
                Registered Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-sage-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={otpEmail}
                  onChange={(e) => setOtpEmail(e.target.value)}
                  className="w-full bg-cream border border-line rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-agri-700"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-agri-900 hover:bg-agri-800 disabled:bg-sage-300 text-ivory font-semibold py-3.5 rounded-full shadow-sm text-sm flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Sending Code...
                </>
              ) : (
                <>
                  Send 6-Digit Email OTP <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        {authMode === 'FORGOT' && (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <input
              type="text"
              required
              placeholder="Registered mobile number"
              value={resetMobile}
              onChange={(e) => setResetMobile(e.target.value)}
              className="w-full bg-cream border border-line rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-agri-700"
            />
            <input
              type="password"
              required
              placeholder="New password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full bg-cream border border-line rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-agri-700"
            />
            <input
              type="password"
              required
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full bg-cream border border-line rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-agri-700"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-agri-900 hover:bg-agri-800 text-ivory font-semibold py-3.5 rounded-full text-sm transition-colors"
            >
              {loading ? 'Updating...' : 'Reset Password'}
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('PASSWORD')}
              className="w-full text-xs font-semibold text-sage-600 hover:text-charcoal"
            >
              Back to Sign in
            </button>
          </form>
        )}

        {authMode !== 'FORGOT' && (
          <div className="pt-3 border-t border-line space-y-2.5">
            <div className="text-[10px] font-bold text-sage-400 uppercase tracking-[0.14em] text-center">
              Try Demo Accounts
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillDemoAccount('FARMER')}
                className="bg-agri-50 hover:bg-agri-100 text-agri-900 border border-agri-200 py-2.5 rounded-full text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
              >
                <Sprout className="w-3.5 h-3.5 text-agri-700" /> Farmer
              </button>
              <button
                type="button"
                onClick={() => fillDemoAccount('CUSTOMER')}
                className="bg-terracotta-50 hover:bg-terracotta-100 text-terracotta-700 border border-terracotta-200 py-2.5 rounded-full text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-terracotta-500" /> Buyer
              </button>
              <button
                type="button"
                onClick={() => fillDemoAccount('ADMIN')}
                className="bg-earth-50 hover:bg-earth-100 text-earth-700 border border-earth-200 py-2.5 rounded-full text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-earth-600" /> Admin
              </button>
            </div>
          </div>
        )}

        <div className="text-center text-xs text-sage-500 pt-3 border-t border-line">
          New to KrishiBazaar?{' '}
          <Link to="/register/farmer" className="font-semibold text-agri-800 hover:underline">
            Register as Farmer
          </Link>{' '}
          or{' '}
          <Link to="/register/customer" className="font-semibold text-terracotta-600 hover:underline">
            Register as Buyer
          </Link>
        </div>
      </div>
    </div>
  );
}
