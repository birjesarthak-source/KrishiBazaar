import React from 'react';
import { MapPin, Lock, ExternalLink } from 'lucide-react';

/**
 * Interactive OpenStreetMap embed that respects farmer location-sharing privacy.
 * Shows district-level zoom when exactLocationShared is false, and closer pickup zoom when true.
 */
export default function FarmMap({ latitude, longitude, label, exactLocationShared }) {
  if (latitude === null || latitude === undefined || longitude === null || longitude === undefined) {
    return (
      <div className="bg-sand/70 border border-line rounded-2xl p-6 text-center text-xs text-sage-600">
        <MapPin className="w-6 h-6 mx-auto mb-2 text-agri-700" />
        GPS coordinates not provided for this farm. Refer to district &amp; pickup instructions.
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
    <div className="rounded-2xl overflow-hidden border border-line bg-white shadow-card">
      <div className="px-4 py-3 bg-agri-900 text-ivory flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 font-semibold">
          <MapPin className="w-4 h-4 text-gold-300" />
          <span>{label || 'Farm Pickup Area'}</span>
          {!exactLocationShared && (
            <span className="bg-gold-400/20 border border-gold-300/35 text-gold-200 px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1">
              <Lock className="w-3 h-3" /> Approximate Area
            </span>
          )}
        </div>
        <a
          href={openUrl}
          target="_blank"
          rel="noreferrer"
          className="text-gold-300 hover:text-ivory font-semibold inline-flex items-center gap-1 transition-colors"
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
