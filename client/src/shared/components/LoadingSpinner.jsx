import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 gap-3 text-sage-600">
      <div className="w-12 h-12 rounded-2xl bg-agri-50 border border-agri-200 flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-agri-800 animate-spin" />
      </div>
      <span className="text-sm font-semibold text-agri-900">{label}</span>
    </div>
  );
}
