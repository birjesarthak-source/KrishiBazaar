import React from 'react';
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react';

export default function ToastContainer({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => {
        const styles =
          toast.type === 'error'
            ? 'bg-red-950 text-red-50 border-red-800'
            : toast.type === 'info'
            ? 'bg-slate-900 text-slate-50 border-slate-700'
            : 'bg-agri-900 text-emerald-50 border-agri-700';

        const Icon =
          toast.type === 'error'
            ? AlertCircle
            : toast.type === 'info'
            ? Info
            : CheckCircle;

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 px-4 py-3.5 rounded-2xl border shadow-2xl backdrop-blur-md transition-all ${styles}`}
          >
            <Icon className="w-5 h-5 shrink-0 mt-0.5 opacity-90" />
            <p className="text-sm font-semibold leading-snug flex-grow">{toast.message}</p>
            <button
              onClick={() => onDismiss(toast.id)}
              className="opacity-70 hover:opacity-100 transition-opacity shrink-0"
              aria-label="Close notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
