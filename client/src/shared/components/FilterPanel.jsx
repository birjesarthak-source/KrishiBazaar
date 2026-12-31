import React from 'react';
import { SlidersHorizontal, MapPin, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { REGION_CONFIG } from '../../config/regionConfig';
import { localizeDistrict } from '../../i18n/localizeData';

export default function FilterPanel({
  filters,
  onChange,
  onDetectNearby,
  locating,
  onReset,
}) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'kn' ? 'kn' : 'en';

  return (
    <div className="bg-white rounded-2xl border border-line p-5 shadow-card space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-charcoal flex items-center gap-2">
          <SlidersHorizontal className="w-3.5 h-3.5 text-terracotta-500" /> {t('marketplacePage.refineHarvests')}
        </h3>
        <button
          type="button"
          onClick={onReset}
          className="text-xs font-semibold text-sage-600 hover:text-terracotta-600 inline-flex items-center gap-1 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" /> {t('marketplacePage.resetAll')}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[10px] font-bold text-sage-500 uppercase tracking-wider mb-1">
            {t('marketplacePage.district')}
          </label>
          <select
            value={filters.district}
            onChange={(e) => onChange({ ...filters, district: e.target.value })}
            className="w-full bg-cream border border-line rounded-xl px-3 py-2.5 text-xs font-semibold text-charcoal focus:outline-none focus:border-agri-700"
          >
            <option value="">All Districts</option>
            {REGION_CONFIG.districts.map((d) => (
              <option key={d} value={d}>
                {localizeDistrict(d, lang)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-sage-500 uppercase tracking-wider mb-1">
            {t('marketplacePage.sortBy')}
          </label>
          <select
            value={filters.sortBy === 'price_desc' ? 'price_desc' : 'price_asc'}
            onChange={(e) => onChange({ ...filters, sortBy: e.target.value })}
            className="w-full bg-cream border border-line rounded-xl px-3 py-2.5 text-xs font-semibold text-charcoal focus:outline-none focus:border-agri-700"
          >
            <option value="price_asc">{t('marketplacePage.sortPriceAsc', 'Price: Low to High')}</option>
            <option value="price_desc">{t('marketplacePage.sortPriceDesc', 'Price: High to Low')}</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-line">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onDetectNearby}
            disabled={locating}
            className="bg-agri-50 hover:bg-agri-100 text-agri-900 border border-agri-200 px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <MapPin className="w-3.5 h-3.5 text-terracotta-500" />
            {locating ? t('marketplacePage.locating') : t('marketplacePage.farmsNearMe')}
          </button>

          {filters.maxDistanceKm !== '' && (
            <div className="flex items-center gap-2 text-xs font-medium text-sage-700">
              <span>{t('marketplacePage.within')}</span>
              <select
                value={filters.maxDistanceKm}
                onChange={(e) => onChange({ ...filters, maxDistanceKm: e.target.value })}
                className="bg-cream border border-line rounded-full px-2.5 py-1 text-xs font-semibold"
              >
                <option value="50">50 km</option>
                <option value="150">150 km</option>
                <option value="500">500 km</option>
                <option value="2000">2000 km</option>
              </select>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
