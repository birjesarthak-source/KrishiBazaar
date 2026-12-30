import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Sparkles } from 'lucide-react';
import { REGION_CONFIG } from '../config/regionConfig';
import { cropService } from '../shared/services/cropService';
import { customerService } from '../shared/services/customerService';
import { useAuth } from '../shared/hooks/useAuth';
import { useGeolocation } from '../shared/hooks/useGeolocation';
import SearchBar from '../shared/components/SearchBar';
import FilterPanel from '../shared/components/FilterPanel';
import CropCard from '../shared/components/CropCard';
import LoadingSpinner from '../shared/components/LoadingSpinner';
import ErrorMessage from '../shared/components/ErrorMessage';

const INITIAL_FILTERS = {
  category: 'All',
  state: REGION_CONFIG.state,
  district: '',
  minPrice: '',
  maxPrice: '',
  minQuantity: '',
  cultivationType: '',
  maxDistanceKm: '',
  sortBy: 'recent',
};

export default function MarketplacePage({ showToast }) {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isCustomer } = useAuth();
  const { locating, detectLocation } = useGeolocation();

  const [query, setQuery] = useState(searchParams.get('query') || '');
  const [filters, setFilters] = useState({
    ...INITIAL_FILTERS,
    category: searchParams.get('category') || 'All',
    state: searchParams.get('state') || REGION_CONFIG.state,
  });
  const [coords, setCoords] = useState(null);

  const [categories, setCategories] = useState([]);
  const [crops, setCrops] = useState([]);
  const [favouriteIds, setFavouriteIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const qParam = searchParams.get('query');
    const stParam = searchParams.get('state');
    const catParam = searchParams.get('category');
    if (qParam !== null) setQuery(qParam);
    if (stParam !== null) setFilters((prev) => ({ ...prev, state: stParam }));
    if (catParam !== null) setFilters((prev) => ({ ...prev, category: catParam }));
  }, [searchParams]);

  useEffect(() => {
    cropService.getCategories().then((res) => setCategories(res.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isCustomer) {
      setFavouriteIds([]);
      return;
    }
    customerService
      .getFavourites()
      .then((res) => setFavouriteIds((res.data || []).map((c) => c.id)))
      .catch(() => {});
  }, [isCustomer]);

  const fetchCrops = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        query: query || undefined,
        category: filters.category !== 'All' ? filters.category : undefined,
        state: filters.state || undefined,
        district: filters.district || undefined,
        minPrice: filters.minPrice || undefined,
        maxPrice: filters.maxPrice || undefined,
        minQuantity: filters.minQuantity || undefined,
        cultivationType: filters.cultivationType || undefined,
        lat: coords?.latitude,
        lng: coords?.longitude,
        maxDistanceKm: filters.maxDistanceKm || undefined,
        sortBy: filters.sortBy,
      };
      const res = await cropService.searchCrops(params);
      setCrops(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load marketplace crops.');
    } finally {
      setLoading(false);
    }
  }, [query, filters, coords]);

  useEffect(() => {
    const t = setTimeout(fetchCrops, 220);
    return () => clearTimeout(t);
  }, [fetchCrops]);

  const handleDetectNearby = async () => {
    try {
      const loc = await detectLocation();
      setCoords(loc);
      setFilters((prev) => ({
        ...prev,
        maxDistanceKm: prev.maxDistanceKm || '500',
        sortBy: 'distance',
      }));
      showToast('Location detected! Showing crops sorted by nearest distance.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleFavourite = async (cropId) => {
    if (!isCustomer) {
      showToast('Log in as a Customer to save favourite crops.', 'info');
      return;
    }
    try {
      const res = await customerService.toggleFavourite(cropId);
      const isFav = res.data?.favourited;
      setFavouriteIds((prev) =>
        isFav ? [...prev, cropId] : prev.filter((id) => id !== cropId)
      );
      showToast(isFav ? 'Added to favourites!' : 'Removed from favourites.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleReset = () => {
    setQuery('');
    setCoords(null);
    setFilters(INITIAL_FILTERS);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="relative overflow-hidden bg-gradient-to-br from-agri-950 via-agri-900 to-agri-700 text-ivory rounded-[2rem] p-6 sm:p-8 shadow-editorial flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div className="bg-grid-pattern absolute inset-0 opacity-35 pointer-events-none" />
        <div className="absolute -top-16 -right-12 w-56 h-56 bg-gold-400/20 rounded-full blur-3xl pointer-events-none" />
        <div className="relative space-y-1.5">
          <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/20 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-[0.14em] text-gold-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
            {t('marketplacePage.badge')}
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ivory tracking-tight">
            {t('marketplacePage.title')}
          </h1>
          <p className="text-sm text-sage-200">
            {loading
              ? t('marketplacePage.loading')
              : crops.length === 1
                ? t('marketplacePage.countSingular', { count: crops.length })
                : t('marketplacePage.countPlural', { count: crops.length })}
          </p>
        </div>
        <SearchBar
          value={query}
          onChange={setQuery}
          onSubmit={fetchCrops}
          className="relative w-full md:w-[400px]"
        />
      </div>

      <FilterPanel
        categories={categories}
        filters={filters}
        onChange={setFilters}
        onDetectNearby={handleDetectNearby}
        locating={locating}
        onReset={handleReset}
      />

      <ErrorMessage message={error} onRetry={fetchCrops} />

      {loading ? (
        <LoadingSpinner label={t('marketplacePage.searching')} />
      ) : crops.length === 0 ? (
        <div className="bg-white rounded-2xl border border-line p-14 text-center space-y-3 shadow-card">
          <Sparkles className="w-9 h-9 text-gold-400 mx-auto" />
          <h3 className="font-display text-xl font-semibold text-charcoal">{t('marketplacePage.emptyTitle')}</h3>
          <p className="text-sm text-sage-500">{t('marketplacePage.emptyDesc')}</p>
          <button
            type="button"
            onClick={handleReset}
            className="bg-agri-900 hover:bg-agri-800 text-ivory font-semibold px-6 py-2.5 rounded-full text-sm transition-colors"
          >
            {t('marketplacePage.resetFilters')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {crops.map((crop) => (
            <CropCard
              key={crop.id}
              crop={crop}
              isFavourite={favouriteIds.includes(crop.id)}
              onToggleFavourite={handleToggleFavourite}
              onContact={() => navigate(`/crops/${crop.id}`)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
