import React from 'react';
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react';

export default function ToastContainer({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div
      role="region"
      aria-label="Notifications"
      className="fixed bottom-24 md:bottom-6 left-4 right-4 sm:left-auto sm:right-6 z-[100] flex flex-col gap-2.5 max-w-sm sm:w-full pointer-events-none"
    >
      {toasts.map((toast) => {
        const styles =
          toast.type === 'error'
            ? 'bg-terracotta-700 text-ivory border-terracotta-500'
            : toast.type === 'info'
            ? 'bg-charcoal text-ivory border-sage-700'
            : 'bg-agri-900 text-ivory border-agri-600';

        const iconColor =
          toast.type === 'error'
            ? 'text-gold-200'
            : toast.type === 'info'
            ? 'text-sage-200'
            : 'text-gold-300';

        const Icon =
          toast.type === 'error'
            ? AlertCircle
            : toast.type === 'info'
            ? Info
            : CheckCircle;

        return (
          <div
            key={toast.id}
            className={`animate-fade-up pointer-events-auto flex items-start gap-3 px-4 py-3.5 rounded-2xl border shadow-editorial backdrop-blur-md transition-all ${styles}`}
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconColor}`} />
            <p className="text-sm font-medium leading-snug flex-grow">{toast.message}</p>
            <button
              type="button"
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
