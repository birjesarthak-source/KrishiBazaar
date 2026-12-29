import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, ArrowRight, KeyRound, Sprout, ShoppingBag, Mail, Loader2 } from 'lucide-react';
import { authService } from '../services/authService';
import { useAuth } from '../hooks/useAuth';
import {
  isSupabaseConfigured,
  isValidEmail,
  normalizeEmail,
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
    if (role === 'FARMER') {
      navigate('/farmer/dashboard', { replace: true });
    } else {
      navigate('/customer/dashboard', { replace: true });
    }
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authService.login(identifier.trim(), password);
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
        'Supabase Email OTP is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in client/.env.',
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
    const authData = await verifyEmailOtp(otpEmail, otpCode);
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
    if (role === 'FARMER') {
      setIdentifier('9876543210');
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
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-8 shadow-xl space-y-6">
        <div className="text-center">
          <div className="w-14 h-14 bg-agri-100 text-agri-700 rounded-2xl flex items-center justify-center mx-auto mb-3">
            {authMode === 'FORGOT' ? (
              <KeyRound className="w-7 h-7" />
            ) : authMode === 'EMAIL_OTP' ? (
              <Mail className="w-7 h-7" />
            ) : (
              <Lock className="w-7 h-7" />
            )}
          </div>
          <h2 className="text-2xl font-black text-slate-900">
            {authMode === 'FORGOT' ? 'Reset Password' : 'KrishiBazaar Login'}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {authMode === 'FORGOT'
              ? 'Enter your registered mobile number to set a new password'
              : `Sign in with Email OTP or password (${initialRoleHint === 'CUSTOMER' ? 'Customer' : 'Farmer'} & Buyer access)`}
          </p>
        </div>

        {authMode !== 'FORGOT' && (
          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setAuthMode('PASSWORD')}
              className={`py-2 text-xs font-bold rounded-lg transition-all ${
                authMode === 'PASSWORD'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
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
              className={`py-2 text-xs font-bold rounded-lg transition-all ${
                authMode === 'EMAIL_OTP'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Email OTP
            </button>
          </div>
        )}

        {authMode === 'PASSWORD' && (
          <form onSubmit={handlePasswordLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Mobile Number or Email
              </label>
              <input
                type="text"
                required
                placeholder="9876543210 or name@example.com"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-agri-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700 uppercase">Password</label>
                <button
                  type="button"
                  onClick={() => setAuthMode('FORGOT')}
                  className="text-xs font-bold text-agri-700 hover:underline"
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
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-agri-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-agri-600 hover:bg-agri-700 disabled:bg-slate-300 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-agri-600/20 text-sm flex items-center justify-center gap-2"
            >
              {loading ? 'Signing In...' : 'Login'} <ArrowRight className="w-4 h-4" />
            </button>

            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="text-[11px] font-bold text-slate-400 uppercase text-center">
                Demo Seeded Accounts
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => fillDemoAccount('FARMER')}
                  className="bg-agri-50 hover:bg-agri-100 text-agri-800 border border-agri-200 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1"
                >
                  <Sprout className="w-3.5 h-3.5" /> Demo Farmer
                </button>
                <button
                  type="button"
                  onClick={() => fillDemoAccount('CUSTOMER')}
                  className="bg-earth-50 hover:bg-earth-100 text-earth-700 border border-earth-200 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1"
                >
                  <ShoppingBag className="w-3.5 h-3.5" /> Demo Customer
                </button>
              </div>
            </div>
          </form>
        )}

        {authMode === 'EMAIL_OTP' && otpStep === 'EMAIL' && (
          <form onSubmit={handleSendLoginOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Registered Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={otpEmail}
                  onChange={(e) => setOtpEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-agri-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-agri-600 hover:bg-agri-700 disabled:bg-slate-300 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-agri-600/20 text-sm flex items-center justify-center gap-2"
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
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Registered Mobile Number
              </label>
              <input
                type="tel"
                required
                maxLength={10}
                placeholder="9876543210"
                value={resetMobile}
                onChange={(e) => setResetMobile(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-agri-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-agri-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Confirm Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-agri-500"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-agri-600 hover:bg-agri-700 text-white font-bold py-3.5 rounded-xl text-sm"
            >
              {loading ? 'Updating...' : 'Reset Password'}
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('PASSWORD')}
              className="w-full text-xs font-bold text-slate-500 hover:text-slate-800"
            >
              Back to Login
            </button>
          </form>
        )}

        <div className="text-center text-xs text-slate-500 pt-2 border-t border-slate-100">
          New to KrishiBazaar?{' '}
          <Link to="/register/farmer" className="font-bold text-agri-700 hover:underline">
            Register as Farmer
          </Link>{' '}
          or{' '}
          <Link to="/register/customer" className="font-bold text-agri-700 hover:underline">
            Register as Customer
          </Link>
        </div>
      </div>
    </div>
  );
}
