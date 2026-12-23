import React from 'react';
import { MapPin, Lock, ExternalLink } from 'lucide-react';

/**
 * Interactive OpenStreetMap embed that respects farmer location-sharing privacy.
 * Shows district-level zoom when exactLocationShared is false, and closer pickup zoom when true.
 */
export default function FarmMap({ latitude, longitude, label, exactLocationShared }) {
  if (latitude === null || latitude === undefined || longitude === null || longitude === undefined) {
    return (
      <div className="bg-slate-100 border border-slate-200 rounded-2xl p-6 text-center text-xs text-slate-500">
        <MapPin className="w-6 h-6 mx-auto mb-2 text-slate-400" />
        GPS coordinates not provided for this farm. Refer to district & pickup instructions.
      </div>
    );
  }

  const delta = exactLocationShared ? 0.03 : 0.16;
  const minLon = (longitude - delta).toFixed(5);
  const minLat = (latitude - delta).toFixed(5);
  const maxLon = (longitude + delta).toFixed(5);
  const maxLat = (latitude + delta).toFixed(5);

  const embedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${minLon}%2C${minLat}%2C${maxLon}%2C${maxLat}&layer=mapnik&marker=${latitude}%2C${longitude}`;
  const openUrl = `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=${exactLocationShared ? 14 : 11}/${latitude}/${longitude}`;

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm">
      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 font-bold text-slate-800">
          <MapPin className="w-4 h-4 text-agri-600" />
          <span>{label || 'Farm Pickup Area'}</span>
          {!exactLocationShared && (
            <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full text-[10px] font-extrabold inline-flex items-center gap-1">
              <Lock className="w-3 h-3" /> Approximate Area (Privacy Protected)
            </span>
          )}
        </div>
        <a
          href={openUrl}
          target="_blank"
          rel="noreferrer"
          className="text-agri-700 hover:underline font-bold inline-flex items-center gap-1"
        >
          Open Map <ExternalLink className="w-3 h-3" />
        </a>
      </div>
      <iframe
        title="Farm Location Map"
        src={embedUrl}
        className="w-full h-64 border-0"
        loading="lazy"
      />
    </div>
  );
}
