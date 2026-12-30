import React from 'react';
import { SlidersHorizontal, MapPin, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function FilterPanel({
  categories = [],
  filters,
  onChange,
  onDetectNearby,
  locating,
  onReset,
}) {
  const { t } = useTranslation();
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div>
          <label className="block text-[10px] font-bold text-sage-500 uppercase tracking-wider mb-1">
            {t('marketplacePage.category')}
          </label>
          <select
            value={filters.category}
            onChange={(e) => onChange({ ...filters, category: e.target.value })}
            className="w-full bg-cream border border-line rounded-xl px-3 py-2 text-xs font-semibold text-charcoal focus:outline-none focus:border-agri-700"
          >
            <option value="All">{t('marketplacePage.allCategories')}</option>
            {categories.map((c) => (
              <option key={c.id || c.name} value={c.name}>
                {t(`common.categories.${c.name}`, c.name)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-sage-500 uppercase tracking-wider mb-1">
            {t('marketplacePage.state')}
          </label>
          <input
            type="text"
            placeholder="Karnataka"
            value={filters.state}
            onChange={(e) => onChange({ ...filters, state: e.target.value })}
            className="w-full bg-cream border border-line rounded-xl px-3 py-2 text-xs font-semibold text-charcoal focus:outline-none focus:border-agri-700"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-sage-500 uppercase tracking-wider mb-1">
            {t('marketplacePage.district')}
          </label>
          <input
            type="text"
            placeholder="e.g. Kolar"
            value={filters.district}
            onChange={(e) => onChange({ ...filters, district: e.target.value })}
            className="w-full bg-cream border border-line rounded-xl px-3 py-2 text-xs font-semibold text-charcoal focus:outline-none focus:border-agri-700"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-bold text-sage-500 uppercase tracking-wider mb-1">
              {t('marketplacePage.minPrice')}
            </label>
            <input
              type="number"
              min="0"
              placeholder="0"
              value={filters.minPrice}
              onChange={(e) => onChange({ ...filters, minPrice: e.target.value })}
              className="w-full bg-cream border border-line rounded-xl px-2.5 py-2 text-xs font-semibold text-charcoal focus:outline-none focus:border-agri-700"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-sage-500 uppercase tracking-wider mb-1">
              {t('marketplacePage.maxPrice')}
            </label>
            <input
              type="number"
              min="0"
              placeholder="5000"
              value={filters.maxPrice}
              onChange={(e) => onChange({ ...filters, maxPrice: e.target.value })}
              className="w-full bg-cream border border-line rounded-xl px-2.5 py-2 text-xs font-semibold text-charcoal focus:outline-none focus:border-agri-700"
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-sage-500 uppercase tracking-wider mb-1">
            {t('marketplacePage.minQty')}
          </label>
          <input
            type="number"
            min="0"
            placeholder="e.g. 50"
            value={filters.minQuantity}
            onChange={(e) => onChange({ ...filters, minQuantity: e.target.value })}
            className="w-full bg-cream border border-line rounded-xl px-3 py-2 text-xs font-semibold text-charcoal focus:outline-none focus:border-agri-700"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-sage-500 uppercase tracking-wider mb-1">
            {t('marketplacePage.sortBy')}
          </label>
          <select
            value={filters.sortBy}
            onChange={(e) => onChange({ ...filters, sortBy: e.target.value })}
            className="w-full bg-cream border border-line rounded-xl px-3 py-2 text-xs font-semibold text-charcoal focus:outline-none focus:border-agri-700"
          >
            <option value="recent">{t('marketplacePage.sortRecent')}</option>
            <option value="price_asc">{t('marketplacePage.sortPriceAsc')}</option>
            <option value="price_desc">{t('marketplacePage.sortPriceDesc')}</option>
            <option value="distance">{t('marketplacePage.sortDistance')}</option>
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
