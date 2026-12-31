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

export function formatSupabaseOtpError(err, context = 'verify') {
  const msg = (err?.message || '').toLowerCase();
  if (err?.status === 429 || msg.includes('rate limit') || msg.includes('too many') || msg.includes('security purposes')) {
    return 'Too many OTP requests. Please wait a minute before trying again.';
  }
  if (msg.includes('signups not allowed') || msg.includes('user not found')) {
    return 'No verified KrishiBazaar account found for this email. Please register first.';
  }
  if (context === 'send') {
    if (msg.includes('email') && msg.includes('invalid')) {
      return 'Please enter a valid registered email address.';
    }
    return err?.message || 'Could not send OTP to this email. Please try again.';
  }
  if (msg.includes('expired')) {
    return 'This verification code has expired. Please request a new OTP.';
  }
  if (msg.includes('invalid') || msg.includes('token') || msg.includes('otp')) {
    return 'Invalid 6-digit verification code. Please check the code and try again.';
  }
  return err?.message || 'Unable to complete email verification. Please try again.';
}

/**
 * Step 2 (Registration): Sends a 6-digit passwordless Email OTP via Supabase Auth.
 * Uses shouldCreateUser: true so new users can register and verify in one step.
 * Never logs OTP values.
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
    throw new Error(formatSupabaseOtpError(error, 'send'));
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
    throw new Error(formatSupabaseOtpError(error, 'send'));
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
    if (!resendErr) {
      return { email: cleanEmail };
    }
    const msg = (resendErr.message || '').toLowerCase();
    // If already confirmed or project uses OTP template for signInWithOtp, fall back cleanly
    if (resendErr.status === 429 || msg.includes('rate limit') || msg.includes('security purposes')) {
      throw new Error(formatSupabaseOtpError(resendErr, 'send'));
    }
  }

  const { error } = await client.auth.signInWithOtp({
    email: cleanEmail,
    options: {
      shouldCreateUser: mode === 'register',
      emailRedirectTo: `${window.location.origin}/login`,
    },
  });
  if (error) {
    throw new Error(formatSupabaseOtpError(error, 'send'));
  }
  return { email: cleanEmail };
}

/**
 * Step 4: Verifies the 6-digit Email OTP exclusively through Supabase Auth.
 * Only Supabase confirmation marks the email as verified.
 */
export async function verifyEmailOtp(email, otp) {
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
    type: 'email',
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

/**
 * Direct REST upload to Supabase Storage with an explicit 20s timeout, avoiding
 * supabase-js Navigator LockManager stalls on stale browser sessions.
 */
async function uploadFileToBucket(bucket, path, file, contentType, cacheControl) {
  requireSupabase();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(`${supabaseUrl}/storage/v1/object/${bucket}/${path}`, {
      method: 'POST',
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
        'Content-Type': contentType,
        'cache-control': `max-age=${cacheControl}`,
        'x-upsert': 'false',
      },
      body: file,
      signal: controller.signal,
    });
    if (!res.ok) {
      let errMsg = `HTTP ${res.status}`;
      try {
        const body = await res.json();
        errMsg = body?.message || body?.error || errMsg;
      } catch {
        // ignore non-JSON body
      }
      throw new Error(errMsg);
    }
    return `${supabaseUrl}/storage/v1/object/public/${bucket}/${path}`;
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('Media upload timed out after 20s. Please try a smaller file or check your connection.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Uploads a crop image or video directly to the permanent public Supabase Storage bucket 'crop-media'.
 * Returns the permanent CDN public URL so uploaded media never disappears on serverless restarts.
 */
export async function uploadCropMediaToStorage(file, folder = 'crops') {
  requireSupabase();
  if (!file) throw new Error('No media file selected.');
  const rawName = (file.name || 'upload.jpg').split('/').pop().split('\\').pop();
  const dot = rawName.lastIndexOf('.');
  const ext = dot >= 0 ? rawName.substring(dot).toLowerCase().replace(/[^a-z0-9.]/g, '') : '.jpg';
  const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.mp4', '.webm', '.mov'].includes(ext) ? ext : '.jpg';
  const randomPart = Math.random().toString(36).slice(2, 10);
  const path = `${folder}/${Date.now()}-${randomPart}${safeExt}`;
  const contentType = file.type || (safeExt === '.mp4' ? 'video/mp4' : 'image/jpeg');

  try {
    return await uploadFileToBucket('crop-media', path, file, contentType, '31536000');
  } catch (err) {
    throw new Error(`Media upload failed: ${err.message}`);
  }
}

/**
 * Uploads a farmer's RTC/Pahani document directly to the Supabase Storage 'rtc-documents' bucket.
 * Supports JPG, JPEG, PNG, and PDF up to 5 MB.
 */
export async function uploadRtcDocumentToStorage(file) {
  requireSupabase();
  if (!file) throw new Error('Please select an RTC document file.');
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('RTC document exceeds the 5 MB size limit.');
  }
  const rawName = (file.name || 'rtc.jpg').split('/').pop().split('\\').pop();
  const dot = rawName.lastIndexOf('.');
  const ext = dot >= 0 ? rawName.substring(dot).toLowerCase().replace(/[^a-z0-9.]/g, '') : '';
  if (!['.jpg', '.jpeg', '.png', '.pdf'].includes(ext)) {
    throw new Error('Unsupported format. Please upload JPG, JPEG, PNG, or PDF.');
  }
  const randomPart = Math.random().toString(36).slice(2, 10);
  const path = `submissions/${Date.now()}-${randomPart}${ext}`;
  const contentType = file.type || (ext === '.pdf' ? 'application/pdf' : 'image/jpeg');

  try {
    return await uploadFileToBucket('rtc-documents', path, file, contentType, '3600');
  } catch (err) {
    throw new Error(`RTC upload failed: ${err.message}`);
  }
}
