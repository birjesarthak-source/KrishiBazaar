import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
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
  state: '',
  district: '',
  minPrice: '',
  maxPrice: '',
  minQuantity: '',
  cultivationType: '',
  maxDistanceKm: '',
  sortBy: 'recent',
};

export default function MarketplacePage({ showToast }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isCustomer } = useAuth();
  const { locating, detectLocation } = useGeolocation();

  const [query, setQuery] = useState(searchParams.get('query') || '');
  const [filters, setFilters] = useState({
    ...INITIAL_FILTERS,
    state: searchParams.get('state') || '',
  });
  const [coords, setCoords] = useState(null);

  const [categories, setCategories] = useState([]);
  const [crops, setCrops] = useState([]);
  const [favouriteIds, setFavouriteIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Sync if Voice Assistant updates URL searchParams while already on /marketplace
  useEffect(() => {
    const qParam = searchParams.get('query');
    const stParam = searchParams.get('state');
    if (qParam !== null) setQuery(qParam);
    if (stParam !== null) setFilters((prev) => ({ ...prev, state: stParam }));
  }, [searchParams]);

  useEffect(() => {
    cropService.getCategories().then((res) => setCategories(res.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isCustomer) {
      setFavouriteIds([]);
      return;
    }
    customerService.getFavourites()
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
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-agri-700">Direct Farm-Gate Produce</span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">Crop Marketplace</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Search, filter by state/district/distance, compare prices, and contact farmers directly.
          </p>
        </div>
        <SearchBar
          value={query}
          onChange={setQuery}
          onSubmit={fetchCrops}
          className="w-full md:w-96"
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
        <LoadingSpinner label="Searching fresh harvests..." />
      ) : crops.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-14 text-center space-y-3">
          <Sparkles className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-lg font-extrabold text-slate-800">No crops matched your filters</h3>
          <p className="text-xs text-slate-500">Try clearing the state/price filters or search for another crop.</p>
          <button
            type="button"
            onClick={handleReset}
            className="bg-agri-600 text-white font-bold px-5 py-2.5 rounded-xl text-sm"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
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
