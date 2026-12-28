import React from 'react';
import { Loader2, AlertCircle, Volume2, Mic } from 'lucide-react';
import { VOICE_STATES } from '../../hooks/useVoiceAssistant';

export default function VoiceStatus({ state, labels, interimTranscript }) {
  const isListening = state === VOICE_STATES.LISTENING;
  const isProcessing = state === VOICE_STATES.PROCESSING;
  const isSpeaking = state === VOICE_STATES.SPEAKING;
  const isError = state === VOICE_STATES.ERROR;

  let tone = 'bg-sand text-forest-800 border-line';
  let icon = <Mic className="w-3.5 h-3.5 text-forest-700" />;
  let text = labels.idle;

  if (isListening) {
    tone = 'bg-terracotta-50 text-terracotta-700 border-terracotta-200';
    icon = (
      <span className="kb-voice-wave text-terracotta-600">
        <span />
        <span />
        <span />
      </span>
    );
    text = interimTranscript ? `“${interimTranscript}”` : labels.listening;
  } else if (isProcessing) {
    tone = 'bg-gold-50 text-forest-900 border-gold-200';
    icon = <Loader2 className="w-3.5 h-3.5 animate-spin text-gold-700" />;
    text = labels.processing;
  } else if (isSpeaking) {
    tone = 'bg-forest-50 text-forest-900 border-forest-200';
    icon = <Volume2 className="w-3.5 h-3.5 text-forest-700" />;
    text = labels.speaking;
  } else if (isError) {
    tone = 'bg-red-50 text-red-700 border-red-200';
    icon = <AlertCircle className="w-3.5 h-3.5 text-red-600" />;
    text = labels.error;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium kb-voice-unicode transition-colors ${tone}`}
    >
      <span className="shrink-0">{icon}</span>
      <span className="truncate">{text}</span>
    </div>
  );
}
