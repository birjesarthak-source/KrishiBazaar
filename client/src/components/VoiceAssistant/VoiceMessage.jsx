import React from 'react';
import { Play, Square, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function VoiceMessage({
  message,
  isCurrentlySpeaking,
  onPlay,
  onStop,
  labels,
}) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed kb-voice-unicode shadow-sm ${
          isUser
            ? 'bg-forest-900 text-ivory rounded-br-sm'
            : 'bg-white text-charcoal border border-line rounded-bl-sm'
        }`}
      >
        <p className="whitespace-pre-wrap">{message.text}</p>

        {!isUser && (
          <div className="mt-2 pt-1.5 border-t border-line/70 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => (isCurrentlySpeaking ? onStop() : onPlay(message.text, message.language))}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-forest-800 hover:text-terracotta-600 transition-colors"
            >
              {isCurrentlySpeaking ? (
                <>
                  <Square className="w-3 h-3 fill-current" />
                  {labels.stopSpeaking}
                </>
              ) : (
                <>
                  <Play className="w-3 h-3 fill-current" />
                  {labels.playAudio}
                </>
              )}
            </button>

            {message.navigationPath && (
              <Link
                to={message.navigationPath}
                className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-terracotta-600 hover:text-terracotta-700"
              >
                Open <ArrowUpRight className="w-3 h-3" />
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
