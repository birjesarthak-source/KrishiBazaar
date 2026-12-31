import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DEFAULT_VOICE_LANGUAGE, getVoiceLanguage } from '../config/voiceLanguages';
import {
  createSpeechRecognitionSession,
  isSpeechRecognitionSupported,
} from '../services/voice/speechRecognitionService';
import {
  getVoicesForLanguage,
  isSpeechSynthesisSupported,
  isVoiceAiConfigured,
  loadVoicesAsync,
  speakText,
  stopSpeaking,
  unlockSpeechPlayback,
} from '../services/voice/speechSynthesisService';
import {
  getOrCreateConversationId,
  resetConversationId,
  sendAssistantCommand,
} from '../services/voice/voiceAssistantService';
import { rtcService } from '../shared/services/rtcService';
import i18n from '../i18n';

export const VOICE_STATES = {
  IDLE: 'IDLE',
  LISTENING: 'LISTENING',
  PROCESSING: 'PROCESSING',
  SPEAKING: 'SPEAKING',
  ERROR: 'ERROR',
};

const LANG_STORAGE_KEY = 'kb_voice_language';

export function useVoiceAssistant() {
  const navigate = useNavigate();

  const [languageCode, setLanguageCode] = useState(() => {
    try {
      return localStorage.getItem(LANG_STORAGE_KEY) || DEFAULT_VOICE_LANGUAGE;
    } catch {
      return DEFAULT_VOICE_LANGUAGE;
    }
  });
  const [voiceState, setVoiceState] = useState(VOICE_STATES.IDLE);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [messages, setMessages] = useState([]);
  const [errorMessage, setErrorMessage] = useState('');
  const [voiceWarning, setVoiceWarning] = useState('');
  const [availableVoices, setAvailableVoices] = useState([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('');
  const [speechRate, setSpeechRate] = useState(() => getVoiceLanguage(DEFAULT_VOICE_LANGUAGE).speechRate);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [lastCommand, setLastCommand] = useState('');

  const recognitionRef = useRef(null);
  const isMountedRef = useRef(true);
  const conversationIdRef = useRef(getOrCreateConversationId());
  const regFlowRef = useRef({ active: false, role: null, stepIndex: -1 });

  const langConfig = getVoiceLanguage(languageCode);
  const recognitionSupported = isSpeechRecognitionSupported();
  const synthesisSupported = isSpeechSynthesisSupported();
  const neuralTtsAvailable = isVoiceAiConfigured();

  // Load browser voices & refresh whenever language changes
  useEffect(() => {
    let active = true;
    loadVoicesAsync().then(() => {
      if (!active) return;
      const list = getVoicesForLanguage(languageCode);
      setAvailableVoices(list);
      setSelectedVoiceURI((prev) => (list.some((v) => v.voiceURI === prev) ? prev : ''));
      setVoiceWarning('');
    });
    return () => {
      active = false;
    };
  }, [languageCode, neuralTtsAvailable]);

  // Cleanup recognition & TTS on unmount + sync with UI language toggle
  useEffect(() => {
    isMountedRef.current = true;
    const onUiLangChange = (e) => {
      const voiceLang = e.detail?.voiceLang;
      if (voiceLang) setLanguageCode(voiceLang);
    };
    window.addEventListener('kb-language-change', onUiLangChange);
    return () => {
      window.removeEventListener('kb-language-change', onUiLangChange);
      isMountedRef.current = false;
      recognitionRef.current?.abort();
      recognitionRef.current = null;
      unlockSpeechPlayback();
      stopSpeaking();
    };
  }, []);

  const changeLanguage = useCallback((code) => {
    recognitionRef.current?.abort();
    recognitionRef.current = null;
    stopSpeaking();
    setLanguageCode(code);
    setSpeechRate(getVoiceLanguage(code).speechRate);
    setErrorMessage('');
    setInterimTranscript('');
    setVoiceState(VOICE_STATES.IDLE);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, code);
    } catch {
      // Ignore storage error
    }
  }, []);

  const playMessageAudio = useCallback(
    async (text, msgLang = languageCode) => {
      if (!text) return;
      const cfg = getVoiceLanguage(msgLang);
      setVoiceState(VOICE_STATES.SPEAKING);
      setVoiceWarning('');

      const res = await speakText({
        text,
        languageCode: msgLang,
        fallbackLocales: cfg.fallbackLocales,
        preferredVoiceURI: msgLang === languageCode ? selectedVoiceURI : '',
        rate: speechRate,
        preferNeuralForMissingVoice: true,
        onStart: () => {
          if (isMountedRef.current) setVoiceState(VOICE_STATES.SPEAKING);
        },
        onEnd: () => {
          if (isMountedRef.current) setVoiceState(VOICE_STATES.IDLE);
        },
        onError: () => {
          if (isMountedRef.current) setVoiceState(VOICE_STATES.IDLE);
        },
      });

      if (!isMountedRef.current) return;
      if (!res.spoken && res.reason === 'no-voice-installed') {
        setVoiceWarning(cfg.labels.noVoiceInstalled);
        setVoiceState(VOICE_STATES.IDLE);
      } else if (!res.spoken && res.reason === 'autoplay-blocked') {
        setVoiceWarning('Audio autoplay was blocked by your browser. Click the Play button on the reply to listen.');
        setVoiceState(VOICE_STATES.IDLE);
      } else if (!res.spoken && res.reason !== 'cancelled') {
        setVoiceWarning(`Audio playback unavailable (${res.reason || 'unknown'}). Click Play on the reply to retry.`);
        setVoiceState(VOICE_STATES.IDLE);
      }
    },
    [languageCode, selectedVoiceURI, speechRate]
  );

  const handleStopSpeaking = useCallback(() => {
    stopSpeaking();
    setVoiceState((prev) => (prev === VOICE_STATES.SPEAKING ? VOICE_STATES.IDLE : prev));
  }, []);

  const submitCommand = useCallback(
    async (rawText) => {
      const text = (rawText || '').trim();
      if (!text) return;

      recognitionRef.current?.abort();
      recognitionRef.current = null;
      unlockSpeechPlayback();
      stopSpeaking();

      setLastCommand(text);
      setInterimTranscript('');
      setErrorMessage('');
      setVoiceState(VOICE_STATES.PROCESSING);

      const userMsg = {
        id: `u-${Date.now()}`,
        role: 'user',
        text,
        language: languageCode,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);

      try {
        const lower = text.toLowerCase();

        const respondLocal = async (replyText, navPath = null, msgLang = languageCode) => {
          setMessages((prev) => [...prev, {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: replyText,
            language: msgLang,
            navigationPath: navPath,
            timestamp: new Date().toISOString(),
          }]);
          if (navPath) navigate(navPath);
          if (autoSpeak) await playMessageAudio(replyText, msgLang);
          else setVoiceState(VOICE_STATES.IDLE);
        };

        // Check global Sign-In / Language / Navigation escape commands BEFORE consuming input as a registration slot
        const wantsSignInGlobal =
          /\b(sign in|signin|log in|login|otp login|email otp|forgot password|reset password)\b/i.test(lower) ||
          text.includes('ಲಾಗಿನ್') || text.includes('लॉगिन');
        const wantsSwitchLangGlobal =
          lower.includes('kannada') || text.includes('ಕನ್ನಡ') || lower.includes('change language to kn') ||
          (lower.includes('english') && (lower.includes('language') || lower.includes('switch') || lower.includes('change')));
        const wantsEscapeNav =
          /\b(open marketplace|go to marketplace|browse crops|go home|open analytics|open dashboard)\b/i.test(lower);

        if (regFlowRef.current.active && (wantsSignInGlobal || wantsSwitchLangGlobal || wantsEscapeNav)) {
          regFlowRef.current = { active: false, role: null, stepIndex: -1 };
        }

        // 0. Guided Registration step-by-step capture (never asks for password or OTP)
        if (regFlowRef.current.active) {
          if (/\b(cancel|stop|exit|quit)\b/i.test(lower)) {
            regFlowRef.current = { active: false, role: null, stepIndex: -1 };
            await respondLocal('Cancelled guided registration. You can continue filling fields manually.');
            return;
          }

          if (!regFlowRef.current.role) {
            const pickedFarmer = /\b(farmer|kisan|grower)\b/i.test(lower) || text.includes('ರೈತ') || text.includes('किसान');
            const pickedCustomer = /\b(customer|buyer|grahak)\b/i.test(lower) || text.includes('ಗ್ರಾಹಕ') || text.includes('ग्राहक');
            if (pickedFarmer || pickedCustomer) {
              const role = pickedFarmer ? 'FARMER' : 'CUSTOMER';
              regFlowRef.current = { active: true, role, stepIndex: 0 };
              const path = role === 'FARMER' ? '/register/farmer' : '/register/customer';
              const prompt = role === 'FARMER'
                ? 'Great! Opening Farmer registration. Please tell me your full name (or say skip).'
                : 'Great! Opening Customer registration. Please tell me your full name (or say skip).';
              await respondLocal(prompt, path);
              return;
            }
          } else {
            const steps = regFlowRef.current.role === 'FARMER'
              ? [
                  { field: 'name', nextPrompt: 'Please tell me your 10-digit mobile number.' },
                  { field: 'mobile', nextPrompt: 'Please tell me your email address.' },
                  { field: 'email', nextPrompt: 'Which district is your farm in?' },
                  { field: 'district', nextPrompt: 'Please tell me your village name.' },
                  { field: 'village', nextPrompt: 'Please tell me your farm address.' },
                  { field: 'address', nextPrompt: null },
                ]
              : [
                  { field: 'name', nextPrompt: 'Please tell me your 10-digit mobile number.' },
                  { field: 'mobile', nextPrompt: 'Please tell me your email address.' },
                  { field: 'email', nextPrompt: 'Which district are you in?' },
                  { field: 'district', nextPrompt: 'Please tell me your delivery address.' },
                  { field: 'address', nextPrompt: null },
                ];
            const idx = regFlowRef.current.stepIndex;
            const currentStep = steps[idx];
            if (currentStep) {
              const isSkip = /^\s*(skip|next)\s*$/i.test(lower);
              if (!isSkip) {
                const cleaned = text.replace(/^(my\s+\w+\s+is|i\s+am|call\s+me)\s+/i, '').trim();
                window.dispatchEvent(new CustomEvent('kb-voice-fill', {
                  detail: { field: currentStep.field, value: cleaned },
                }));
              }
              if (currentStep.nextPrompt) {
                regFlowRef.current.stepIndex = idx + 1;
                await respondLocal(currentStep.nextPrompt);
                return;
              }
              regFlowRef.current = { active: false, role: null, stepIndex: -1 };
              await respondLocal('Profile details are filled! Please review your details, enter your password securely, and click Send OTP / Register.');
              return;
            }
          }
        }

        // Start guided registration on related keywords
        const wantsRegister =
          (/\b(register|registration|signup|sign up|create account|new account|enroll|onboard)\b/i.test(lower) ||
            text.includes('ನೋಂದಣಿ') || text.includes('पंजीकरण')) &&
          !lower.includes('login') && !lower.includes('sign in');
        if (wantsRegister) {
          const isFarmer = /\b(farmer|kisan|grower)\b/i.test(lower) || text.includes('ರೈತ') || text.includes('किसान');
          const isCustomer = /\b(customer|buyer|grahak)\b/i.test(lower) || text.includes('ಗ್ರಾಹಕ') || text.includes('ग्राहक');
          if (isFarmer) {
            regFlowRef.current = { active: true, role: 'FARMER', stepIndex: 0 };
            await respondLocal('Opening Farmer registration. What is your full name?', '/register/farmer');
          } else if (isCustomer) {
            regFlowRef.current = { active: true, role: 'CUSTOMER', stepIndex: 0 };
            await respondLocal('Opening Customer registration. What is your full name?', '/register/customer');
          } else {
            regFlowRef.current = { active: true, role: null, stepIndex: -1 };
            await respondLocal('Sure! Would you like to register as a Farmer or a Customer?');
          }
          return;
        }

        // Assisted Sign In / Login (supports OTP mode, Password mode, Forgot password)
        if (wantsSignInGlobal) {
          const mode = lower.includes('otp') ? 'EMAIL_OTP'
            : (lower.includes('forgot') || lower.includes('reset')) ? 'FORGOT'
            : 'PASSWORD';
          navigate(`/login?mode=${mode}`);
          setTimeout(() => {
            window.dispatchEvent(new CustomEvent('kb-voice-auth-mode', { detail: { mode } }));
          }, 80);
          const reply = mode === 'EMAIL_OTP'
            ? 'Opening Sign In with Email OTP. You can say "my email is ..." and then verify the 6-digit OTP code securely.'
            : mode === 'FORGOT'
            ? 'Opening Password Reset. Say your registered mobile number or enter your new password on the screen.'
            : 'Opening Sign In. You can say "my mobile is ..." or "switch to Email OTP", then enter your password securely.';
          await respondLocal(reply);
          return;
        }

        // 1. Bilingual app + voice language switching command
        if (
          lower.includes('kannada') ||
          text.includes('ಕನ್ನಡ') ||
          lower.includes('change language to kn')
        ) {
          changeLanguage('kn-IN');
          await i18n.changeLanguage('kn');
          try { localStorage.setItem('kb_lang', 'kn'); } catch {}
          const reply = 'ಭಾಷೆಯನ್ನು ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಲಾಗಿದೆ.';
          setMessages((prev) => [...prev, {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: reply,
            language: 'kn-IN',
            timestamp: new Date().toISOString(),
          }]);
          if (autoSpeak) await playMessageAudio(reply, 'kn-IN');
          else setVoiceState(VOICE_STATES.IDLE);
          return;
        }

        if (lower.includes('english') && (lower.includes('language') || lower.includes('switch') || lower.includes('change'))) {
          changeLanguage('en-IN');
          await i18n.changeLanguage('en');
          try { localStorage.setItem('kb_lang', 'en'); } catch {}
          const reply = 'Language switched to English.';
          setMessages((prev) => [...prev, {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: reply,
            language: 'en-IN',
            timestamp: new Date().toISOString(),
          }]);
          if (autoSpeak) await playMessageAudio(reply, 'en-IN');
          else setVoiceState(VOICE_STATES.IDLE);
          return;
        }

        // 2. RTC Verification navigation & live status readout
        if (lower.includes('rtc') || lower.includes('pahani') || text.includes('ಪಹಣಿ') || lower.includes('land verification')) {
          let reply = languageCode === 'kn-IN'
            ? 'RTC ದಾಖಲೆ ಪರಿಶೀಲನೆ ಪುಟವನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇನೆ.'
            : 'Opening RTC land document verification.';
          try {
            const rtcRes = await rtcService.getMyStatus();
            const latest = rtcRes?.data?.latestApplication;
            if (latest) {
              if (latest.status === 'REJECTED') {
                reply = languageCode === 'kn-IN'
                  ? `ನಿಮ್ಮ RTC ದಾಖಲೆ ತಿರಸ್ಕರಿಸಲಾಗಿದೆ. ಕಾರಣ: ${latest.rejectionReason || latest.adminComments}. ದಯವಿಟ್ಟು ಸ್ಪಷ್ಟ ದಾಖಲೆಯನ್ನು ಮರು-ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.`
                  : `Your RTC document was rejected because: ${latest.rejectionReason || latest.adminComments}. Please upload a clearer document.`;
              } else if (latest.status === 'APPROVED' || latest.status === 'VERIFIED') {
                reply = languageCode === 'kn-IN'
                  ? 'ನಿಮ್ಮ RTC ದಾಖಲೆ ಅನುಮೋದಿಸಲಾಗಿದೆ.'
                  : 'Your RTC land document is verified and approved.';
              } else {
                reply = languageCode === 'kn-IN'
                  ? 'ನಿಮ್ಮ RTC ದಾಖಲೆ ಸಲ್ಲಿಕೆಯಾಗಿದೆ ಮತ್ತು ನಿರ್ವಾಹಕರ ಪರಿಶೀಲನೆಗೆ ಕಾಯುತ್ತಿದೆ.'
                  : 'Your RTC document is submitted and waiting for admin verification.';
              }
            }
          } catch {
            // Fall back to navigating directly
          }
          setMessages((prev) => [...prev, {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: reply,
            language: languageCode,
            navigationPath: '/farmer/rtc-verification',
            timestamp: new Date().toISOString(),
          }]);
          navigate('/farmer/rtc-verification');
          if (autoSpeak) await playMessageAudio(reply, languageCode);
          else setVoiceState(VOICE_STATES.IDLE);
          return;
        }

        const result = await sendAssistantCommand({
          message: text,
          language: languageCode,
          conversationId: conversationIdRef.current,
        });

        if (!isMountedRef.current) return;
        conversationIdRef.current = result.conversationId || conversationIdRef.current;

        if (result.action === 'FILL_FIELD' && result.data?.field && result.data?.value) {
          window.dispatchEvent(new CustomEvent('kb-voice-fill', {
            detail: { field: result.data.field, value: result.data.value },
          }));
        }

        const botMsg = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: result.response,
          language: result.language || languageCode,
          action: result.action,
          navigationPath: result.navigationPath,
          timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, botMsg]);

        if (result.navigationPath && result.navigationPath.startsWith('/')) {
          navigate(result.navigationPath);
        }

        if (autoSpeak && result.response) {
          await playMessageAudio(result.response, result.language || languageCode);
        } else {
          setVoiceState(VOICE_STATES.IDLE);
        }

        if (result.offline) {
          setVoiceWarning(
            'Offline voice assistant is active. Live backend data is unavailable; basic navigation and guidance still work.'
          );
        }
      } catch (err) {
        if (!isMountedRef.current) return;
        setErrorMessage(err?.message || langConfig.labels.networkError);
        setVoiceState(VOICE_STATES.ERROR);
      }
    },
    [autoSpeak, changeLanguage, langConfig.labels.networkError, languageCode, navigate, playMessageAudio]
  );

  const startListening = useCallback(() => {
    // Prevent multiple concurrent mic sessions
    if (voiceState === VOICE_STATES.LISTENING) {
      recognitionRef.current?.stop();
      return;
    }

    unlockSpeechPlayback();
    stopSpeaking();
    setErrorMessage('');
    setInterimTranscript('');

    if (!recognitionSupported) {
      setErrorMessage(langConfig.labels.unsupportedBrowser);
      setVoiceState(VOICE_STATES.ERROR);
      return;
    }

    recognitionRef.current?.abort();
    const session = createSpeechRecognitionSession({
      language: languageCode,
      onInterim: (text) => {
        if (isMountedRef.current) setInterimTranscript(text);
      },
      onResult: (finalText) => {
        if (!isMountedRef.current) return;
        setInterimTranscript('');
        recognitionRef.current = null;
        submitCommand(finalText);
      },
      onError: ({ code }) => {
        if (!isMountedRef.current) return;
        recognitionRef.current = null;
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setErrorMessage(langConfig.labels.micPermissionDenied);
          setVoiceState(VOICE_STATES.ERROR);
        } else if (code === 'no-speech' || code === 'aborted') {
          setInterimTranscript('');
          setVoiceState(VOICE_STATES.IDLE);
        } else if (code === 'language-not-supported') {
          setErrorMessage(langConfig.labels.unsupportedBrowser);
          setVoiceState(VOICE_STATES.ERROR);
        } else {
          setErrorMessage(langConfig.labels.error);
          setVoiceState(VOICE_STATES.ERROR);
        }
      },
      onEnd: (finalized) => {
        if (!isMountedRef.current) return;
        recognitionRef.current = null;
        if (!finalized) {
          setInterimTranscript('');
          setVoiceState((prev) => (prev === VOICE_STATES.LISTENING ? VOICE_STATES.IDLE : prev));
        }
      },
    });

    if (!session) {
      setErrorMessage(langConfig.labels.unsupportedBrowser);
      setVoiceState(VOICE_STATES.ERROR);
      return;
    }

    try {
      recognitionRef.current = session;
      setVoiceState(VOICE_STATES.LISTENING);
      session.start();
    } catch {
      recognitionRef.current = null;
      setErrorMessage(langConfig.labels.micPermissionDenied);
      setVoiceState(VOICE_STATES.ERROR);
    }
  }, [langConfig.labels, languageCode, recognitionSupported, submitCommand, voiceState]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setInterimTranscript('');
    setVoiceState((prev) => (prev === VOICE_STATES.LISTENING ? VOICE_STATES.IDLE : prev));
  }, []);

  const retryLastCommand = useCallback(() => {
    if (lastCommand) submitCommand(lastCommand);
  }, [lastCommand, submitCommand]);

  const clearConversation = useCallback(() => {
    stopSpeaking();
    recognitionRef.current?.abort();
    recognitionRef.current = null;
    regFlowRef.current = { active: false, role: null, stepIndex: -1 };
    conversationIdRef.current = resetConversationId();
    setMessages([]);
    setErrorMessage('');
    setInterimTranscript('');
    setLastCommand('');
    setVoiceState(VOICE_STATES.IDLE);
  }, []);

  return {
    languageCode,
    langConfig,
    voiceState,
    interimTranscript,
    messages,
    errorMessage,
    voiceWarning,
    availableVoices,
    selectedVoiceURI,
    setSelectedVoiceURI,
    speechRate,
    setSpeechRate,
    autoSpeak,
    setAutoSpeak,
    lastCommand,
    recognitionSupported,
    synthesisSupported,
    neuralTtsAvailable,
    changeLanguage,
    startListening,
    stopListening,
    submitCommand,
    playMessageAudio,
    stopSpeaking: handleStopSpeaking,
    retryLastCommand,
    clearConversation,
  };
}
