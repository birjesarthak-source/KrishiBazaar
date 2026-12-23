import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, MicOff, Volume2, X, Send, ShieldAlert, HelpCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { voiceService } from '../services/voiceService';
import { analyticsService } from '../services/analyticsService';
import { parseVoiceCommand, SUPPORTED_LANGUAGES } from './commandParser';

const SAMPLE_COMMANDS = [
  'Open customer marketplace',
  'Show tomatoes',
  'Find Red Onion sellers in Maharashtra',
  'What is the price of Tomato?',
  'Show crop demand',
  'Which crops have the highest enquiries?',
  'Open farmer registration',
];

/**
 * Rule-based Voice Assistant accessible globally from the main navigation bar.
 * Uses browser Web Speech API (SpeechRecognition) + SpeechSynthesis API.
 * Never records continuously, enforces user role access, and never auto-submits forms.
 */
export default function VoiceAssistant({ isOpen, onClose }) {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [responseText, setResponseText] = useState('Tap the microphone or pick a sample voice command below.');
  const [manualInput, setManualInput] = useState('');
  const [language, setLanguage] = useState('en-IN');
  const [speechSupported, setSpeechSupported] = useState(true);
  const [pendingSensitiveAction, setPendingSensitiveAction] = useState(null);

  const recognitionRef = useRef(null);

  useEffect(() => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechSupported(false);
    }
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const speak = (text) => {
    setResponseText(text);
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language;
      utterance.rate = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  const executeCommand = async (rawText) => {
    setTranscript(rawText);
    const parsed = parseVoiceCommand(rawText);
    let executed = true;

    if (parsed.intent === 'NAVIGATE') {
      navigate(parsed.path);
      speak(parsed.spoken);
    } else if (parsed.intent === 'NAVIGATE_ROLE') {
      if (!isAuthenticated) {
        executed = false;
        speak(`Please log in as a ${parsed.requiredRole.toLowerCase()} first. Voice commands cannot bypass authentication.`);
        navigate('/login');
      } else if (user?.role !== parsed.requiredRole) {
        executed = false;
        speak(`Access restricted. That section is only for ${parsed.requiredRole.toLowerCase()} accounts.`);
      } else {
        navigate(parsed.path);
        speak(parsed.spoken);
      }
    } else if (parsed.intent === 'SEARCH_CROP') {
      const params = new URLSearchParams();
      if (parsed.query) params.set('query', parsed.query);
      if (parsed.state) params.set('state', parsed.state);
      navigate(`/marketplace?${params.toString()}`);
      const stateInfo = parsed.state ? ` in ${parsed.state}` : '';
      speak(`Searching marketplace for ${parsed.query || 'crops'}${stateInfo}.`);
    } else if (parsed.intent === 'PRICE_LOOKUP') {
      try {
        const res = await voiceService.lookupPrice(parsed.crop);
        const info = res.data;
        const parts = [];
        if (info.farmerListingsCount > 0) {
          parts.push(`Farmers list ${parsed.crop} at an average of ₹${info.farmerAveragePrice} per ${info.farmerUnit} across ${info.farmerListingsCount} listing(s).`);
        }
        if (info.referenceMandiPrice) {
          parts.push(`Reference ${info.referenceMarket} demo mandi rate is ₹${info.referenceMandiPrice} per ${info.referenceMandiUnit}.`);
        }
        if (!parts.length) {
          parts.push(`No current listings or price records found for ${parsed.crop}. Opening marketplace search.`);
          navigate(`/marketplace?query=${encodeURIComponent(parsed.crop)}`);
        }
        speak(parts.join(' '));
      } catch {
        speak(`Could not retrieve price for ${parsed.crop} right now.`);
      }
    } else if (parsed.intent === 'ANALYTICS_TOP_DEMAND') {
      navigate('/analytics?tab=demand');
      try {
        const res = await analyticsService.getDemand();
        const actual = res.data?.actualDemand || [];
        if (actual.length > 0) {
          const top = [...actual].sort((a, b) => b.enquiryCount - a.enquiryCount)[0];
          speak(`${top.cropName} currently has the highest recorded customer demand with ${top.enquiryCount} enquiries and ${top.searchCount} searches.`);
        } else {
          speak('Opening crop demand analytics dashboard.');
        }
      } catch {
        speak('Opening crop demand analytics dashboard.');
      }
    } else if (parsed.intent === 'FILL_FIELD') {
      setPendingSensitiveAction({
        description: `Fill "${parsed.field}" field with "${parsed.value}"? (Forms are never auto-submitted without your review.)`,
        onConfirm: () => {
          window.dispatchEvent(
            new CustomEvent('kb-voice-fill', { detail: { field: parsed.field, value: parsed.value } })
          );
          speak(`Filled ${parsed.field}. Please review all details before submitting.`);
        },
      });
      speak(`Please confirm filling ${parsed.field} with ${parsed.value}.`);
    } else {
      executed = false;
      speak(parsed.message);
    }

    voiceService.logCommand({
      transcriptText: rawText.slice(0, 290),
      matchedIntent: parsed.intent,
      executed,
      languageCode: language,
    });
  };

  const startListening = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechSupported(false);
      speak('Web Speech API is not supported in this browser. You can type a command below.');
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = language;
    recognition.continuous = false; // Never continuously record
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setListening(true);
      setResponseText('Listening... Speak a command now.');
    };

    recognition.onresult = (event) => {
      const spokenText = event.results?.[0]?.[0]?.transcript || '';
      setListening(false);
      executeCommand(spokenText);
    };

    recognition.onerror = (event) => {
      setListening(false);
      const msg =
        event.error === 'not-allowed'
          ? 'Microphone permission was denied. Allow mic access or type a command below.'
          : 'Could not hear clearly. Please tap the mic and try again.';
      setResponseText(msg);
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setListening(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[90] w-[calc(100%-2rem)] max-w-md bg-white rounded-3xl border border-agri-200 shadow-2xl overflow-hidden">
      <div className="bg-gradient-to-r from-agri-800 to-agri-700 text-white px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${listening ? 'bg-earth-400 text-slate-950 animate-pulse' : 'bg-white/15'}`}>
            <Mic className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-black leading-tight">KrishiBazaar Voice Assistant</h3>
            <p className="text-[11px] text-emerald-100">Rule-Based Web Speech Navigation & Lookup</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-full hover:bg-white/15 transition-colors"
          aria-label="Close voice assistant"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
        {/* Language selector (English active; Hindi/Kannada planned) */}
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-bold text-slate-500">Language:</span>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold"
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code} disabled={!l.active}>
                {l.label}
              </option>
            ))}
          </select>
        </div>

        {/* Mic control & Listening indicator */}
        <div className="flex flex-col items-center justify-center bg-agri-50/70 border border-agri-200/80 rounded-2xl p-4 text-center space-y-3">
          <button
            type="button"
            onClick={listening ? stopListening : startListening}
            className={`w-16 h-16 rounded-full flex items-center justify-center shadow-lg transition-all ${
              listening
                ? 'bg-red-600 hover:bg-red-700 text-white ring-4 ring-red-200 animate-pulse'
                : 'bg-agri-600 hover:bg-agri-700 text-white'
            }`}
            aria-label={listening ? 'Stop listening' : 'Start listening'}
          >
            {listening ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7" />}
          </button>

          <div className="text-xs font-extrabold text-agri-900">
            {listening
              ? 'Listening... Speak your command'
              : speechSupported
              ? 'Tap microphone for single-command recognition'
              : 'Mic unavailable in this browser — use text input below'}
          </div>

          {transcript && (
            <div className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 text-left">
              <span className="font-extrabold text-slate-400 uppercase text-[10px] block">Recognised Command</span>
              "{transcript}"
            </div>
          )}

          <div className="w-full bg-white border border-agri-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 text-left flex items-start gap-2">
            <Volume2 className="w-4 h-4 text-agri-600 shrink-0 mt-0.5" />
            <span className="font-semibold leading-relaxed">{responseText}</span>
          </div>
        </div>

        {/* Confirmation Prompt for Sensitive / Form Actions */}
        {pendingSensitiveAction && (
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3.5 space-y-2.5 text-xs">
            <div className="flex items-start gap-2 font-bold text-amber-900">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{pendingSensitiveAction.description}</span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  pendingSensitiveAction.onConfirm();
                  setPendingSensitiveAction(null);
                }}
                className="bg-agri-600 text-white font-bold px-3 py-1.5 rounded-lg"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setPendingSensitiveAction(null)}
                className="bg-white border border-slate-200 text-slate-700 font-bold px-3 py-1.5 rounded-lg"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Text Fallback Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!manualInput.trim()) return;
            executeCommand(manualInput.trim());
            setManualInput('');
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            placeholder="Or type a voice command..."
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            className="flex-grow bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-agri-500"
          />
          <button
            type="submit"
            className="bg-agri-600 hover:bg-agri-700 text-white px-3 py-2 rounded-xl flex items-center justify-center"
            aria-label="Run command"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>

        {/* Sample Commands */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
            <HelpCircle className="w-3.5 h-3.5" /> Supported Commands (Click to test)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_COMMANDS.map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => executeCommand(cmd)}
                className="text-[11px] font-semibold bg-slate-100 hover:bg-agri-50 hover:text-agri-800 text-slate-700 px-2.5 py-1 rounded-lg transition-colors"
              >
                "{cmd}"
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
