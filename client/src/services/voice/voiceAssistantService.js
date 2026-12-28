import api from '../../shared/services/api';
import { parseVoiceCommand } from '../../shared/voice/commandParser';
import { getNavResponseKey, getVoiceMessages } from '../../shared/voice/voiceI18n';

const CONVERSATION_STORAGE_KEY = 'kb_assistant_conversation_id';

export function getOrCreateConversationId() {
  try {
    let existing = localStorage.getItem(CONVERSATION_STORAGE_KEY);
    if (!existing) {
      existing =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `kb-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(CONVERSATION_STORAGE_KEY, existing);
    }
    return existing;
  } catch {
    return `kb-${Date.now()}`;
  }
}

export function resetConversationId() {
  try {
    const next =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `kb-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(CONVERSATION_STORAGE_KEY, next);
    return next;
  } catch {
    return `kb-${Date.now()}`;
  }
}

/** Sends a multilingual command to the Spring Boot assistant endpoint. */
export async function sendAssistantCommand({ message, language = 'en-IN', conversationId }) {
  const convId = conversationId || getOrCreateConversationId();
  try {
    const payload = await api.post('/api/assistant/command', {
      message,
      language,
      conversationId: convId,
    });

    // Unwrap ApiResponse<T> or direct assistant payload
    const data = payload?.data || payload;
    return {
      success: Boolean(data?.success ?? payload?.success ?? true),
      language: data?.language || language,
      response: data?.response || payload?.message || '',
      action: data?.action || 'INFO',
      conversationId: data?.conversationId || convId,
      navigationPath: data?.navigateTo || data?.navigationPath || null,
      data: data?.payload || data?.data || null,
    };
  } catch {
    return createOfflineResult(message, language, convId);
  }
}

function createOfflineResult(message, language, conversationId) {
  const parsed = parseVoiceCommand(message);
  const labels = getVoiceMessages(language);
  let response = labels.offlineFallback;
  let navigationPath = null;
  let action = 'INFO';
  let data = null;

  if (parsed.intent === 'NAVIGATE') {
    navigationPath = parsed.path;
    action = 'NAVIGATE';
    response = labels[getNavResponseKey(parsed.path)] || parsed.spoken || response;
  } else if (parsed.intent === 'NAVIGATE_ROLE') {
    navigationPath = parsed.path;
    action = 'NAVIGATE';
    response = parsed.spoken || response;
  } else if (parsed.intent === 'SEARCH_CROP') {
    const params = new URLSearchParams({ query: parsed.query });
    if (parsed.state) params.set('state', parsed.state);
    navigationPath = `/marketplace?${params.toString()}`;
    action = 'SEARCH';
    response = labels.searching(parsed.query, parsed.state);
  } else if (parsed.intent === 'PRICE_LOOKUP') {
    action = 'PRICE_LOOKUP';
    response = labels.priceErr(parsed.crop);
  } else if (parsed.intent === 'FILL_FIELD') {
    action = 'FILL_FIELD';
    data = { field: parsed.field, value: parsed.value };
    response = labels.fillDone(parsed.field);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('kb-voice-fill', { detail: data }));
    }
  } else if (parsed.intent === 'REGISTRATION_HELP') {
    response =
      parsed.requiredRole === 'FARMER'
        ? labels.navFarmerReg
        : parsed.requiredRole === 'CUSTOMER'
        ? labels.navCustomerReg
        : labels.offlineFallback;
  } else if (parsed.intent === 'ANALYTICS_TOP_DEMAND') {
    navigationPath = '/analytics';
    action = 'NAVIGATE';
    response = labels.navAnalytics;
  } else if (parsed.intent === 'UNKNOWN') {
    response = labels.unknown(message);
  }

  return {
    success: true,
    language,
    response,
    action,
    conversationId,
    navigationPath,
    data,
    offline: true,
  };
}

/** Fetches persisted history for authenticated users. */
export async function fetchAssistantHistory(conversationId) {
  const query = conversationId ? `?conversationId=${encodeURIComponent(conversationId)}` : '';
  const payload = await api.get(`/api/assistant/history${query}`);
  return payload?.data || [];
}
