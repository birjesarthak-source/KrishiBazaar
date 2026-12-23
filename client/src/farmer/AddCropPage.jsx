import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Sprout, MapPin, Upload, ArrowLeft } from 'lucide-react';
import { farmerService } from '../shared/services/farmerService';
import { cropService } from '../shared/services/cropService';
import { useGeolocation } from '../shared/hooks/useGeolocation';

export default function AddCropPage({ showToast }) {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { locating, detectLocation } = useGeolocation();

  const [categories, setCategories] = useState(['Vegetables', 'Fruits', 'Grains', 'Pulses', 'Spices', 'Oilseeds']);
  const [form, setForm] = useState({
    cropName: '',
    categoryName: 'Vegetables',
    variety: '',
    quantityAvailable: '',
    unit: 'kg',
    pricePerUnit: '',
    harvestDate: new Date().toISOString().split('T')[0],
    expectedAvailabilityDate: new Date().toISOString().split('T')[0],
    cultivationType: 'CONVENTIONAL',
    description: '',
    pickupAddress: '',
    contactPhone: '',
    latitude: '',
    longitude: '',
    imageUrlText: '',
    videoUrl: '',
  });
  const [imageFiles, setImageFiles] = useState([]);
  const [videoFile, setVideoFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    cropService.getCategories().then((res) => {
      if (res.data?.length) setCategories(res.data.map((c) => c.name));
    }).catch(() => {});

    if (isEdit) {
      cropService.getCropById(id).then((res) => {
        const c = res.data;
        const firstImg = c.media?.find((m) => m.mediaType === 'IMAGE')?.mediaUrl || '';
        const firstVid = c.media?.find((m) => m.mediaType === 'VIDEO')?.mediaUrl || '';
        setForm({
          cropName: c.cropName || '',
          categoryName: c.categoryName || 'Vegetables',
          variety: c.variety || '',
          quantityAvailable: String(c.quantityAvailable ?? ''),
          unit: c.unit || 'kg',
          pricePerUnit: String(c.pricePerUnit ?? ''),
          harvestDate: c.harvestDate || '',
          expectedAvailabilityDate: c.expectedAvailabilityDate || '',
          cultivationType: c.cultivationType || 'CONVENTIONAL',
          description: c.description || '',
          pickupAddress: c.pickupLocationDisplay || '',
          contactPhone: c.contactPhone || '',
          latitude: c.latitude != null ? String(c.latitude) : '',
          longitude: c.longitude != null ? String(c.longitude) : '',
          imageUrlText: firstImg,
          videoUrl: firstVid,
        });
      }).catch(() => showToast('Could not load crop for editing.', 'error'));
    }
  }, [id, isEdit, showToast]);

  const handleGps = async () => {
    try {
      const c = await detectLocation();
      setForm((prev) => ({
        ...prev,
        latitude: String(c.latitude),
        longitude: String(c.longitude),
      }));
      showToast('GPS coordinates captured!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (isEdit) {
        await farmerService.updateCrop(id, {
          cropName: form.cropName,
          categoryName: form.categoryName,
          variety: form.variety,
          quantityAvailable: Number(form.quantityAvailable),
          unit: form.unit,
          pricePerUnit: Number(form.pricePerUnit),
          harvestDate: form.harvestDate,
          expectedAvailabilityDate: form.expectedAvailabilityDate || null,
          cultivationType: form.cultivationType,
          description: form.description,
          pickupAddress: form.pickupAddress,
          contactPhone: form.contactPhone,
          latitude: form.latitude ? Number(form.latitude) : null,
          longitude: form.longitude ? Number(form.longitude) : null,
          imageUrls: form.imageUrlText ? [form.imageUrlText] : [],
          videoUrl: form.videoUrl || null,
        });
        showToast('Crop listing updated!', 'success');
      } else {
        const fd = new FormData();
        fd.append('cropName', form.cropName);
        fd.append('categoryName', form.categoryName);
        if (form.variety) fd.append('variety', form.variety);
        fd.append('quantityAvailable', form.quantityAvailable);
        fd.append('unit', form.unit);
        fd.append('pricePerUnit', form.pricePerUnit);
        fd.append('harvestDate', form.harvestDate);
        if (form.expectedAvailabilityDate) fd.append('expectedAvailabilityDate', form.expectedAvailabilityDate);
        fd.append('cultivationType', form.cultivationType);
        fd.append('description', form.description);
        if (form.pickupAddress) fd.append('pickupAddress', form.pickupAddress);
        if (form.contactPhone) fd.append('contactPhone', form.contactPhone);
        if (form.latitude) fd.append('latitude', form.latitude);
        if (form.longitude) fd.append('longitude', form.longitude);
        if (form.imageUrlText) fd.append('imageUrls', form.imageUrlText);
        if (form.videoUrl) fd.append('videoUrl', form.videoUrl);
        imageFiles.forEach((file) => fd.append('images', file));
        if (videoFile) fd.append('video', videoFile);

        await farmerService.createCropMultipart(fd);
        showToast('Crop listing published to marketplace!', 'success');
      }
      navigate('/farmer/manage-crops');
    } catch (err) {
      showToast(err.message || 'Could not save crop listing.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="text-xs font-bold text-slate-600 hover:text-agri-700 flex items-center gap-1"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="bg-white rounded-3xl border border-slate-200 p-7 shadow-xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-agri-100 text-agri-700 flex items-center justify-center">
            <Sprout className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900">
              {isEdit ? 'Edit Crop Listing' : 'Add New Crop Listing'}
            </h1>
            <p className="text-xs text-slate-500">Provide harvest, pricing, media, and pickup details</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Crop Name *</label>
              <input
                type="text"
                required
                placeholder="Tomato"
                value={form.cropName}
                onChange={(e) => setForm({ ...form, cropName: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Category *</label>
              <select
                value={form.categoryName}
                onChange={(e) => setForm({ ...form, categoryName: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Variety</label>
              <input
                type="text"
                placeholder="Nattu Desi"
                value={form.variety}
                onChange={(e) => setForm({ ...form, variety: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Quantity *</label>
              <input
                type="number"
                required
                min="0.1"
                step="any"
                value={form.quantityAvailable}
                onChange={(e) => setForm({ ...form, quantityAvailable: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Unit *</label>
              <select
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold"
              >
                <option value="kg">kg</option>
                <option value="quintal">quintal</option>
                <option value="tonne">tonne</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Price / Unit (₹) *</label>
              <input
                type="number"
                required
                min="1"
                step="any"
                value={form.pricePerUnit}
                onChange={(e) => setForm({ ...form, pricePerUnit: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Cultivation</label>
              <select
                value={form.cultivationType}
                onChange={(e) => setForm({ ...form, cultivationType: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold"
              >
                <option value="CONVENTIONAL">Conventional</option>
                <option value="ORGANIC">Organic</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Harvest Date *</label>
              <input
                type="date"
                required
                value={form.harvestDate}
                onChange={(e) => setForm({ ...form, harvestDate: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Expected Availability Date</label>
              <input
                type="date"
                value={form.expectedAvailabilityDate}
                onChange={(e) => setForm({ ...form, expectedAvailabilityDate: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Description</label>
            <textarea
              rows="3"
              placeholder="Share crop quality, freshness, grading, and storage details..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Pickup Address</label>
              <input
                type="text"
                placeholder="Leave blank to use registered farm address"
                value={form.pickupAddress}
                onChange={(e) => setForm({ ...form, pickupAddress: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Contact Phone</label>
              <input
                type="tel"
                placeholder="Leave blank to use registered mobile"
                value={form.contactPhone}
                onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {/* Media Section */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="text-xs font-extrabold text-slate-800">Crop Photographs & Video</div>
            {!isEdit && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="cursor-pointer bg-white border border-dashed border-slate-300 rounded-xl p-3 text-xs font-semibold text-slate-700 flex items-center gap-2">
                  <Upload className="w-4 h-4 text-agri-600" />
                  <span>{imageFiles.length ? `${imageFiles.length} image(s) selected` : 'Upload Crop Photos (multiple)'}</span>
                  <input
                    type="file"
                    multiple
                    accept=".jpg,.jpeg,.png,.webp"
                    onChange={(e) => setImageFiles(Array.from(e.target.files || []))}
                    className="hidden"
                  />
                </label>
                <label className="cursor-pointer bg-white border border-dashed border-slate-300 rounded-xl p-3 text-xs font-semibold text-slate-700 flex items-center gap-2">
                  <Upload className="w-4 h-4 text-agri-600" />
                  <span>{videoFile ? videoFile.name : 'Upload Crop Video (MP4/WEBM)'}</span>
                  <input
                    type="file"
                    accept=".mp4,.webm,.mov"
                    onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Or paste Image URL (https://...)"
                value={form.imageUrlText}
                onChange={(e) => setForm({ ...form, imageUrlText: e.target.value })}
                className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Or paste Video URL (optional)"
                value={form.videoUrl}
                onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
                className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs"
              />
            </div>
          </div>

          {/* Farm GPS */}
          <div className="bg-agri-50/70 border border-agri-200 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-agri-900">Crop Location Coordinates (Optional)</span>
              <button
                type="button"
                onClick={handleGps}
                disabled={locating}
                className="bg-agri-600 text-white text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1"
              >
                <MapPin className="w-3.5 h-3.5" /> {locating ? 'Locating...' : 'Detect GPS'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                step="any"
                placeholder="Latitude"
                value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs"
              />
              <input
                type="number"
                step="any"
                placeholder="Longitude"
                value={form.longitude}
                onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-agri-600 hover:bg-agri-700 disabled:bg-slate-300 text-white font-bold py-3.5 rounded-xl shadow-lg text-sm"
          >
            {submitting ? 'Saving...' : isEdit ? 'Update Crop Listing' : 'Publish Crop Listing'}
          </button>
        </form>
      </div>
    </div>
  );
}
