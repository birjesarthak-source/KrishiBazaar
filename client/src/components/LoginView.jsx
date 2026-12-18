import React, { useState } from 'react';
import { Lock, ArrowRight, Check, Sprout, ShoppingBag, Sparkles } from 'lucide-react';
import { apiRequest } from '../api';

export default function LoginView({ initialRole = 'customer', onLoginSuccess, showToast }) {
  const [role, setRole] = useState(initialRole);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [otpStep, setOtpStep] = useState(false);
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSendOtp = async (e) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '');
    if (digits.length !== 10) {
      showToast('Please enter a valid 10-digit mobile number.', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await apiRequest('/api/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ phone: digits, role }),
      });
      setOtpStep(true);
      showToast(res.message || 'OTP sent! Demo OTP is 1234.', 'info');
    } catch (err) {
      showToast(err.message || 'Failed to send OTP.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '');
    setLoading(true);
    try {
      const res = await apiRequest('/api/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({
          phone: digits,
          otp: otp.trim(),
          role,
          name: name.trim() || (role === 'farmer' ? 'Rameshwar Patel' : 'Rahul Sharma'),
        }),
      });
      showToast(`Welcome, ${res.user.name}!`, 'success');
      onLoginSuccess(res.user);
    } catch (err) {
      showToast(err.message || 'Invalid OTP. Please enter 1234.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoFarmer = () => {
    setRole('farmer');
    setName('Rameshwar Patel');
    setPhone('9876543210');
  };

  return (
    <div className="max-w-md mx-auto px-4 py-10 sm:py-14">
      <div className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-8 shadow-2xl space-y-6">
        <div className="text-center">
          <div className="w-14 h-14 bg-agri-100 text-agri-700 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-inner">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-black text-slate-900">KrishiBazaar Portal</h2>
          <p className="text-xs text-slate-500 mt-1">
            Sign in or register instantly with your 10-digit mobile number
          </p>
        </div>

        {/* Role Toggle */}
        <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-100 rounded-2xl">
          <button
            type="button"
            onClick={() => setRole('customer')}
            className={`py-2.5 text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-2 ${
              role === 'customer' ? 'bg-white text-agri-700 shadow-sm' : 'text-slate-600'
            }`}
          >
            <ShoppingBag className="w-4 h-4" /> Buyer
          </button>
          <button
            type="button"
            onClick={() => setRole('farmer')}
            className={`py-2.5 text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-2 ${
              role === 'farmer' ? 'bg-white text-agri-700 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Sprout className="w-4 h-4" /> Farmer
          </button>
        </div>

        {!otpStep ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                placeholder={role === 'farmer' ? 'Rameshwar Patel' : 'Rahul Sharma'}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-agri-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Mobile Number
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                  +91
                </span>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  placeholder="9876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-12 pr-4 py-3 text-sm focus:outline-none focus:border-agri-500 font-bold tracking-wide"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-agri-600 hover:bg-agri-700 disabled:bg-slate-300 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-agri-600/20 transition-all text-sm flex items-center justify-center gap-2"
            >
              {loading ? 'Sending OTP...' : 'Send OTP'}
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={fillDemoFarmer}
              className="w-full bg-agri-50 hover:bg-agri-100 text-agri-800 border border-agri-200/80 font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" /> Quick-Fill Demo Verified Farmer
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="bg-agri-50 p-4 rounded-2xl border border-agri-200/70 text-center space-y-2">
              <p className="text-xs text-agri-900 font-semibold">OTP sent to +91 {phone}</p>
              <button
                type="button"
                onClick={() => setOtp('1234')}
                className="text-xs font-extrabold text-agri-700 bg-white border border-agri-200 px-3 py-1 rounded-lg shadow-sm hover:bg-agri-100 transition-colors"
              >
                Tap to Fill Demo OTP: 1234
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Enter 4-Digit OTP
              </label>
              <input
                type="text"
                required
                maxLength={4}
                placeholder="1234"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-center text-2xl font-black tracking-[0.4em] focus:outline-none focus:border-agri-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-agri-600 hover:bg-agri-700 disabled:bg-slate-300 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-agri-600/20 transition-all text-sm flex items-center justify-center gap-2"
            >
              {loading ? 'Verifying...' : 'Verify & Continue'}
              <Check className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setOtpStep(false);
                setOtp('');
              }}
              className="w-full text-xs text-slate-500 font-semibold hover:text-slate-800 pt-1"
            >
              Change mobile number
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
