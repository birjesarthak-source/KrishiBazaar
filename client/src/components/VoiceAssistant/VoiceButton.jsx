import React from 'react';
import { Mic, MicOff, Square } from 'lucide-react';
import { VOICE_STATES } from '../../hooks/useVoiceAssistant';

export default function VoiceButton({
  state,
  onToggleListen,
  onStopSpeaking,
  disabled,
  size = 'md',
}) {
  const isListening = state === VOICE_STATES.LISTENING;
  const isSpeaking = state === VOICE_STATES.SPEAKING;

  const dims = size === 'lg' ? 'w-14 h-14' : 'w-11 h-11';

  if (isSpeaking) {
    return (
      <button
        type="button"
        onClick={onStopSpeaking}
        title="Stop speaking"
        aria-label="Stop speaking"
        className={`${dims} rounded-2xl bg-charcoal text-ivory flex items-center justify-center shadow-md hover:bg-forest-900 transition-all shrink-0`}
      >
        <Square className="w-4 h-4 fill-current" />
      </button>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onToggleListen}
      title={isListening ? 'Stop listening' : 'Start speaking'}
      aria-label={isListening ? 'Stop listening' : 'Start speaking'}
      className={`${dims} rounded-2xl flex items-center justify-center shadow-md transition-all shrink-0 disabled:opacity-50 ${
        isListening
          ? 'bg-terracotta-500 text-ivory kb-voice-listening hover:bg-terracotta-600'
          : 'bg-forest-900 text-ivory hover:bg-forest-800'
      }`}
    >
      {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
    </button>
  );
}
