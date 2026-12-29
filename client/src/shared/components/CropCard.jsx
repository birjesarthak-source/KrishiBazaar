import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Leaf, Phone, ShieldCheck, ArrowRight, Heart } from 'lucide-react';
import { resolveMediaUrl, getCropImageByName } from '../services/api';

export default function CropCard({ crop, isFavourite = false, onToggleFavourite, onContact }) {
  const primaryImage = crop.media?.find((m) => m.mediaType === 'IMAGE' && m.primary)
    || crop.media?.find((m) => m.mediaType === 'IMAGE');
  const imgUrl = resolveMediaUrl(primaryImage?.mediaUrl, crop.cropName);

  const isPendingReview = crop.farmerVerificationStatus !== 'VERIFIED';

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 flex flex-col group">
      <Link to={`/crops/${crop.id}`} className="relative h-48 bg-slate-100 overflow-hidden block">
        <img
          src={imgUrl}
          alt={crop.cropName}
          onError={(e) => {
            e.currentTarget.src = getCropImageByName(crop.cropName);
          }}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="bg-white/95 backdrop-blur-sm text-agri-800 text-[11px] font-extrabold px-2.5 py-1 rounded-full shadow-sm">
            {crop.categoryName}
          </span>
          {crop.cultivationType === 'ORGANIC' && (
            <span className="bg-emerald-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm flex items-center gap-1">
              <Leaf className="w-3 h-3" /> Organic
            </span>
          )}
        </div>

        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <span
            className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold shadow-sm ${
              crop.status === 'AVAILABLE'
                ? 'bg-agri-600 text-white'
                : 'bg-slate-800 text-slate-200'
            }`}
          >
            {crop.status}
          </span>
          {onToggleFavourite && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onToggleFavourite(crop.id);
              }}
              className="w-8 h-8 rounded-full bg-white/95 hover:bg-white flex items-center justify-center shadow"
              aria-label="Toggle favourite"
            >
              <Heart
                className={`w-4 h-4 ${
                  isFavourite ? 'fill-rose-500 text-rose-500' : 'text-slate-500'
                }`}
              />
            </button>
          )}
        </div>

        {crop.distanceKm !== null && crop.distanceKm !== undefined && (
          <div className="absolute bottom-2.5 left-3 bg-slate-950/75 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg">
            ~{crop.distanceKm} km away
          </div>
        )}
      </Link>

      <div className="p-5 flex-grow flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5 gap-2">
            <span className="flex items-center gap-1 font-semibold truncate">
              <MapPin className="w-3.5 h-3.5 text-agri-600 shrink-0" />
              {crop.farmerDistrict}, {crop.farmerState}
            </span>
            <span
              className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-agri-50 text-agri-800 shrink-0 flex items-center gap-1"
              title="Farmer document check status"
            >
              <ShieldCheck className="w-3 h-3" />
              {isPendingReview ? 'Pending Review' : 'Verified'}
            </span>
          </div>

          <Link to={`/crops/${crop.id}`}>
            <h3 className="text-lg font-extrabold text-slate-900 group-hover:text-agri-700 transition-colors leading-snug">
              {crop.cropName}
              {crop.variety ? (
                <span className="text-xs font-semibold text-slate-500 ml-1.5">({crop.variety})</span>
              ) : null}
            </h3>
          </Link>

          <p className="text-xs text-slate-600 line-clamp-2 mt-1.5 mb-4 leading-relaxed">
            {crop.description}
          </p>
        </div>

        <div>
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
            <div>
              <span className="text-2xl font-black text-slate-900">₹{crop.pricePerUnit}</span>
              <span className="text-xs font-semibold text-slate-500"> / {crop.unit}</span>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-slate-400 font-semibold">Available</div>
              <div className="text-xs font-extrabold text-agri-700">
                {crop.quantityAvailable} {crop.unit}
              </div>
            </div>
          </div>

          <div className="text-xs font-bold text-slate-700 mb-3 truncate">
            Farmer: {crop.farmerName}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Link
              to={`/crops/${crop.id}`}
              className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1 transition-colors"
            >
              View Details <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => (onContact ? onContact(crop) : null)}
              className="bg-agri-600 hover:bg-agri-700 text-white font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1 shadow-sm transition-colors"
            >
              <Phone className="w-3.5 h-3.5" /> Contact Farmer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
