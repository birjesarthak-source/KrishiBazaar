import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

/**
 * Only the public anon key is used in the browser.
 * NEVER expose the Supabase service_role key in frontend code.
 */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'Supabase Auth is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in client/.env and restart the app.'
    );
  }
  return supabase;
}

export function normalizeEmail(email) {
  return (email || '').trim().toLowerCase();
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(email));
}

export function maskEmail(email) {
  const clean = normalizeEmail(email);
  const [local, domain] = clean.split('@');
  if (!local || !domain) return clean;
  if (local.length <= 2) {
    return `${local[0] || '*'}*@${domain}`;
  }
  return `${local[0]}${'*'.repeat(Math.min(local.length - 2, 5))}${local[local.length - 1]}@${domain}`;
}

export function formatSupabaseOtpError(err) {
  const msg = (err?.message || '').toLowerCase();
  if (err?.status === 429 || msg.includes('rate limit') || msg.includes('too many') || msg.includes('security purposes')) {
    return 'Too many OTP requests. Please wait a minute before trying again.';
  }
  if (msg.includes('expired')) {
    return 'This verification code has expired. Please request a new OTP.';
  }
  if (msg.includes('invalid') || msg.includes('token') || msg.includes('otp')) {
    return 'Invalid 6-digit verification code. Please check the code and try again.';
  }
  if (msg.includes('signups not allowed') || msg.includes('user not found')) {
    return 'No verified KrishiBazaar account found for this email. Please register first.';
  }
  return err?.message || 'Unable to complete email verification. Please try again.';
}

/**
 * Step 2 (Registration): Registers a new user with email + password via Supabase Auth.
 * Triggers the Supabase "Confirm Signup" email template containing {{ .Token }} (6-digit OTP).
 */
export async function signUpWithEmailPassword(email, password, metadata = {}) {
  const client = requireSupabase();
  const cleanEmail = normalizeEmail(email);
  if (!isValidEmail(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  if (!password || password.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }

  const { data, error } = await client.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      data: {
        full_name: metadata.fullName || '',
        requested_role: metadata.role || 'CUSTOMER',
      },
    },
  });

  if (error) {
    throw new Error(formatSupabaseOtpError(error));
  }
  if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new Error('An account with this email already exists. Please sign in instead.');
  }
  return { email: cleanEmail, user: data?.user || null, session: data?.session || null };
}

/**
 * Signs in an existing verified user with email + password via Supabase Auth.
 */
export async function signInWithEmailPassword(email, password) {
  const client = requireSupabase();
  const cleanEmail = normalizeEmail(email);
  if (!isValidEmail(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  const { data, error } = await client.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });
  if (error) {
    throw error;
  }
  if (!data?.session?.access_token || !data?.user) {
    throw new Error('Sign in succeeded, but no active session was returned.');
  }
  return data;
}

/**
 * Legacy/fallback passwordless registration helper (kept only for compatibility).
 */
export async function sendRegistrationEmailOtp(email, metadata = {}) {
  const client = requireSupabase();
  const cleanEmail = normalizeEmail(email);
  if (!isValidEmail(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }

  const emailRedirectTo = `${window.location.origin}/login`;
  const { error } = await client.auth.signInWithOtp({
    email: cleanEmail,
    options: {
      shouldCreateUser: true,
      emailRedirectTo,
      data: {
        full_name: metadata.fullName || '',
        requested_role: metadata.role || 'CUSTOMER',
      },
    },
  });

  if (error) {
    throw new Error(formatSupabaseOtpError(error));
  }
  return { email: cleanEmail };
}

/**
 * Login-only Email OTP: uses shouldCreateUser: false so login never accidentally registers new users.
 */
export async function sendLoginEmailOtp(email) {
  const client = requireSupabase();
  const cleanEmail = normalizeEmail(email);
  if (!isValidEmail(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }

  const { error } = await client.auth.signInWithOtp({
    email: cleanEmail,
    options: {
      shouldCreateUser: false,
      emailRedirectTo: `${window.location.origin}/login`,
    },
  });

  if (error) {
    throw new Error(formatSupabaseOtpError(error));
  }
  return { email: cleanEmail };
}

/**
 * Resends a 6-digit Email OTP using Supabase Auth rate limits.
 * Calls resend() first for unconfirmed signup users, then signInWithOtp() for magiclink/OTP flows.
 */
export async function resendEmailOtp(email, mode = 'register') {
  const client = requireSupabase();
  const cleanEmail = normalizeEmail(email);
  if (!isValidEmail(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }

  if (mode === 'register') {
    const { error: resendErr } = await client.auth.resend({
      type: 'signup',
      email: cleanEmail,
    });
    if (resendErr) {
      throw new Error(formatSupabaseOtpError(resendErr));
    }
    return { email: cleanEmail };
  }

  const { error } = await client.auth.signInWithOtp({
    email: cleanEmail,
    options: {
      shouldCreateUser: false,
      emailRedirectTo: `${window.location.origin}/login`,
    },
  });
  if (error) {
    throw new Error(formatSupabaseOtpError(error));
  }
  return { email: cleanEmail };
}

/**
 * Step 4: Verifies the 6-digit Email OTP exclusively through Supabase Auth.
 * For email+password signup verification, pass type='signup'.
 * For passwordless OTP login, pass type='email'.
 */
export async function verifyEmailOtp(email, otp, type = 'signup') {
  const client = requireSupabase();
  const cleanEmail = normalizeEmail(email);
  const cleanOtp = (otp || '').replace(/\D/g, '');

  if (!isValidEmail(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  if (cleanOtp.length !== 6) {
    throw new Error('Please enter the complete 6-digit verification code.');
  }

  const { data, error } = await client.auth.verifyOtp({
    email: cleanEmail,
    token: cleanOtp,
    type,
  });

  if (error) {
    throw new Error(formatSupabaseOtpError(error));
  }
  if (!data?.session?.access_token || !data?.user) {
    throw new Error('Verification succeeded, but no active session was returned. Please try again.');
  }
  return data;
}

export async function getCurrentSupabaseUser() {
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data?.user || null;
}

export async function getCurrentSupabaseAccessToken() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data?.session?.access_token || null;
}

export async function signOutSupabase() {
  if (!supabase) return;
  try {
    await supabase.auth.signOut();
  } catch {
    // Ignore signOut network errors when clearing local state
  }
}
