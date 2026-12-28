import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

export default function ErrorMessage({ message, onRetry }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="bg-terracotta-50 border border-terracotta-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-terracotta-700 shadow-sm"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="w-5 h-5 text-terracotta-500 shrink-0 mt-0.5" />
        <p className="text-sm font-semibold">{message}</p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 bg-terracotta-500 hover:bg-terracotta-600 text-ivory text-xs font-semibold px-4 py-2 rounded-full self-start sm:self-center shrink-0 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Retry
        </button>
      )}
    </div>
  );
}
