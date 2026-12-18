import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 gap-3 text-slate-500">
      <Loader2 className="w-8 h-8 text-agri-600 animate-spin" />
      <span className="text-sm font-semibold">{label}</span>
    </div>
  );
}
