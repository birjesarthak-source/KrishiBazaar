/**
 * Speech synthesis abstraction combining:
 * 1. Browser Web Speech API (SpeechSynthesis) hardened against Chromium mid-sentence stalls
 *    (module-level utterance retention, 80ms cancel settle, 160-char chunking, 9s keep-alive).
 * 2. Optional self-hosted neural TTS fallback (voice-ai-service via edge-tts) for languages
 *    without installed OS voices such as Kannada (kn-IN).
 */

const VOICE_AI_BASE = (
  import.meta.env.VITE_VOICE_AI_URL ||
  (import.meta.env.DEV
    ? 'http://127.0.0.1:8090'
    : 'https://krishibazaar-voice-ai.onrender.com')
).replace(/\/$/, '');

let activeUtterance = null;
let keepAliveTimer = null;
let activeAudio = null;
let activeAudioUrl = null;
let cancelEpoch = 0;

export function isSpeechSynthesisSupported() {
  if (typeof window === 'undefined') return false;
  return 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function isVoiceAiConfigured() {
  return Boolean(VOICE_AI_BASE);
}

export function getAvailableVoices() {
  if (!isSpeechSynthesisSupported()) return [];
  return window.speechSynthesis.getVoices() || [];
}

export function loadVoicesAsync(timeoutMs = 1500) {
  if (!isSpeechSynthesisSupported()) return Promise.resolve([]);
  const existing = window.speechSynthesis.getVoices();
  if (existing.length > 0) return Promise.resolve(existing);

  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.speechSynthesis.removeEventListener?.('voiceschanged', finish);
      resolve(window.speechSynthesis.getVoices() || []);
    };
    window.speechSynthesis.addEventListener?.('voiceschanged', finish);
    // Calling getVoices() triggers lazy loading in Chromium
    try {
      window.speechSynthesis.getVoices();
    } catch {
      // Ignore
    }
    setTimeout(finish, timeoutMs);
  });
}

/** Prime browser speech/audio inside a user gesture to prevent autoplay blocking. */
export function unlockSpeechPlayback() {
  if (!isSpeechSynthesisSupported()) return;
  try {
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  } catch {
    // Ignore
  }
}

/** Picks the highest-quality browser voice for a requested locale (strict match for hi/kn). */
export function selectBestVoice(languageCode, fallbackLocales = [], preferredVoiceURI = '') {
  const voices = getAvailableVoices();
  if (!voices.length) return null;

  if (preferredVoiceURI) {
    const manual = voices.find((v) => v.voiceURI === preferredVoiceURI);
    if (manual) return manual;
  }

  const targetLang = (languageCode || 'en-IN').toLowerCase();
  const baseLang = targetLang.split('-')[0];
  const candidates = voices.filter((v) => {
    const vl = (v.lang || '').toLowerCase();
    if (vl === targetLang || vl.startsWith(baseLang + '-') || vl === baseLang) return true;
    return fallbackLocales.some((fb) => vl === fb.toLowerCase() || vl.startsWith(fb.toLowerCase().split('-')[0] + '-'));
  });

  if (!candidates.length) return null;

  const score = (v) => {
    const vl = (v.lang || '').toLowerCase();
    const name = (v.name || '').toLowerCase();
    let s = 0;
    if (vl === targetLang) s += 50;
    else if (vl.startsWith(baseLang + '-')) s += 30;
    if (name.includes('google') && !name.includes('network')) s += 15;
    if (name.includes('natural') || name.includes('neural') || name.includes('online')) s += 20;
    if (name.includes('neerja') || name.includes('prabhat') || name.includes('heera') || name.includes('ravi')) s += 25;
    if (name.includes('swara') || name.includes('madhur') || name.includes('sapna') || name.includes('gagan')) s += 25;
    if (v.localService) s += 12; // Prefer reliable offline voices to avoid Chrome cloud stalls
    return s;
  };

  return [...candidates].sort((a, b) => score(b) - score(a))[0];
}

export function getVoicesForLanguage(languageCode) {
  const voices = getAvailableVoices();
  const base = (languageCode || 'en-IN').toLowerCase().split('-')[0];
  return voices.filter((v) => {
    const vl = (v.lang || '').toLowerCase();
    return vl === languageCode.toLowerCase() || vl.startsWith(base + '-') || vl === base;
  });
}

export function hasVoiceForLanguage(languageCode) {
  return getVoicesForLanguage(languageCode).length > 0;
}

