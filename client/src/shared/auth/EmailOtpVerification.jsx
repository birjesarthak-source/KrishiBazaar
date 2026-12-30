import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  MailCheck,
  ShieldCheck,
  RefreshCw,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { maskEmail } from '../../supabase/supabaseClient';

const OTP_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 60;
const MAX_RESEND_ATTEMPTS = 5;

/**
 * Reusable modern 6-box Email OTP verification screen.
 * Supports auto-advance, backspace navigation, full paste, 60s resend cooldown,
 * masked email display, invalid/expired error feedback, and verification success state.
 */
export default function EmailOtpVerification({
  email,
  onVerify,
  onResend,
  onBack,
  isSuccess = false,
  successTitle,
  successSubtitle,
}) {
  const { t } = useTranslation();
  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(''));
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(RESEND_COOLDOWN_SECONDS);
  const [resendCount, setResendCount] = useState(0);
  const [shake, setShake] = useState(false);

  const inputRefs = useRef([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (secondsLeft <= 0 || isSuccess) return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft, isSuccess]);

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 420);
  };

  const otpValue = digits.join('');

  const handleDigitChange = (index, rawValue) => {
    setError('');
    setInfoMessage('');
    const cleaned = rawValue.replace(/\D/g, '');

    if (!cleaned) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
      return;
    }

    // Handle multi-character input / mobile autofill
    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, OTP_LENGTH).split('');
      setDigits((prev) => {
        const next = [...prev];
        chars.forEach((ch, offset) => {
          const target = index + offset;
          if (target < OTP_LENGTH) next[target] = ch;
        });
        return next;
      });
      const focusIdx = Math.min(index + chars.length, OTP_LENGTH - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    setDigits((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      return next;
    });

    if (index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        e.preventDefault();
        setDigits((prev) => {
          const next = [...prev];
          next[index - 1] = '';
          return next;
        });
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    const pasted = (e.clipboardData?.getData('text') || '')
      .replace(/\D/g, '')
      .slice(0, OTP_LENGTH);
    if (!pasted) return;

    const next = Array(OTP_LENGTH).fill('');
    pasted.split('').forEach((ch, idx) => {
      next[idx] = ch;
    });
    setDigits(next);

    const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    if (otpValue.length !== OTP_LENGTH) {
      setError('Please enter all 6 digits of your verification code.');
      triggerShake();
      return;
    }

    setVerifying(true);
    try {
      await onVerify(otpValue);
    } catch (err) {
      setError(err.message || 'Invalid or expired verification code.');
      triggerShake();
      setDigits(Array(OTP_LENGTH).fill(''));
      inputRefs.current[0]?.focus();
    } finally {
      setVerifying(false);
    }
  };

  const handleResendClick = async () => {
    if (secondsLeft > 0 || resending) return;
    if (resendCount >= MAX_RESEND_ATTEMPTS) {
      setError('Maximum resend attempts reached. Please wait a few minutes or restart registration.');
      return;
    }

    setError('');
    setInfoMessage('');
    setResending(true);
    try {
      await onResend();
      setDigits(Array(OTP_LENGTH).fill(''));
      setSecondsLeft(RESEND_COOLDOWN_SECONDS);
      setResendCount((prev) => prev + 1);
      setInfoMessage('A fresh 6-digit verification code has been sent to your email.');
      inputRefs.current[0]?.focus();
    } catch (err) {
      setError(err.message || 'Could not resend OTP right now. Please try again shortly.');
    } finally {
      setResending(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="max-w-md mx-auto px-4 py-12">
        <div className="bg-white rounded-3xl border border-emerald-200 p-8 sm:p-10 shadow-xl text-center space-y-5 animate-fade-in">
          <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto ring-8 ring-emerald-50">
            <CheckCircle2 className="w-11 h-11" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-2xl font-black text-slate-900">{successTitle || t('auth.emailVerified')}</h2>
            <p className="text-sm text-slate-600">{successSubtitle || t('auth.settingUpSession')}</p>
          </div>
          <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-4 py-2 rounded-full">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            {t('auth.settingUpSession')}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <div className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-9 shadow-xl space-y-6">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            disabled={verifying || resending}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-agri-700 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {t('auth.changeEmail')}
          </button>
        )}

        <div className="text-center space-y-2.5">
          <div className="w-14 h-14 rounded-2xl bg-agri-100 text-agri-700 flex items-center justify-center mx-auto shadow-sm">
            <MailCheck className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-black text-slate-900">{t('auth.verifyEmailTitle')}</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {t('auth.verifyEmailSubtitle')}
          </p>
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-agri-50 border border-agri-200 text-xs font-extrabold text-agri-800">
            <ShieldCheck className="w-3.5 h-3.5" />
            {maskEmail(email)}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div
            onPaste={handlePaste}
            className={`flex items-center justify-center gap-2 sm:gap-2.5 ${
              shake ? 'animate-pulse' : ''
            }`}
            role="group"
            aria-label="6-digit email verification code"
          >
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={index === 0 ? 'one-time-code' : 'off'}
                maxLength={6}
                value={digit}
                aria-label={`OTP digit ${index + 1}`}
                disabled={verifying}
                onChange={(e) => handleDigitChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onFocus={(e) => e.target.select()}
                className={`w-11 h-13 sm:w-12 sm:h-14 text-center text-xl font-black rounded-xl border-2 transition-all outline-none ${
                  error
                    ? 'border-red-400 bg-red-50/40 text-red-700 focus:border-red-500'
                    : digit
                      ? 'border-agri-600 bg-agri-50/50 text-slate-900 focus:ring-4 focus:ring-agri-100'
                      : 'border-slate-200 bg-slate-50 text-slate-900 focus:border-agri-500 focus:bg-white focus:ring-4 focus:ring-agri-100'
                }`}
              />
            ))}
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 p-3 text-xs font-semibold text-red-700"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {infoMessage && (
            <div className="flex items-start gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{infoMessage}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={verifying || otpValue.length !== OTP_LENGTH}
            className="w-full bg-agri-600 hover:bg-agri-700 disabled:bg-slate-300 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-agri-600/20 text-sm inline-flex items-center justify-center gap-2 transition-all"
          >
            {verifying ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {t('auth.verifying')}
              </>
            ) : (
              t('auth.verifyEmailBtn')
            )}
          </button>
        </form>

        <div className="text-center space-y-2 pt-2 border-t border-slate-100">
          <p className="text-xs text-slate-500">
            {t('auth.didntReceiveCode')}{' '}
            <button
              type="button"
              onClick={handleResendClick}
              disabled={secondsLeft > 0 || resending || resendCount >= MAX_RESEND_ATTEMPTS}
              className="font-extrabold text-agri-700 hover:text-agri-800 disabled:text-slate-400 disabled:cursor-not-allowed inline-flex items-center gap-1 transition-colors"
            >
              <RefreshCw className={`w-3 h-3 ${resending ? 'animate-spin' : ''}`} />
              {resending ? t('auth.sendingCode') : t('auth.resendOtp')}
            </button>
          </p>

          {secondsLeft > 0 && (
            <p className="text-[11px] font-semibold text-slate-400">
              {t('auth.requestNewIn')}{' '}
              <span className="text-agri-700 font-bold tabular-nums">{secondsLeft}s</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
