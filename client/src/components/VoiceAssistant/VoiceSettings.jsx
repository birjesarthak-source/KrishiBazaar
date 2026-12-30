import React from 'react';
import { Volume2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function VoiceSettings({
  labels,
  availableVoices,
  selectedVoiceURI,
  onSelectVoice,
  speechRate,
  onChangeRate,
  autoSpeak,
  onToggleAutoSpeak,
  neuralTtsAvailable,
}) {
  const { t } = useTranslation();
  return (
    <div className="rounded-xl border border-line bg-ivory p-3 space-y-3 text-xs kb-voice-unicode">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-forest-900 flex items-center gap-1.5">
          <Volume2 className="w-3.5 h-3.5 text-forest-700" />
          {labels.settings}
        </span>
        {neuralTtsAvailable && (
          <span className="px-2 py-0.5 rounded-full bg-forest-50 text-forest-800 border border-forest-200 text-[10px] font-semibold">
            {t('voiceExtra.neuralReady')}
          </span>
        )}
      </div>

      <label className="flex items-center justify-between gap-2 cursor-pointer">
        <span className="text-charcoal/80">{labels.autoSpeak}</span>
        <input
          type="checkbox"
          checked={autoSpeak}
          onChange={(e) => onToggleAutoSpeak(e.target.checked)}
          className="accent-forest-900 w-4 h-4 rounded"
        />
      </label>

      <div className="space-y-1">
        <div className="flex justify-between text-charcoal/75">
          <span>{labels.rateLabel}</span>
          <span className="font-semibold text-forest-900">{speechRate.toFixed(2)}×</span>
        </div>
        <input
          type="range"
          min="0.75"
          max="1.25"
          step="0.05"
          value={speechRate}
          onChange={(e) => onChangeRate(parseFloat(e.target.value))}
          className="w-full accent-forest-900"
        />
      </div>

      <div className="space-y-1">
        <label className="block text-charcoal/75">{labels.voiceLabel}</label>
        <select
          value={selectedVoiceURI}
          onChange={(e) => onSelectVoice(e.target.value)}
          className="w-full rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs text-charcoal focus:outline-none focus:ring-2 focus:ring-forest-700/20"
        >
          <option value="">{t('voiceExtra.autoRecommended')}</option>
          {availableVoices.map((v) => (
            <option key={v.voiceURI} value={v.voiceURI}>
              {v.name} ({v.lang})
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
