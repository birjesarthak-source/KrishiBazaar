import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Heart, ShieldCheck, ArrowUpRight, Sprout } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { resolveMediaUrl, FALLBACK_CROP_IMAGE } from '../services/api';
import { localizeCropName, localizeDistrict, localizeState, localizeUnit, localizeMetaBadge } from '../../i18n/localizeData';

export default function CropCard({ crop, isFavourite = false, onToggleFavourite, onContact }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'kn' ? 'kn' : 'en';
  const primaryImage =
    crop.media?.find((m) => m.mediaType === 'IMAGE' && m.primary) ||
    crop.media?.find((m) => m.mediaType === 'IMAGE');
  const imgUrl = resolveMediaUrl(primaryImage?.mediaUrl);
  const isVerified = crop.farmerVerificationStatus === 'VERIFIED';

  return (
    <article className="h-full bg-white rounded-2xl border border-line hover:border-agri-300 overflow-hidden shadow-card hover:shadow-editorial hover:-translate-y-0.5 transition-all duration-300 flex flex-col group">
      <Link to={`/crops/${crop.id}`} className="relative aspect-[4/3] bg-sand overflow-hidden block">
        <img
          src={imgUrl}
          alt={crop.cropName}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.src = FALLBACK_CROP_IMAGE;
          }}
          className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal/40 via-transparent to-transparent pointer-events-none" />

        {/* Subtle editorial tags */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="bg-ivory/95 backdrop-blur-sm text-agri-900 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full">
            {t(`common.categories.${crop.categoryName}`, crop.categoryName)}
          </span>
        </div>

        {/* Favourite toggle */}
        {onToggleFavourite && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleFavourite(crop.id);
            }}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-ivory/95 hover:bg-white flex items-center justify-center shadow-sm transition-transform active:scale-95"
            aria-label={isFavourite ? t('marketplacePage.removeSaved', 'Remove from saved') : t('marketplacePage.saveCrop', 'Save crop')}
          >
            <Heart
              className={`w-4 h-4 ${
                isFavourite ? 'fill-terracotta-500 text-terracotta-500' : 'text-sage-600'
              }`}
            />
          </button>
        )}

        {/* Location / Distance overlay on photo bottom */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-ivory text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1 truncate drop-shadow-sm">
            <MapPin className="w-3.5 h-3.5 text-gold-300 shrink-0" />
            {localizeDistrict(crop.farmerDistrict, lang)}, {localizeState(crop.farmerState, lang)}
          </span>
          {crop.distanceKm !== null && crop.distanceKm !== undefined && (
            <span className="bg-charcoal/70 backdrop-blur-sm px-2 py-0.5 rounded-full text-[10px] shrink-0">
              {crop.distanceKm} km
            </span>
          )}
        </div>
      </Link>

      <div className="p-4 sm:p-5 flex-grow flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <Link to={`/crops/${crop.id}`} className="min-w-0">
              <h3 className="font-display text-lg font-semibold text-charcoal group-hover:text-agri-700 transition-colors leading-snug truncate">
                {localizeCropName(crop.cropName, lang)}
              </h3>
            </Link>
            <span
              className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full shrink-0 ${
                crop.status === 'AVAILABLE'
                  ? 'bg-agri-50 text-agri-700 border border-agri-200'
                  : 'bg-sand text-sage-600 border border-line'
              }`}
            >
              {crop.status === 'AVAILABLE' ? t('common.live') : t(`common.status.${crop.status}`, crop.status)}
            </span>
          </div>

          {crop.variety && (
            <p className="text-[11px] font-semibold text-sage-500">{crop.variety}</p>
          )}

          {(crop.qualityGrade || crop.packagingType) && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {crop.qualityGrade && (
                <span className="text-[10px] font-semibold bg-earth-50 text-earth-700 border border-earth-200 px-2 py-0.5 rounded-full">
                  {localizeMetaBadge(crop.qualityGrade, lang)}
                </span>
              )}
              {crop.packagingType && (
                <span className="text-[10px] font-medium bg-sand text-sage-700 px-2 py-0.5 rounded-full">
                  {localizeMetaBadge(crop.packagingType, lang)}
                </span>
              )}
            </div>
          )}

          <p className="text-xs text-sage-600 line-clamp-2 leading-relaxed pt-0.5">
            {crop.description}
          </p>
        </div>

        <div className="space-y-3 pt-3 border-t border-line">
          <div className="flex items-end justify-between gap-2">
            <div>
              <span className="text-xl font-extrabold text-charcoal tracking-tight">
                ₹{crop.pricePerUnit}
              </span>
              <span className="text-xs font-medium text-sage-500"> / {localizeUnit(crop.unit, lang)}</span>
            </div>
            <div className="text-right text-[11px]">
              <span className="text-sage-400 block leading-none">{t('common.inStock')}</span>
              <span className="font-bold text-agri-800">
                {crop.quantityAvailable} {localizeUnit(crop.unit, lang)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex items-center gap-1.5 text-[11px] font-semibold text-sage-700 truncate">
              <ShieldCheck
                className={`w-3.5 h-3.5 shrink-0 ${
                  isVerified ? 'text-agri-600' : 'text-gold-500'
                }`}
              />
              <span className="truncate">{crop.farmerName}</span>
            </div>

            <button
              type="button"
              onClick={() => (onContact ? onContact(crop) : null)}
              className="shrink-0 inline-flex items-center gap-1 bg-agri-900 hover:bg-terracotta-600 text-ivory text-xs font-semibold px-3.5 py-2 rounded-full transition-colors"
            >
              {t('common.view')} <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
