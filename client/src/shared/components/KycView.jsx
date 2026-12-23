import React, { useEffect, useState } from 'react';
import { ShieldCheck, FileText, Upload, CheckCircle, MapPin, Sprout } from 'lucide-react';
import { apiRequest } from '../api';

export default function KycView({ user, onKycVerified, showToast }) {
  const [aadhar, setAadhar] = useState('');
  const [pan, setPan] = useState('');
  const [location, setLocation] = useState('');
  const [land, setLand] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [kycRecord, setKycRecord] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    apiRequest(`/api/farmer/kyc/${user.id}`)
      .then((data) => {
        if (data.status === 'Verified') {
          setKycRecord(data);
          setLocation(data.farm_location || '');
          setLand(data.land_area || '');
        }
      })
      .catch(() => {});
  }, [user?.id]);

  const handleAadharChange = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 12);
    const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
    setAadhar(formatted);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const digits = aadhar.replace(/\s+/g, '');
    if (digits.length !== 12) {
      showToast('Please enter a valid 12-digit Aadhar number.', 'error');
      return;
    }
    const cleanPan = pan.trim().toUpperCase();
    if (!/^[A-Z]{5}\d{4}[A-Z]$/.test(cleanPan)) {
      showToast('PAN must be in format ABCDE1234F.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('farmer_id', user.id);
      formData.append('farmer_name', user.name);
      formData.append('aadhar_number', digits);
      formData.append('pan_number', cleanPan);
      formData.append('farm_location', location.trim());
      formData.append('land_area', land.trim());

      if (selectedFile) {
        formData.append('document', selectedFile, selectedFile.name);
      } else {
        const blob = new Blob(['Land Ownership 7/12 Verification Record'], {
          type: 'application/pdf',
        });
        formData.append('document', blob, 'Land_Ownership_7_12.pdf');
      }

      const data = await apiRequest('/api/farmer/kyc', {
        method: 'POST',
        body: formData,
      });

      setKycRecord({
        status: 'Verified',
        farm_location: data.farm_location,
        land_area: data.land_area,
        aadhar_masked: `XXXX XXXX ${digits.slice(-4)}`,
        pan_masked: `${cleanPan.slice(0, 2)}XXXXX${cleanPan.slice(-3)}`,
        document_name: selectedFile?.name || 'Land_Ownership_7_12.pdf',
      });
      onKycVerified();
      showToast('Farmer KYC verified & saved to database!', 'success');
    } catch (err) {
      showToast(err.message || 'KYC verification failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 sm:py-12 space-y-6">
      {kycRecord && kycRecord.status === 'Verified' && (
        <div className="bg-gradient-to-br from-emerald-900 to-agri-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 bg-emerald-400/20 text-emerald-200 px-3 py-1 rounded-full text-xs font-bold uppercase">
              <CheckCircle className="w-4 h-4" /> Verified Grower Certificate
            </span>
            <h3 className="text-2xl font-black">{user.name}</h3>
            <div className="flex flex-wrap gap-4 text-xs text-emerald-100/90">
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" /> {kycRecord.farm_location}
              </span>
              <span className="flex items-center gap-1">
                <Sprout className="w-3.5 h-3.5" /> {kycRecord.land_area}
              </span>
            </div>
          </div>
          <div className="bg-white/10 border border-white/15 rounded-2xl p-3.5 text-xs space-y-1 shrink-0">
            <div>
              Aadhar: <span className="font-bold">{kycRecord.aadhar_masked || 'Verified'}</span>
            </div>
            <div>
              PAN: <span className="font-bold">{kycRecord.pan_masked || 'Verified'}</span>
            </div>
            <div className="text-emerald-300 font-bold truncate max-w-[180px]">
              Doc: {kycRecord.document_name}
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-8 shadow-xl space-y-6">
        <div className="text-center max-w-lg mx-auto">
          <div className="w-14 h-14 bg-agri-100 text-agri-700 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-inner">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-black text-slate-900">
            {kycRecord ? 'Update Farm KYC Details' : 'Farmer Trust & KYC Verification'}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Verify your identity with Aadhar, PAN, and 7/12 Land Extract to earn the Verified Farmer trust badge on all listings.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Aadhar Number (12 Digits)
              </label>
              <input
                type="text"
                required
                placeholder="4829 1048 2910"
                value={aadhar}
                onChange={(e) => handleAadharChange(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold focus:outline-none focus:border-agri-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                PAN Number
              </label>
              <input
                type="text"
                required
                maxLength={10}
                placeholder="ABCDE1234F"
                value={pan}
                onChange={(e) => setPan(e.target.value.toUpperCase())}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold uppercase focus:outline-none focus:border-agri-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Farm Location / District
              </label>
              <input
                type="text"
                required
                placeholder="Nashik, Maharashtra"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-agri-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Agricultural Land Area
              </label>
              <input
                type="text"
                required
                placeholder="e.g. 5 Acres"
                value={land}
                onChange={(e) => setLand(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-agri-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Land Ownership Document / 7/12 Extract
            </label>
            <label className="border-2 border-dashed border-slate-300 hover:border-agri-500 rounded-2xl p-6 text-center bg-slate-50 hover:bg-agri-50/40 transition-colors cursor-pointer block">
              <Upload className="w-7 h-7 text-agri-600 mx-auto mb-2" />
              <div className="text-xs font-bold text-slate-800">
                {selectedFile
                  ? `Selected: ${selectedFile.name}`
                  : 'Click to upload 7/12 Land Extract (PDF, JPG, PNG)'}
              </div>
              <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-center gap-1">
                <FileText className="w-3.5 h-3.5" />
                {selectedFile ? 'Ready to verify' : 'Optional for quick demo — auto-generates sample PDF if omitted'}
              </div>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-agri-600 hover:bg-agri-700 disabled:bg-slate-300 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-agri-600/20 transition-all text-sm"
          >
            {submitting
              ? 'Verifying Credentials...'
              : kycRecord
              ? 'Update & Re-Verify KYC'
              : 'Submit KYC for Verification'}
          </button>
        </form>
      </div>
    </div>
  );
}
