import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Plus, Edit3, Trash2, CheckCircle, Sprout } from 'lucide-react';
import { farmerService } from '../shared/services/farmerService';
import { resolveMediaUrl, FALLBACK_CROP_IMAGE } from '../shared/services/api';
import LoadingSpinner from '../shared/components/LoadingSpinner';
import ErrorMessage from '../shared/components/ErrorMessage';
import { localizeCropName, localizeUnit } from '../i18n/localizeData';

export default function ManageCropsPage({ showToast }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'kn' ? 'kn' : 'en';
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
    if (!window.confirm(t('manageCropsPage.deleteConfirm'))) return;
    try {
      await farmerService.deleteCrop(id);
      showToast('Crop listing deleted.', 'info');
      loadCrops();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label={t('manageCropsPage.loading')} />;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="relative overflow-hidden bg-gradient-to-br from-agri-950 via-agri-900 to-agri-700 text-ivory rounded-[24px] p-6 sm:p-8 shadow-editorial flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="bg-grid-pattern absolute inset-0 opacity-35 pointer-events-none" />
        <div className="relative space-y-1.5">
          <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/20 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.14em] text-gold-300">
            {t('farmerStudio')}
          </span>
          <h1 className="font-display text-3xl font-semibold text-ivory">{t('manageCropsPage.title')}</h1>
          <p className="text-sm text-sage-200">
            {t('manageCropsPage.subtitle')}
          </p>
        </div>
        <Link
          to="/farmer/add-crop"
          className="relative bg-terracotta-500 hover:bg-terracotta-600 text-ivory font-semibold px-5 py-2.5 rounded-full text-sm inline-flex items-center gap-2 self-start transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" /> {t('manageCropsPage.addHarvest')}
        </Link>
      </div>

      <ErrorMessage message={error} onRetry={loadCrops} />

      {crops.length === 0 ? (
        <div className="bg-white rounded-2xl border border-line p-14 text-center space-y-3 shadow-card">
          <Sprout className="w-10 h-10 text-sage-300 mx-auto" />
          <h3 className="font-display text-xl font-semibold text-charcoal">{t('manageCropsPage.empty')}</h3>
          <Link to="/farmer/add-crop" className="inline-block bg-agri-900 text-ivory font-semibold px-6 py-2.5 rounded-full text-sm">
            {t('manageCropsPage.uploadFirst')}
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {crops.map((c) => {
            const img = resolveMediaUrl(c.media?.find((m) => m.mediaType === 'IMAGE')?.mediaUrl);
            return (
              <div
                key={c.id}
                className="bg-white rounded-2xl border border-line p-4 sm:p-5 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={img}
                    alt={c.cropName}
                    onError={(e) => { e.currentTarget.src = FALLBACK_CROP_IMAGE; }}
                    className="w-20 h-20 rounded-xl object-cover border border-line shrink-0"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-agri-50 text-agri-800 px-2.5 py-0.5 rounded-full">
                        {t(`common.categories.${c.categoryName}`, c.categoryName)}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                          c.status === 'AVAILABLE' ? 'bg-agri-900 text-gold-300' : 'bg-sand text-sage-600'
                        }`}
                      >
                        {t(`common.status.${c.status}`, c.status)}
                      </span>
                      <span className="text-xs text-sage-400">{t('manageCropsPage.harvestLabel', { date: c.harvestDate })}</span>
                    </div>
                    <h3 className="font-display text-xl font-semibold text-charcoal mt-1">
                      {localizeCropName(c.cropName, lang)} {c.variety ? `(${c.variety})` : ''}
                    </h3>
                    <p className="text-xs text-sage-600 font-semibold">
                      ₹{c.pricePerUnit} / {localizeUnit(c.unit, lang)} · {t('manageCropsPage.availableLabel', { qty: c.quantityAvailable, unit: localizeUnit(c.unit, lang) })}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/farmer/edit-crop/${c.id}`}
                    className="px-4 py-2 rounded-full border border-line bg-cream hover:bg-sand text-xs font-semibold text-charcoal inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> {t('common.edit')}
                  </Link>
                  {c.status === 'AVAILABLE' && (
                    <button
                      type="button"
                      onClick={() => handleMarkSold(c.id)}
                      className="px-4 py-2 rounded-full bg-agri-50 hover:bg-agri-100 text-agri-900 border border-agri-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <CheckCircle className="w-3.5 h-3.5" /> {t('manageCropsPage.markSold')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    className="p-2 rounded-full bg-terracotta-50 hover:bg-terracotta-100 text-terracotta-600 border border-terracotta-200 transition-colors"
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
