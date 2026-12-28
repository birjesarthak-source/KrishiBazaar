/**
 * Speech recognition abstraction over Web Speech API (SpeechRecognition).
 * Designed so self-hosted faster-whisper (voice-ai-service) can replace this later
 * without changing UI components.
 */
export function isSpeechRecognitionSupported() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function createSpeechRecognitionSession({
  language = 'en-IN',
  onInterim,
  onResult,
  onError,
  onEnd,
}) {
  if (!isSpeechRecognitionSupported()) {
    onError?.({ code: 'not-supported', message: 'Speech recognition is unsupported in this browser.' });
    return null;
  }

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const recognition = new SpeechRecognition();
  recognition.lang = language;
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  let finalized = false;

  recognition.onresult = (event) => {
    let interimText = '';
    let finalText = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const chunk = event.results[i][0]?.transcript || '';
      if (event.results[i].isFinal) finalText += chunk;
      else interimText += chunk;
    }
    if (interimText.trim()) onInterim?.(interimText.trim());
    if (finalText.trim()) {
      finalized = true;
      onResult?.(finalText.trim());
    }
  };

  recognition.onerror = (event) => {
    onError?.({ code: event.error || 'unknown', message: event.message || event.error });
  };

  recognition.onend = () => {
    onEnd?.(finalized);
  };

  return {
    start() {
      recognition.start();
    },
    stop() {
      try {
        recognition.stop();
      } catch {
        // Ignore already-stopped recognition instance
      }
    },
    abort() {
      try {
        recognition.abort();
      } catch {
        // Ignore abort race condition
      }
    },
  };
}