/** Normalizes symbols & abbreviations so voices pronounce prices naturally without stuttering. */
export function normalizeTextForSpeech(text, languageCode = 'en-IN') {
  if (!text) return '';
  let out = String(text)
    .replace(/[*_`#>]+/g, ' ')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/APMC/g, 'A P M C')
    .replace(/ET0/g, 'E T zero')
    .replace(/IQR/g, 'I Q R')
    .replace(/₹\s*(\d+(?:\.\d+)?)\s*\/\s*kg/gi, languageCode === 'hi-IN' ? '$1 रुपये प्रति किलो' : languageCode === 'kn-IN' ? '$1 ರೂಪಾಯಿ ಪ್ರತಿ ಕೆಜಿ' : '$1 rupees per kg')
    .replace(/₹\s*(\d+(?:\.\d+)?)\s*\/\s*(quintal|qtl)/gi, languageCode === 'hi-IN' ? '$1 रुपये प्रति क्विंटल' : languageCode === 'kn-IN' ? '$1 ರೂಪಾಯಿ ಪ್ರತಿ ಕ್ವಿಂಟಲ್' : '$1 rupees per quintal')
    .replace(/₹\s*(\d+(?:\.\d+)?)/g, languageCode === 'hi-IN' ? '$1 रुपये' : languageCode === 'kn-IN' ? '$1 ರೂಪಾಯಿ' : '$1 rupees')
    .replace(/\b(\d+)\.00\b/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  return out;
}

function splitIntoChunks(text, maxLen = 160) {
  if (text.length <= maxLen) return [text];
  const sentences = text.split(/(?<=[.!?।|])\s+/);
  const chunks = [];
  let buf = '';
  for (const s of sentences) {
    if (!s) continue;
    if ((buf + ' ' + s).trim().length <= maxLen) {
      buf = (buf + ' ' + s).trim();
    } else {
      if (buf) chunks.push(buf);
      if (s.length <= maxLen) {
        buf = s;
      } else {
        const words = s.split(/\s+/);
        let part = '';
        for (const w of words) {
          if ((part + ' ' + w).trim().length <= maxLen) {
            part = (part + ' ' + w).trim();
          } else {
            if (part) chunks.push(part);
            part = w;
          }
        }
        buf = part;
      }
    }
  }
  if (buf) chunks.push(buf);
  return chunks.length ? chunks : [text];
}

function clearTimers() {
  if (keepAliveTimer) {
    clearInterval(keepAliveTimer);
    keepAliveTimer = null;
  }
}

export function stopSpeaking() {
  cancelEpoch += 1;
  clearTimers();
  activeUtterance = null;

  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.src = '';
    } catch {
      // Ignore audio teardown race
    }
    activeAudio = null;
  }
  if (activeAudioUrl) {
    try {
      URL.revokeObjectURL(activeAudioUrl);
    } catch {
      // Ignore revoke error
    }
    activeAudioUrl = null;
  }

  if (isSpeechSynthesisSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancel error
    }
  }
}

/** Optional neural TTS call to voice-ai-service (edge-tts default: Sapna/Neerja/Swara). */
export async function speakWithVoiceAiService({
  text,
  languageCode = 'kn-IN',
  rate = 0.94,
  onStart,
  onEnd,
  onError,
}) {
  if (!VOICE_AI_BASE) {
    return { played: false, reason: 'voice-ai-not-configured' };
  }

  stopSpeaking();
  const epoch = cancelEpoch;
  const cleanText = normalizeTextForSpeech(text, languageCode);
  const ratePct = Math.round((rate - 1) * 100);
  const rateStr = `${ratePct >= 0 ? '+' : ''}${ratePct}%`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(`${VOICE_AI_BASE}/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        text: cleanText,
        language: languageCode,
        rate: rateStr,
      }),
    });

    if (!res.ok) {
      throw new Error(`TTS service returned ${res.status}`);
    }

    const blob = await res.blob();
    if (epoch !== cancelEpoch) return { played: false, reason: 'cancelled' };

    const url = URL.createObjectURL(blob);
    activeAudioUrl = url;
    const audio = new Audio(url);
    activeAudio = audio;

    return await new Promise((resolve) => {
      audio.onplay = () => onStart?.();
      audio.onended = () => {
        if (epoch === cancelEpoch) {
          stopSpeaking();
          onEnd?.();
        }
        resolve({ played: true, provider: 'voice-ai-service' });
      };
      audio.onerror = (err) => {
        if (epoch === cancelEpoch) {
          stopSpeaking();
          onError?.(err);
        }
        resolve({ played: false, reason: 'audio-playback-failed' });
      };
      audio.play().catch((err) => {
        if (epoch === cancelEpoch) {
          stopSpeaking();
          onError?.(err);
        }
        resolve({ played: false, reason: 'autoplay-blocked' });
      });
    });
  } catch (err) {
    return { played: false, reason: err?.message || 'voice-ai-unreachable' };
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function speakText({
  text,
  languageCode = 'en-IN',
  fallbackLocales = [],
  preferredVoiceURI = '',
  rate = 0.94,
  preferNeuralForMissingVoice = true,
  onStart,
  onEnd,
  onError,
}) {
  const cleanText = normalizeTextForSpeech(text, languageCode);
  if (!cleanText) {
    onEnd?.();
    return { spoken: false, reason: 'empty' };
  }

  // Prefer free neural edge-tts service whenever configured so EN/HI/KN all get reliable natural audio
  // (especially Kannada/Hindi where Windows/Chrome frequently lack installed OS voices).
  if (preferNeuralForMissingVoice && VOICE_AI_BASE) {
    const aiRes = await speakWithVoiceAiService({
      text: cleanText,
      languageCode,
      rate,
      onStart,
      onEnd,
      onError,
    });
    if (aiRes.played) return { spoken: true, provider: 'voice-ai-service' };
    if (aiRes.reason === 'cancelled') return { spoken: false, reason: 'cancelled' };
  }

  if (!isSpeechSynthesisSupported()) {
    return { spoken: false, reason: 'no-voice-installed' };
  }

  // Ensure Chromium/Edge voices have finished loading before selecting one.
  await loadVoicesAsync(1200);
  const matchedVoice = selectBestVoice(languageCode, fallbackLocales, preferredVoiceURI);

  stopSpeaking();
  const epoch = cancelEpoch;
  const chunks = splitIntoChunks(cleanText, 160);

  // Brief settle after cancel() prevents Chromium from silently dropping the next utterance
  await new Promise((r) => setTimeout(r, 80));
  if (epoch !== cancelEpoch) return { spoken: false, reason: 'cancelled' };

  const synth = window.speechSynthesis;
  try {
    if (synth.paused) synth.resume();
  } catch {
    // Ignore
  }
  let started = false;

  // Chromium pauses long online utterances after ~14s unless nudged
  keepAliveTimer = setInterval(() => {
    try {
      if (synth.speaking && !synth.paused && matchedVoice && !matchedVoice.localService) {
        synth.pause();
        synth.resume();
      }
    } catch {
      // Ignore keep-alive error
    }
  }, 9000);

  return new Promise((resolve) => {
    const speakChunk = (index) => {
      if (epoch !== cancelEpoch) {
        clearTimers();
        resolve({ spoken: false, reason: 'cancelled' });
        return;
      }
      if (index >= chunks.length) {
        clearTimers();
        activeUtterance = null;
        onEnd?.();
        resolve({ spoken: true, provider: 'browser', voiceName: matchedVoice?.name });
        return;
      }

      const utterance = new SpeechSynthesisUtterance(chunks[index]);
      utterance.lang = matchedVoice?.lang || languageCode;
      if (matchedVoice) utterance.voice = matchedVoice;
      utterance.rate = Math.max(0.7, Math.min(1.4, rate));
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      // Keep strong reference to avoid GC killing onend mid-sentence in Chrome
      activeUtterance = utterance;

      utterance.onstart = () => {
        if (!started) {
          started = true;
          onStart?.();
        }
      };
      utterance.onend = () => {
        if (epoch !== cancelEpoch) return;
        speakChunk(index + 1);
      };
      utterance.onerror = (event) => {
        if (epoch !== cancelEpoch) return;
        clearTimers();
        activeUtterance = null;
        if (event?.error === 'interrupted' || event?.error === 'canceled') {
          resolve({ spoken: false, reason: 'cancelled' });
          return;
        }
        onError?.(event);
        resolve({ spoken: false, reason: event?.error || 'synthesis-error' });
      };

      try {
        synth.speak(utterance);
      } catch (err) {
        clearTimers();
        activeUtterance = null;
        onError?.(err);
        resolve({ spoken: false, reason: 'speak-threw' });
      }
    };

    speakChunk(0);
  });
}
