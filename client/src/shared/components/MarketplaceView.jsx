import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  Sprout,
  ArrowRight,
  Search,
  X,
  MapPin,
  Star,
  Phone,
  Leaf,
  Heart,
  TrendingUp,
  SlidersHorizontal,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { resolveImageUrl, getCropImageByName } from '../api';

function getFreshnessLabel(harvestDateStr) {
  if (!harvestDateStr) return 'Fresh Lot';
  const hDate = new Date(harvestDateStr);
  if (Number.isNaN(hDate.getTime())) return harvestDateStr;
  const diffDays = Math.round((Date.now() - hDate.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Harvested Today';
  if (diffDays === 1) return 'Harvested Yesterday';
  if (diffDays <= 7) return `${diffDays}d Fresh`;
  return `Harvested ${harvestDateStr}`;
}

export default function MarketplaceView({
  products,
  loading,
  marketData,
  stats,
  user,
  favorites,
  onToggleFavorite,
  onOpenProduct,
  onStartSelling,
  onOpenAnalytics,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [organicOnly, setOrganicOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);

  const categories = useMemo(() => {
    const counts = { All: products.length };
    ['Vegetables', 'Fruits', 'Grains', 'Seeds & Oils'].forEach((c) => {
      counts[c] = products.filter((p) => p.category.toLowerCase() === c.toLowerCase()).length;
    });
    return counts;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchesCat =
        selectedCategory === 'All' || p.category.toLowerCase() === selectedCategory.toLowerCase();
      const matchesOrganic = !organicOnly || p.is_organic;
      const matchesSaved = !savedOnly || favorites.includes(p.id);
      const matchesSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        (p.location || '').toLowerCase().includes(q) ||
        (p.farmer_name || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q);
      return matchesCat && matchesOrganic && matchesSaved && matchesSearch;
    });

    if (sortBy === 'price_asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price_desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'rating') return [...list].sort((a, b) => (b.rating || 0) - (a.rating || 0));
    return list;
  }, [products, searchQuery, selectedCategory, sortBy, organicOnly, savedOnly, favorites]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setOrganicOnly(false);
    setSavedOnly(false);
    setSortBy('newest');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-10">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-agri-950 via-agri-900 to-emerald-900 text-white p-7 sm:p-10 lg:p-14 shadow-2xl">
        <div className="absolute inset-0 bg-grid-pattern opacity-35 pointer-events-none" />
        <div className="absolute -right-16 -bottom-16 w-96 h-96 bg-agri-400/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-20 top-8 w-44 h-44 bg-earth-400/15 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 bg-emerald-400/15 border border-emerald-300/30 text-emerald-200 px-3.5 py-1.5 rounded-full text-xs font-bold tracking-wide uppercase mb-5 backdrop-blur-md">
              <ShieldCheck className="w-4 h-4" /> 0% Middleman Commission • Verified Growers
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-[1.12] mb-4">
              Farm-Fresh Harvests, Direct from Indian Growers.
            </h1>
            <p className="text-emerald-100/85 text-sm sm:text-base lg:text-lg mb-7 leading-relaxed max-w-2xl">
              Discover transparent farm-gate pricing, Aadhar & 7/12 KYC-verified farmers, direct WhatsApp & phone negotiation, and AI-powered APMC mandi forecasts.
            </p>
            <div className="flex flex-wrap gap-3.5">
              <button
                onClick={onStartSelling}
                className="bg-white text-agri-900 hover:bg-emerald-50 font-extrabold px-6 py-3.5 rounded-xl shadow-lg transition-all flex items-center gap-2 text-sm"
              >
                <Sprout className="w-5 h-5 text-agri-600" />
                {user?.role === 'farmer' ? 'Open Farmer Hub' : 'Sell Your Harvest'}
              </button>
              <button
                onClick={() => {
                  const el = document.getElementById('browse-section');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="bg-agri-700/70 hover:bg-agri-600 text-white border border-white/20 font-bold px-6 py-3.5 rounded-xl backdrop-blur-md transition-all flex items-center gap-2 text-sm"
              >
                Browse Harvests <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Live Platform Metrics Card */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4">
              <div className="text-2xl sm:text-3xl font-black text-white">{stats?.active_listings ?? products.length}</div>
              <div className="text-xs font-semibold text-emerald-200 mt-1">Active Farm Lots</div>
            </div>
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4">
              <div className="text-2xl sm:text-3xl font-black text-white">{stats?.verified_farmers ?? 3}+</div>
              <div className="text-xs font-semibold text-emerald-200 mt-1">KYC Verified Farmers</div>
            </div>
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4">
              <div className="text-2xl sm:text-3xl font-black text-earth-200">0%</div>
              <div className="text-xs font-semibold text-emerald-200 mt-1">Brokerage Fee</div>
            </div>
            <div
              onClick={onOpenAnalytics}
              className="bg-white/10 hover:bg-white/15 cursor-pointer transition-colors backdrop-blur-md border border-white/15 rounded-2xl p-4"
            >
              <div className="text-2xl sm:text-3xl font-black text-emerald-300 flex items-center gap-1.5">
                {stats?.mandi_crops ?? marketData?.crops?.length ?? 8}
                <TrendingUp className="w-5 h-5" />
              </div>
              <div className="text-xs font-semibold text-emerald-200 mt-1">Live Mandi Feeds →</div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Mandi Ticker Strip */}
      {marketData?.crops?.length > 0 && (
        <section className="bg-white rounded-2xl border border-slate-200/90 p-3 shadow-sm">
          <div className="flex items-center justify-between gap-3 mb-2 px-1">
            <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800 uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Live APMC Mandi Snapshot
            </div>
            <button
              onClick={onOpenAnalytics}
              className="text-xs font-bold text-agri-700 hover:text-agri-800 flex items-center gap-1"
            >
              Full AI Forecast <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1 scrollbar-none">
            {marketData.crops.map((m, idx) => (
              <button
                key={idx}
                onClick={onOpenAnalytics}
                className="shrink-0 flex items-center gap-2.5 bg-slate-50 hover:bg-agri-50 border border-slate-200/80 rounded-xl px-3.5 py-2 transition-colors text-left"
              >
                <div>
                  <div className="text-xs font-extrabold text-slate-900">{m.crop}</div>
                  <div className="text-[11px] text-slate-500">{m.mandi}</div>
                </div>
                <div className="text-right pl-2 border-l border-slate-200">
                  <div className="text-xs font-black text-slate-900">₹{m.current_price}/qtl</div>
                  <div
                    className={`text-[11px] font-bold ${
                      m.trend === 'up' ? 'text-emerald-600' : 'text-red-600'
                    }`}
                  >
                    {m.change_pct > 0 ? `+${m.change_pct}%` : `${m.change_pct}%`}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Browse Section */}
      <section id="browse-section" className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Available Farm Harvests
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Showing {filteredProducts.length} of {products.length} fresh listings directly from verified farms
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search */}
            <div className="relative flex-grow sm:flex-grow-0 sm:w-72">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search crop, district, farmer..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-9 py-2.5 text-sm focus:outline-none focus:border-agri-500 shadow-sm"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Sort */}
            <div className="relative flex items-center">
              <SlidersHorizontal className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-sm font-semibold text-slate-700 focus:outline-none focus:border-agri-500 shadow-sm"
                aria-label="Sort listings"
              >
                <option value="newest">Newest Harvests</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category + Attribute Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {['All', 'Vegetables', 'Fruits', 'Grains', 'Seeds & Oils'].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  selectedCategory === cat
                    ? 'bg-agri-600 text-white shadow-md shadow-agri-600/20'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`text-[11px] px-1.5 py-0.5 rounded-full ${
                    selectedCategory === cat ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {categories[cat] ?? 0}
                </span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setOrganicOnly(!organicOnly)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border ${
                organicOnly
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Leaf className="w-3.5 h-3.5" /> Organic Only
            </button>
            <button
              onClick={() => setSavedOnly(!savedOnly)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border ${
                savedOnly
                  ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${savedOnly ? 'fill-white' : ''}`} />
              Saved ({favorites.length})
            </button>
          </div>
        </div>

        {/* Loading Skeleton */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bg-white rounded-3xl border border-slate-200 overflow-hidden animate-pulse">
                <div className="h-48 bg-slate-200" />
                <div className="p-5 space-y-3">
                  <div className="h-3 bg-slate-200 rounded w-1/2" />
                  <div className="h-5 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-200 rounded w-full" />
                  <div className="h-10 bg-slate-200 rounded-xl w-full mt-4" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3">
            <Sparkles className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-lg font-extrabold text-slate-800">No harvest lots match your filters</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Try clearing your search term or switching back to all categories to explore available farm produce.
            </p>
            <button
              onClick={resetFilters}
              className="mt-2 bg-agri-600 hover:bg-agri-700 text-white font-bold px-5 py-2.5 rounded-xl text-sm transition-all"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredProducts.map((product) => {
              const isFav = favorites.includes(product.id);
              const outOfStock = (product.quantity || 0) <= 0;
              return (
                <div
                  key={product.id}
                  className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 flex flex-col group"
                >
                  <div
                    className="relative h-48 overflow-hidden bg-slate-100 cursor-pointer"
                    onClick={() => onOpenProduct(product)}
                  >
                    <img
                      src={resolveImageUrl(product.image, product.title)}
                      alt={product.title}
                      onError={(e) => {
                        e.currentTarget.src = getCropImageByName(product.title);
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start">
                      <span className="bg-white/95 backdrop-blur-md px-2.5 py-1 rounded-full text-[11px] font-extrabold text-agri-800 shadow-sm">
                        {product.category}
                      </span>
                      {product.is_organic && (
                        <span className="bg-emerald-600 text-white px-2.5 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1 shadow-sm">
                          <Leaf className="w-3 h-3" /> Organic
                        </span>
                      )}
                    </div>

                    <div className="absolute top-3 right-3 flex items-center gap-1.5">
                      {product.verified && (
                        <span
                          className="bg-agri-700/95 text-white px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 shadow-md"
                          title="KYC Verified Grower"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" /> Verified
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(product.id);
                        }}
                        className="w-8 h-8 rounded-full bg-white/95 hover:bg-white flex items-center justify-center shadow-md transition-transform active:scale-90"
                        aria-label={isFav ? 'Remove from saved' : 'Save harvest'}
                      >
                        <Heart
                          className={`w-4 h-4 ${
                            isFav ? 'fill-rose-500 text-rose-500' : 'text-slate-500'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="absolute bottom-2.5 left-3 bg-slate-950/75 backdrop-blur-sm text-white text-[10px] font-bold px-2.5 py-1 rounded-lg">
                      {getFreshnessLabel(product.harvest_date)}
                    </div>
                  </div>

                  <div className="p-5 flex-grow flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5 gap-2">
                        <span className="flex items-center gap-1 font-semibold truncate">
                          <MapPin className="w-3.5 h-3.5 text-agri-600 shrink-0" />
                          <span className="truncate">{product.location}</span>
                        </span>
                        <span className="flex items-center gap-1 font-bold text-amber-600 shrink-0">
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" /> {product.rating}
                        </span>
                      </div>

                      <h3
                        onClick={() => onOpenProduct(product)}
                        className="text-base font-extrabold text-slate-900 group-hover:text-agri-700 transition-colors mb-1.5 cursor-pointer line-clamp-1"
                      >
                        {product.title}
                      </h3>

                      <p className="text-xs text-slate-600 line-clamp-2 mb-4 leading-relaxed">
                        {product.description}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-3.5 pt-3 border-t border-slate-100">
                        <div>
                          <span className="text-2xl font-black text-slate-900">₹{product.price}</span>
                          <span className="text-xs text-slate-500 font-semibold"> / {product.unit}</span>
                        </div>
                        <div className="text-right">
                          <div className="text-[11px] text-slate-400 font-semibold">Available</div>
                          <div
                            className={`text-xs font-extrabold ${
                              outOfStock ? 'text-red-600' : 'text-agri-700'
                            }`}
                          >
                            {outOfStock ? 'Sold Out' : `${product.quantity} ${product.unit}s`}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
                        <div className="text-xs font-bold text-slate-700 truncate">
                          {product.farmer_name}
                        </div>
                        <button
                          onClick={() => onOpenProduct(product)}
                          className="bg-agri-600 hover:bg-agri-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" /> Order / Contact
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
