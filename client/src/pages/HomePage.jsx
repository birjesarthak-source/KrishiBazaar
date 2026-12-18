import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sprout,
  ShoppingBag,
  ShieldCheck,
  TrendingUp,
  Mic,
  ArrowRight,
  Users,
  CheckCircle2,
  PhoneCall,
  MapPin,
  Mail,
} from 'lucide-react';
import { authService } from '../services/authService';
import { cropService } from '../services/cropService';
import SearchBar from '../components/SearchBar';
import CropCard from '../components/CropCard';

export default function HomePage({ onOpenVoice }) {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [stats, setStats] = useState({
    registeredFarmers: 0,
    availableCrops: 0,
    successfulConnections: 0,
  });
  const [featuredCrops, setFeaturedCrops] = useState([]);

  useEffect(() => {
    authService.getPlatformStats().then((res) => setStats(res.data || {})).catch(() => {});
    cropService.getAllCrops().then((res) => setFeaturedCrops((res.data || []).slice(0, 4))).catch(() => {});
  }, []);

  const handleSearch = (val) => {
    const q = (val || '').trim();
    navigate(q ? `/marketplace?query=${encodeURIComponent(q)}` : '/marketplace');
  };

  return (
    <div className="space-y-16 pb-8">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-agri-950 via-agri-900 to-agri-800 text-white p-7 sm:p-12 lg:p-14 shadow-2xl">
          <div className="absolute inset-0 bg-grid-pattern opacity-30 pointer-events-none" />
          <div className="absolute -right-20 -bottom-20 w-96 h-96 bg-earth-400/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-6">
              <span className="inline-flex items-center gap-2 bg-white/10 border border-white/20 text-emerald-100 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4 text-earth-400" /> Direct Farmer-to-Customer Agricultural Trading
              </span>

              <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.12]">
                Fair Prices for Farmers. Fresh Harvests for Every Home.
              </h1>

              <p className="text-emerald-100/90 text-sm sm:text-base leading-relaxed max-w-2xl">
                KrishiBazaar connects Indian farmers directly with buyers — eliminating unnecessary middlemen, offering voice-assisted navigation, and delivering transparent market demand & price analytics.
              </p>

              {/* Crop Search Bar */}
              <div className="max-w-xl">
                <SearchBar
                  value={searchTerm}
                  onChange={setSearchTerm}
                  onSubmit={handleSearch}
                  placeholder="Search crops like Tomato, Red Onion, Basmati Rice..."
                />
              </div>

              {/* Login & Registration CTA Buttons */}
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to="/register/farmer"
                  className="bg-earth-400 hover:bg-earth-500 text-slate-950 font-extrabold px-5 py-3 rounded-xl text-sm shadow-lg transition-all flex items-center gap-2"
                >
                  <Sprout className="w-4 h-4" /> Register as Farmer
                </Link>
                <Link
                  to="/register/customer"
                  className="bg-white hover:bg-emerald-50 text-agri-900 font-extrabold px-5 py-3 rounded-xl text-sm shadow-lg transition-all flex items-center gap-2"
                >
                  <ShoppingBag className="w-4 h-4 text-agri-600" /> Register as Customer
                </Link>
                <Link
                  to="/login?role=FARMER"
                  className="bg-white/10 hover:bg-white/20 border border-white/25 text-white font-bold px-4 py-3 rounded-xl text-sm transition-all"
                >
                  Farmer Login
                </Link>
                <Link
                  to="/login?role=CUSTOMER"
                  className="bg-white/10 hover:bg-white/20 border border-white/25 text-white font-bold px-4 py-3 rounded-xl text-sm transition-all"
                >
                  Customer Login
                </Link>
              </div>
            </div>

            {/* Right Live Database Stats */}
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-5 flex items-center justify-between">
                <div>
                  <div className="text-3xl font-black text-white">{stats.registeredFarmers}</div>
                  <div className="text-xs font-bold text-emerald-200 mt-0.5">Registered Farmers (Live DB)</div>
                </div>
                <Users className="w-8 h-8 text-earth-400" />
              </div>
              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-5 flex items-center justify-between">
                <div>
                  <div className="text-3xl font-black text-white">{stats.availableCrops}</div>
                  <div className="text-xs font-bold text-emerald-200 mt-0.5">Available Crop Listings</div>
                </div>
                <Sprout className="w-8 h-8 text-emerald-300" />
              </div>
              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-5 flex items-center justify-between">
                <div>
                  <div className="text-3xl font-black text-earth-400">{stats.successfulConnections}</div>
                  <div className="text-xs font-bold text-emerald-200 mt-0.5">Direct Enquiries & Orders</div>
                </div>
                <PhoneCall className="w-8 h-8 text-emerald-300" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Crop Listings */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-agri-700">Fresh from Farms</span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">Featured Crop Listings</h2>
          </div>
          <Link
            to="/marketplace"
            className="text-sm font-extrabold text-agri-700 hover:text-agri-800 inline-flex items-center gap-1.5"
          >
            Explore All Crops <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredCrops.map((crop) => (
            <CropCard
              key={crop.id}
              crop={crop}
              onContact={() => navigate(`/crops/${crop.id}`)}
            />
          ))}
        </div>
      </section>

      {/* How KrishiBazaar Works */}
      <section id="about" className="bg-agri-50/70 border-y border-agri-200/70 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-xs font-extrabold uppercase tracking-wider text-agri-700">Simple & Transparent</span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">How KrishiBazaar Works</h2>
            <p className="text-sm text-slate-600 mt-2">
              Designed to be intuitive for farmers and buyers across India, with optional voice navigation built right in.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-3xl p-6 border border-agri-200/70 shadow-sm space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-agri-100 text-agri-700 font-black flex items-center justify-center text-lg">1</div>
              <h3 className="text-lg font-extrabold text-slate-900">Farmers List Harvests</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Growers register with farm details, upload crop photos/videos, set their own price per kg/quintal/tonne, and share optional pickup coordinates.
              </p>
            </div>
            <div className="bg-white rounded-3xl p-6 border border-agri-200/70 shadow-sm space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-earth-100 text-earth-700 font-black flex items-center justify-center text-lg">2</div>
              <h3 className="text-lg font-extrabold text-slate-900">Customers Discover & Enquire</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Buyers search by crop, state, district, price, or distance — or ask the Voice Assistant — and send direct enquiries or pickup orders.
              </p>
            </div>
            <div className="bg-white rounded-3xl p-6 border border-agri-200/70 shadow-sm space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-agri-100 text-agri-700 font-black flex items-center justify-center text-lg">3</div>
              <h3 className="text-lg font-extrabold text-slate-900">Analytics Guides Next Cycle</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Real supply, customer demand signals, and historical mandi price charts help farmers plan smarter harvest timing and crop choices.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Advantages for Farmers & Customers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white rounded-3xl border border-slate-200 p-7 shadow-sm space-y-4">
          <div className="inline-flex items-center gap-2 bg-agri-100 text-agri-800 px-3 py-1 rounded-full text-xs font-extrabold">
            <Sprout className="w-4 h-4" /> Advantages for Farmers
          </div>
          <h3 className="text-xl font-black text-slate-900">Keep More Value from Every Harvest</h3>
          <ul className="space-y-2.5 text-sm text-slate-700">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-agri-600 shrink-0 mt-1" />
              <span>Set direct farm-gate prices without unnecessary intermediary deductions.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-agri-600 shrink-0 mt-1" />
              <span>Track supply vs demand and indicative crop recommendations before sowing.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-agri-600 shrink-0 mt-1" />
              <span>Control location privacy: share district area publicly or exact pickup gate on consent.</span>
            </li>
          </ul>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-7 shadow-sm space-y-4">
          <div className="inline-flex items-center gap-2 bg-earth-100 text-earth-700 px-3 py-1 rounded-full text-xs font-extrabold">
            <ShoppingBag className="w-4 h-4" /> Advantages for Customers
          </div>
          <h3 className="text-xl font-black text-slate-900">Fresh, Traceable Produce Directly from Growers</h3>
          <ul className="space-y-2.5 text-sm text-slate-700">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-earth-600 shrink-0 mt-1" />
              <span>Compare prices, harvest dates, organic vs conventional crops, and nearby distances.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-earth-600 shrink-0 mt-1" />
              <span>Send enquiries, coordinate direct farm pickup, and save favourites effortlessly.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-earth-600 shrink-0 mt-1" />
              <span>Navigate hands-free with the built-in Web Speech Voice Assistant.</span>
            </li>
          </ul>
        </div>
      </section>

      {/* Voice & Contact Banner */}
      <section id="contact" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-agri-800 to-agri-950 text-white rounded-3xl p-7 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-xl">
          <div className="space-y-2 max-w-xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-earth-400 uppercase tracking-wider">
              <Mic className="w-4 h-4" /> Hands-Free Assistance & Support
            </span>
            <h3 className="text-2xl font-black">Try Voice Navigation or Reach Our Team</h3>
            <p className="text-xs sm:text-sm text-emerald-100/85">
              Say "Show tomatoes" or "What is the price of Red Onion?" using the Voice Assistant, or contact our support desk for onboarding help.
            </p>
            <div className="flex flex-wrap gap-4 pt-2 text-xs text-emerald-200">
              <span className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" /> support@krishibazaar.in</span>
              <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> Bengaluru & Pune</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onOpenVoice}
              className="bg-earth-400 hover:bg-earth-500 text-slate-950 font-extrabold px-5 py-3 rounded-xl text-sm flex items-center gap-2 shadow-lg"
            >
              <Mic className="w-4 h-4" /> Launch Voice Assistant
            </button>
            <Link
              to="/analytics"
              className="bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold px-5 py-3 rounded-xl text-sm flex items-center gap-2"
            >
              <TrendingUp className="w-4 h-4" /> Open Market Analytics
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
