import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, KeyRound, Sprout, ShoppingBag, ShieldCheck, Smartphone } from 'lucide-react';
import { authService } from '../services/authService';
import { useAuth } from '../hooks/useAuth';
import { KrishiMark } from '../components/KrishiLogo';
import {
  isFirebaseTestOtpMode,
  resetOtpSession,
  sendTestOtp,
  verifyTestOtp,
} from '../../firebase/phoneOtp';

export default function LoginPage({ showToast }) {
  const [searchParams] = useSearchParams();
  const initialRoleHint = searchParams.get('role') || 'FARMER';

  const navigate = useNavigate();
  const { saveSession } = useAuth();

  const [loginMode, setLoginMode] = useState('PASSWORD'); // 'PASSWORD' | 'OTP'
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // OTP sign-in states
  const [otpMobile, setOtpMobile] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [demoOtpHint, setDemoOtpHint] = useState('');

  const [forgotMode, setForgotMode] = useState(false);
  const [resetMobile, setResetMobile] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    return () => {
      resetOtpSession();
    };
  }, []);

  const redirectByRole = (user) => {
    if (user.role === 'ADMIN') {
      navigate('/admin/dashboard');
    } else if (user.role === 'FARMER') {
      navigate('/farmer/dashboard');
    } else {
      navigate('/customer/dashboard');
    }
  };

  const clearOtpLoginState = () => {
    setOtpSent(false);
    setOtpCode('');
    setDemoOtpHint('');
    resetOtpSession();
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authService.login(identifier.trim(), password);
      saveSession(res.data);
      showToast(`Welcome back, ${res.data.user.fullName}!`, 'success');
      redirectByRole(res.data.user);
    } catch (err) {
      showToast(err.message || 'Login failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSendLoginOtp = async () => {
    if (!/^\d{10}$/.test(otpMobile)) {
      showToast('Enter a valid 10-digit mobile number.', 'error');
      return;
    }
    setOtpLoading(true);
    try {
      const otpResult = await sendTestOtp(otpMobile);
      setOtpSent(true);
      setOtpCode('');
      if (otpResult?.mode === 'demo' && otpResult.demoCode) {
        setDemoOtpHint(otpResult.demoCode);
        showToast(`Demo OTP: ${otpResult.demoCode}`, 'success');
      } else {
        setDemoOtpHint('');
        showToast(
          isFirebaseTestOtpMode
            ? 'Test OTP sent. Enter your configured Firebase test code.'
            : 'OTP sent! Enter the 6-digit verification code.',
          'success'
        );
      }
    } catch (err) {
      showToast(err.message || 'Failed to send OTP.', 'error');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleOtpLogin = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otpCode)) {
      showToast('Enter the 6-digit OTP.', 'error');
      return;
    }
    setLoading(true);
    try {
      await verifyTestOtp(otpCode);
      const res = await authService.loginWithOtp(otpMobile);
      saveSession(res.data);
      showToast(`Welcome back, ${res.data.user.fullName}!`, 'success');
      redirectByRole(res.data.user);
    } catch (err) {
      showToast(err.message || 'OTP sign-in failed.', 'error');
    } finally {
      setLoading(false);
    }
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
      setForgotMode(false);
      setIdentifier(resetMobile.trim());
      setPassword('');
    } catch (err) {
      showToast(err.message || 'Password reset failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = (role) => {
    const mobile = role === 'ADMIN' ? '9000000000' : role === 'FARMER' ? '9845012345' : '9123456780';
    const pass = role === 'ADMIN' ? 'admin123' : role === 'FARMER' ? 'farmer123' : 'customer123';
    setIdentifier(mobile);
    setPassword(pass);
    setOtpMobile(mobile);
    clearOtpLoginState();
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white rounded-3xl border border-line p-7 sm:p-9 shadow-editorial space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            {forgotMode ? (
              <div className="w-12 h-12 bg-terracotta-50 border border-terracotta-100 text-terracotta-600 rounded-2xl flex items-center justify-center">
                <KeyRound className="w-6 h-6" />
              </div>
            ) : (
              <KrishiMark className="w-12 h-12" />
            )}
          </div>
          <h2 className="font-display text-3xl font-semibold text-charcoal pt-1">
            {forgotMode ? 'Reset Password' : 'Welcome back'}
          </h2>
          <p className="text-xs text-sage-600">
            {forgotMode
              ? 'Enter your registered mobile number to set a new password'
              : `Sign in to KrishiBazaar (${initialRoleHint === 'CUSTOMER' ? 'Buyer' : 'Farmer & Buyer'} access)`}
          </p>
        </div>

        {!forgotMode ? (
          <div className="space-y-4">
            {/* Password / Mobile OTP mode switch */}
            <div className="grid grid-cols-2 gap-1.5 bg-cream p-1 rounded-full border border-line">
              <button
                type="button"
                onClick={() => {
                  setLoginMode('PASSWORD');
                  clearOtpLoginState();
                }}
                className={`py-2 rounded-full text-xs font-semibold transition-colors ${
                  loginMode === 'PASSWORD'
                    ? 'bg-agri-900 text-ivory shadow-sm'
                    : 'text-sage-700 hover:text-charcoal'
                }`}
              >
                Password
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginMode('OTP');
                  if (/^\d{10}$/.test(identifier.trim())) {
                    setOtpMobile(identifier.trim());
                  }
                }}
                className={`py-2 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  loginMode === 'OTP'
                    ? 'bg-agri-900 text-ivory shadow-sm'
                    : 'text-sage-700 hover:text-charcoal'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" /> Mobile OTP
              </button>
            </div>

            {loginMode === 'PASSWORD' ? (
              <form onSubmit={handleLogin} className="space-y-4">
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
                      onClick={() => setForgotMode(true)}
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
            ) : (
              <form onSubmit={handleOtpLogin} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-sage-600 uppercase tracking-wider mb-1">
                    Registered Mobile Number (10 digits)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      placeholder="9845012345"
                      value={otpMobile}
                      onChange={(e) => {
                        setOtpMobile(e.target.value.replace(/\D/g, '').slice(0, 10));
                        clearOtpLoginState();
                      }}
                      className="min-w-0 flex-1 bg-cream border border-line rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-agri-700"
                    />
                    <button
                      type="button"
                      onClick={handleSendLoginOtp}
                      disabled={otpLoading}
                      className="shrink-0 bg-agri-700 hover:bg-agri-800 disabled:bg-sage-300 text-ivory text-xs font-semibold px-4 rounded-xl transition-colors"
                    >
                      {otpLoading ? 'Sending...' : otpSent ? 'Resend' : 'Send OTP'}
                    </button>
                  </div>
                </div>

                <div id="recaptcha-container"></div>

                {otpSent && (
                  <div className="space-y-2">
                    <label className="block text-[10px] font-bold text-sage-600 uppercase tracking-wider">
                      Enter 6-digit OTP
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      maxLength={6}
                      placeholder="Enter 6-digit OTP"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="w-full bg-cream border border-line rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-agri-700"
                    />
                    {demoOtpHint ? (
                      <p className="text-[11px] text-amber-700 font-semibold">
                        Demo mode (Firebase SMS billing not enabled): enter OTP {demoOtpHint}
                      </p>
                    ) : isFirebaseTestOtpMode ? (
                      <p className="text-[11px] text-sage-500">
                        Development demo: enter your configured Firebase test code.
                      </p>
                    ) : null}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || !otpSent || otpCode.length !== 6}
                  className="w-full bg-agri-900 hover:bg-agri-800 disabled:bg-sage-300 text-ivory font-semibold py-3.5 rounded-full shadow-sm text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  {loading ? 'Verifying & Signing In...' : 'Verify OTP & Sign in'} <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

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
          </div>
        ) : (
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
              onClick={() => setForgotMode(false)}
              className="w-full text-xs font-semibold text-sage-600 hover:text-charcoal"
            >
              Back to Sign in
            </button>
          </form>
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
