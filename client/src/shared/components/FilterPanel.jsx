import React from 'react';
import { Filter, MapPin, RotateCcw } from 'lucide-react';

export default function FilterPanel({
  categories = [],
  filters,
  onChange,
  onDetectNearby,
  locating,
  onReset,
}) {
  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
          <Filter className="w-4 h-4 text-agri-600" /> Filter Harvests
        </h3>
        <button
          type="button"
          onClick={onReset}
          className="text-xs font-bold text-slate-500 hover:text-agri-700 flex items-center gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div>
          <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Category</label>
          <select
            value={filters.category}
            onChange={(e) => onChange({ ...filters, category: e.target.value })}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-agri-500"
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c.id || c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">State</label>
          <input
            type="text"
            placeholder="e.g. Karnataka"
            value={filters.state}
            onChange={(e) => onChange({ ...filters, state: e.target.value })}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-agri-500"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">District</label>
          <input
            type="text"
            placeholder="e.g. Nashik"
            value={filters.district}
            onChange={(e) => onChange({ ...filters, district: e.target.value })}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-agri-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Min ₹</label>
            <input
              type="number"
              min="0"
              placeholder="0"
              value={filters.minPrice}
              onChange={(e) => onChange({ ...filters, minPrice: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-semibold focus:outline-none focus:border-agri-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Max ₹</label>
            <input
              type="number"
              min="0"
              placeholder="5000"
              value={filters.maxPrice}
              onChange={(e) => onChange({ ...filters, maxPrice: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-semibold focus:outline-none focus:border-agri-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Min Qty</label>
          <input
            type="number"
            min="0"
            placeholder="e.g. 50"
            value={filters.minQuantity}
            onChange={(e) => onChange({ ...filters, minQuantity: e.target.value })}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-agri-500"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Sort By</label>
          <select
            value={filters.sortBy}
            onChange={(e) => onChange({ ...filters, sortBy: e.target.value })}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-agri-500"
          >
            <option value="recent">Recently Uploaded</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="distance">Nearest Distance</option>
          </select>
        </div>
      </div>

      {/* Distance / Nearby Farmers Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onDetectNearby}
            disabled={locating}
            className="bg-agri-50 hover:bg-agri-100 text-agri-800 border border-agri-200 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <MapPin className="w-3.5 h-3.5 text-agri-600" />
            {locating ? 'Detecting GPS...' : 'Find Nearby Farmers'}
          </button>

          {filters.maxDistanceKm !== '' && (
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <span>Within:</span>
              <select
                value={filters.maxDistanceKm}
                onChange={(e) => onChange({ ...filters, maxDistanceKm: e.target.value })}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold"
              >
                <option value="50">50 km</option>
                <option value="150">150 km</option>
                <option value="500">500 km</option>
                <option value="2000">2000 km</option>
              </select>
            </div>
          )}
        </div>

        <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={filters.cultivationType === 'ORGANIC'}
            onChange={(e) =>
              onChange({ ...filters, cultivationType: e.target.checked ? 'ORGANIC' : '' })
            }
            className="w-4 h-4 accent-agri-600 rounded"
          />
          Organic Crops Only
        </label>
      </div>
    </div>
  );
}
