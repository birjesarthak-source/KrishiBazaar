import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  X,
  Send,
  Settings2,
  Trash2,
  RotateCcw,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { VOICE_LANGUAGES } from '../../config/voiceLanguages';
import { useVoiceAssistant, VOICE_STATES } from '../../hooks/useVoiceAssistant';
import VoiceButton from './VoiceButton';
import VoiceMessage from './VoiceMessage';
import VoiceSettings from './VoiceSettings';
import VoiceStatus from './VoiceStatus';
import './VoiceAssistant.css';

export default function VoiceAssistant({
  isOpen: controlledOpen,
  onOpen: controlledOnOpen,
  onClose: controlledOnClose,
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = typeof controlledOpen === 'boolean' ? controlledOpen : internalOpen;
  const setOpen = (next) => {
    const resolved = typeof next === 'function' ? next(open) : next;
    if (typeof controlledOpen === 'boolean') {
      if (resolved) controlledOnOpen?.();
      else controlledOnClose?.();
    } else {
      setInternalOpen(resolved);
    }
  };
  const [showSettings, setShowSettings] = useState(false);
  const [inputText, setInputText] = useState('');
  const [speakingMsgId, setSpeakingMsgId] = useState(null);
  const scrollEndRef = useRef(null);

  const {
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
    neuralTtsAvailable,
    changeLanguage,
    startListening,
    stopListening,
    submitCommand,
    playMessageAudio,
    stopSpeaking,
    retryLastCommand,
    clearConversation,
  } = useVoiceAssistant();

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  useEffect(() => {
    if (voiceState !== VOICE_STATES.SPEAKING) {
      setSpeakingMsgId(null);
    }
  }, [voiceState]);

  const handleSend = (e) => {
    e?.preventDefault();
    if (!inputText.trim()) return;
    const text = inputText.trim();
    setInputText('');
    submitCommand(text);
  };

  const handlePlayMessage = (msg) => {
    setSpeakingMsgId(msg.id);
    playMessageAudio(msg.text, msg.language);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {open && (
        <section
          aria-label={langConfig.labels.title}
          className="mb-3 w-[calc(100vw-2rem)] sm:w-[390px] max-h-[78vh] rounded-3xl border border-forest-900/15 bg-ivory shadow-2xl overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="relative bg-gradient-to-br from-agri-950 via-agri-900 to-agri-800 text-ivory px-4 py-3.5 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-gold-300 shrink-0" />
                <h2 className="font-display text-base font-semibold tracking-tight truncate kb-voice-unicode text-ivory">
                  {langConfig.labels.title}
                </h2>
              </div>
              <p className="text-[11px] text-sage-200 mt-0.5 kb-voice-unicode">
                {langConfig.labels.subtitle}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setShowSettings((s) => !s)}
                title={langConfig.labels.settings}
                className={`p-1.5 rounded-xl transition-colors ${
                  showSettings ? 'bg-ivory/20 text-gold-300' : 'text-ivory/80 hover:bg-ivory/10'
                }`}
              >
                <Settings2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={clearConversation}
                title={langConfig.labels.clearChat}
                className="p-1.5 rounded-xl text-ivory/80 hover:bg-ivory/10 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  stopListening();
                  stopSpeaking();
                  setOpen(false);
                }}
                title={langConfig.labels.close}
                className="p-1.5 rounded-xl text-ivory/80 hover:bg-ivory/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Language Selector */}
          <div className="px-3 py-2 bg-white border-b border-line flex items-center gap-1.5">
            {VOICE_LANGUAGES.map((lang) => {
              const active = lang.code === languageCode;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => changeLanguage(lang.code)}
                  className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-semibold transition-all kb-voice-unicode ${
                    active
                      ? 'bg-agri-900 text-ivory shadow-sm'
                      : 'bg-sand/80 text-charcoal hover:bg-agri-50 hover:text-agri-900'
                  }`}
                >
                  {lang.shortLabel === 'EN' ? 'English' : lang.label === 'Hindi' ? 'हिन्दी' : 'ಕನ್ನಡ'}
                </button>
              );
            })}
          </div>

          {/* Status & Optional Settings */}
          <div className="px-3 pt-2.5 space-y-2">
            <VoiceStatus
              state={voiceState}
              labels={langConfig.labels}
              interimTranscript={interimTranscript}
            />

            {showSettings && (
              <VoiceSettings
                labels={langConfig.labels}
                availableVoices={availableVoices}
                selectedVoiceURI={selectedVoiceURI}
                onSelectVoice={setSelectedVoiceURI}
                speechRate={speechRate}
                onChangeRate={setSpeechRate}
                autoSpeak={autoSpeak}
                onToggleAutoSpeak={setAutoSpeak}
                neuralTtsAvailable={neuralTtsAvailable}
              />
            )}

            {voiceWarning && (
              <div className="flex items-start gap-2 rounded-xl border border-gold-200 bg-gold-50 px-3 py-2 text-[11px] text-forest-900 kb-voice-unicode">
                <AlertTriangle className="w-3.5 h-3.5 text-gold-700 shrink-0 mt-0.5" />
                <span>{voiceWarning}</span>
              </div>
            )}

            {errorMessage && (
              <div className="flex items-start justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-700 kb-voice-unicode">
                <span>{errorMessage}</span>
                {lastCommand && (
                  <button
                    type="button"
                    onClick={retryLastCommand}
                    className="inline-flex items-center gap-1 font-semibold underline shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" />
                    {langConfig.labels.retry}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Conversation Transcript */}
          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5 min-h-[180px] kb-voice-scroll">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-4 space-y-3">
                <p className="text-xs text-charcoal/70 max-w-[260px] kb-voice-unicode">
                  {langConfig.labels.emptyChat}
                </p>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {langConfig.samplePrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => submitCommand(prompt)}
                      className="text-[11px] px-3 py-1.5 rounded-full border border-forest-900/15 bg-white text-forest-900 hover:bg-forest-50 transition-colors kb-voice-unicode"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <VoiceMessage
                  key={msg.id}
                  message={msg}
                  isCurrentlySpeaking={voiceState === VOICE_STATES.SPEAKING && speakingMsgId === msg.id}
                  onPlay={() => handlePlayMessage(msg)}
                  onStop={stopSpeaking}
                  labels={langConfig.labels}
                />
              ))
            )}
            <div ref={scrollEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSend}
            className="p-3 bg-white border-t border-line flex items-center gap-2"
          >
            <VoiceButton
              state={voiceState}
              onToggleListen={startListening}
              onStopSpeaking={stopSpeaking}
              disabled={voiceState === VOICE_STATES.PROCESSING || (!recognitionSupported && voiceState !== VOICE_STATES.SPEAKING)}
            />
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={langConfig.labels.placeholder}
              className="flex-1 min-w-0 rounded-2xl border border-line bg-ivory px-3.5 py-2.5 text-xs text-charcoal placeholder:text-charcoal/45 focus:outline-none focus:ring-2 focus:ring-forest-700/20 kb-voice-unicode"
            />
            <button
              type="submit"
              disabled={!inputText.trim() || voiceState === VOICE_STATES.PROCESSING}
              aria-label={langConfig.labels.send}
              className="w-11 h-11 rounded-2xl bg-terracotta-500 text-ivory flex items-center justify-center hover:bg-terracotta-600 transition-colors disabled:opacity-40 shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Launcher Pill */}
      <button
        type="button"
        onClick={() => {
          if (open) {
            stopListening();
            stopSpeaking();
            setOpen(false);
          } else {
            setOpen(true);
          }
        }}
        aria-label={open ? 'Close Voice Assistant' : 'Open Voice Assistant'}
        className={`flex items-center gap-2.5 rounded-full px-4 py-3 shadow-xl border transition-all ${
          open
            ? 'bg-charcoal text-ivory border-charcoal'
            : 'bg-forest-900 text-ivory border-gold-300/40 hover:bg-forest-800 hover:-translate-y-0.5'
        }`}
      >
        {open ? (
          <X className="w-5 h-5" />
        ) : (
          <span className="relative flex items-center justify-center">
            <Mic className="w-5 h-5 text-gold-300" />
          </span>
        )}
        <span className="text-xs font-semibold tracking-wide hidden sm:inline">
          {open ? langConfig.labels.close : 'EN · हिं · ಕನ್ನಡ'}
        </span>
      </button>
    </div>
  );
}
