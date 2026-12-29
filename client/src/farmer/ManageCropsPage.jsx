import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit3, Trash2, CheckCircle, Sprout } from 'lucide-react';
import { farmerService } from '../shared/services/farmerService';
import { resolveMediaUrl, getCropImageByName } from '../shared/services/api';
import LoadingSpinner from '../shared/components/LoadingSpinner';
import ErrorMessage from '../shared/components/ErrorMessage';

export default function ManageCropsPage({ showToast }) {
  const [crops, setCrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCrops = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await farmerService.getMyCrops();
      setCrops(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCrops();
  }, []);

  const handleMarkSold = async (id) => {
    try {
      await farmerService.markCropSold(id);
      showToast('Crop marked as SOLD.', 'success');
      loadCrops();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this crop listing permanently?')) return;
    try {
      await farmerService.deleteCrop(id);
      showToast('Crop listing deleted.', 'info');
      loadCrops();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading your crop listings..." />;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">Manage Crop Listings</h1>
          <p className="text-xs sm:text-sm text-slate-500">Edit prices, update quantities, mark as sold, or remove listings</p>
        </div>
        <Link
          to="/farmer/add-crop"
          className="bg-agri-600 hover:bg-agri-700 text-white font-bold px-5 py-2.5 rounded-xl text-sm inline-flex items-center gap-2 self-start"
        >
          <Plus className="w-4 h-4" /> Add New Crop
        </Link>
      </div>

      <ErrorMessage message={error} onRetry={loadCrops} />

      {crops.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-14 text-center space-y-3">
          <Sprout className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-lg font-extrabold text-slate-800">No crops uploaded yet</h3>
          <Link to="/farmer/add-crop" className="inline-block bg-agri-600 text-white font-bold px-5 py-2.5 rounded-xl text-sm">
            Upload Your First Crop
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {crops.map((c) => {
            const img = resolveMediaUrl(c.media?.find((m) => m.mediaType === 'IMAGE')?.mediaUrl, c.cropName);
            return (
              <div
                key={c.id}
                className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={img}
                    alt={c.cropName}
                    onError={(e) => { e.currentTarget.src = getCropImageByName(c.cropName); }}
                    className="w-20 h-20 rounded-2xl object-cover border border-slate-200 shrink-0"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-extrabold bg-agri-100 text-agri-800 px-2.5 py-0.5 rounded-full">
                        {c.categoryName}
                      </span>
                      <span
                        className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${
                          c.status === 'AVAILABLE' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {c.status}
                      </span>
                      <span className="text-xs text-slate-400">Harvest: {c.harvestDate}</span>
                    </div>
                    <h3 className="text-lg font-black text-slate-900 mt-1">
                      {c.cropName} {c.variety ? `(${c.variety})` : ''}
                    </h3>
                    <p className="text-xs text-slate-600 font-semibold">
                      ₹{c.pricePerUnit} / {c.unit} • Available: {c.quantityAvailable} {c.unit}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/farmer/edit-crop/${c.id}`}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold flex items-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </Link>
                  {c.status === 'AVAILABLE' && (
                    <button
                      type="button"
                      onClick={() => handleMarkSold(c.id)}
                      className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1.5"
                    >
                      <CheckCircle className="w-3.5 h-3.5" /> Mark Sold
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    className="p-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 border border-red-200"
                    aria-label="Delete crop"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
