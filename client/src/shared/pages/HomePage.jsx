import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  Mic,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  Quote,
  Scale,
  Eye,
  Lock,
} from 'lucide-react';
import { authService } from '../services/authService';
import { cropService } from '../services/cropService';
import { REGION_CONFIG } from '../../config/regionConfig';
import SearchBar from '../components/SearchBar';
import CropCard from '../components/CropCard';

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=1400&q=85';

const DIRECT_TRADE_IMAGE =
  'https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=1200&q=80';

const CATEGORY_PHOTOS = {
  Vegetables: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=75',
  Fruits: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=600&q=75',
  Grains: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=600&q=75',
  Pulses: 'https://images.unsplash.com/photo-1515543904379-3d757abe72e5?auto=format&fit=crop&w=600&q=75',
  Spices: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=600&q=75',
  Oilseeds: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=600&q=75',
};

const FARMER_STORIES = [
  {
    name: 'Basavaraj Gowda',
    region: 'Malur, Kolar',
    crop: 'Desi Tomato & Groundnut',
    quote:
      'Checking live APMC prices alongside direct buyer enquiries helps me price my harvest fairly before it even leaves the farm gate.',
  },
  {
    name: 'Lakshmi Devi',
    region: 'Nanjangud, Mysuru',
    crop: 'Banana & Turmeric',
    quote:
      'The Kannada voice assistant makes it simple to check daily mandi rates hands-free while sorting crates in the morning.',
  },
  {
    name: 'Shivanand Patil',
    region: 'Gokak, Belagavi',
    crop: 'Onion & Sugarcane',
    quote:
      'Buyers see my exact district, harvest date, and cultivation style up front — no guesswork, just honest calls and pickups.',
  },
];

export default function HomePage({ onOpenVoice }) {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [stats, setStats] = useState({
    registeredFarmers: 0,
    availableCrops: 0,
    successfulConnections: 0,
  });
  const [crops, setCrops] = useState([]);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    authService.getPlatformStats().then((res) => setStats(res.data || {})).catch(() => {});
    cropService.getAllCrops().then((res) => setCrops(res.data || [])).catch(() => {});
    cropService.getCategories().then((res) => setCategories(res.data || [])).catch(() => {});
  }, []);

  const handleSearch = (val) => {
    const q = (val || '').trim();
    navigate(q ? `/marketplace?query=${encodeURIComponent(q)}` : '/marketplace');
  };

  const featuredCrops = crops.slice(0, 4);
  const recentCrops = crops.length > 4 ? crops.slice(2, 6) : crops.slice(0, 4);

  return (
    <div className="bg-cream">
      {/* 1. EDITORIAL SPLIT HERO */}
      <section className="relative overflow-hidden border-b border-line bg-warm-grid">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 lg:py-10">
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-agri-950 via-agri-900 to-agri-800 text-ivory p-7 sm:p-11 lg:p-14 shadow-editorial grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="bg-grid-pattern absolute inset-0 opacity-35 pointer-events-none" />
            <div className="absolute -top-24 -left-16 w-72 h-72 bg-agri-600/30 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 right-10 w-80 h-80 bg-gold-400/15 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-gold-300 bg-white/10 border border-white/20 px-3.5 py-1.5 rounded-full backdrop-blur-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
                {REGION_CONFIG.phaseLabel}
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-semibold text-ivory tracking-[-0.025em] leading-[1.06]">
                From Indian soil,{' '}
                <span className="text-gold-300 italic">directly</span> to your table.
              </h1>

              <p className="text-base sm:text-[17px] text-sage-200 leading-relaxed max-w-xl">
                KrishiBazaar pairs Karnataka growers directly with buyers — transparent farm-gate pricing, live APMC market intelligence, local weather forecasts, and English, Hindi &amp; Kannada voice guidance.
              </p>

              <SearchBar
                value={searchTerm}
                onChange={setSearchTerm}
                onSubmit={handleSearch}
                className="max-w-lg"
              />

              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-sage-300 font-medium mr-1">Popular:</span>
                {['Tomato', 'Ragi', 'Red Onion', 'Byadgi Red Chilli', 'Mango'].map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => handleSearch(term)}
                    className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-ivory/90 font-medium transition-colors"
                  >
                    {term}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/marketplace"
                  className="inline-flex items-center gap-2 bg-terracotta-500 hover:bg-terracotta-600 text-ivory font-semibold px-6 py-3 rounded-full text-sm shadow-md transition-all"
                >
                  <ShoppingBag className="w-4 h-4" /> Shop Direct Harvests
                </Link>
                <Link
                  to="/register/farmer"
                  className="inline-flex items-center gap-2 bg-ivory hover:bg-sand text-agri-900 font-semibold px-6 py-3 rounded-full text-sm transition-all"
                >
                  <Sprout className="w-4 h-4 text-terracotta-600" /> Sell as a Farmer
                </Link>
              </div>

              {/* Quiet live DB strip */}
              <div className="flex flex-wrap items-center gap-x-7 gap-y-3 pt-5 border-t border-white/15 max-w-lg">
                <div>
                  <div className="font-display text-2xl font-bold text-gold-300 leading-none">
                    {stats.registeredFarmers}
                  </div>
                  <div className="text-[11px] font-medium text-sage-200 mt-1">Verified Growers</div>
                </div>
                <div className="w-px h-7 bg-white/20 hidden sm:block" />
                <div>
                  <div className="font-display text-2xl font-bold text-ivory leading-none">
                    {stats.availableCrops}
                  </div>
                  <div className="text-[11px] font-medium text-sage-200 mt-1">Live Crop Lots</div>
                </div>
                <div className="w-px h-7 bg-white/20 hidden sm:block" />
                <div>
                  <div className="font-display text-2xl font-bold text-ivory leading-none">
                    31
                  </div>
                  <div className="text-[11px] font-medium text-sage-200 mt-1">Karnataka Districts</div>
                </div>
              </div>
            </div>

            {/* Right Editorial Photography */}
            <div className="relative z-10 lg:col-span-6">
              <div className="relative rounded-[24px] overflow-hidden border border-white/15 shadow-2xl aspect-[4/3] sm:aspect-[5/4] bg-agri-950">
                <img
                  src={HERO_IMAGE}
                  alt="Golden agricultural harvest fields in India"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-agri-950/65 via-transparent to-transparent" />

                <div className="absolute bottom-5 left-5 right-5 sm:right-auto sm:max-w-xs bg-ivory/95 backdrop-blur-md border border-white/70 rounded-2xl p-4 shadow-lg">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-terracotta-600">
                        Live Intelligence
                      </p>
                      <p className="text-sm font-bold text-charcoal mt-0.5">
                        41 Karnataka APMCs &amp; 7-Day Weather
                      </p>
                    </div>
                    <Link
                      to="/analytics"
                      className="w-9 h-9 rounded-full bg-agri-900 text-gold-300 flex items-center justify-center shrink-0 hover:bg-terracotta-600 hover:text-ivory transition-colors"
                      aria-label="Open Market Insights"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. POPULAR CATEGORIES */}
      {categories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-terracotta-600">
                Browse by Harvest
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-charcoal mt-1">
                Popular Categories
              </h2>
            </div>
            <Link
              to="/marketplace"
              className="text-sm font-semibold text-agri-800 hover:text-terracotta-600 inline-flex items-center gap-1 transition-colors"
            >
              All produce <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/marketplace?category=${encodeURIComponent(cat.name)}`}
                className="group bg-white rounded-2xl border border-line overflow-hidden shadow-card hover:shadow-editorial hover:-translate-y-0.5 transition-all"
              >
                <div className="aspect-[4/3] overflow-hidden bg-sand">
                  <img
                    src={CATEGORY_PHOTOS[cat.name] || CATEGORY_PHOTOS.Vegetables}
                    alt={cat.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-3 text-center">
                  <span className="text-sm font-semibold text-charcoal group-hover:text-agri-700 transition-colors">
                    {cat.name}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 3. FEATURED CROPS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-terracotta-600">
              Handpicked Daily
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-charcoal mt-1">
              Featured Farm Listings
            </h2>
          </div>
          <Link
            to="/marketplace"
            className="text-sm font-semibold text-agri-800 hover:text-terracotta-600 inline-flex items-center gap-1 transition-colors"
          >
            Explore marketplace <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featuredCrops.map((crop) => (
            <CropCard key={crop.id} crop={crop} onContact={() => navigate(`/crops/${crop.id}`)} />
          ))}
        </div>
      </section>

      {/* 4. HOW KRISHIBAZAAR WORKS */}
      <section id="about" className="bg-sand/70 border-y border-line py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-terracotta-600">
                How It Works
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-charcoal mt-1 leading-tight">
                Three honest steps from farm gate to kitchen.
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenVoice}
              className="self-start md:self-auto inline-flex items-center gap-2 text-xs font-semibold text-agri-900 bg-white border border-line hover:border-agri-300 px-4 py-2.5 rounded-full shadow-sm transition-colors"
            >
              <Mic className="w-3.5 h-3.5 text-terracotta-500" />
              Try in English, हिंदी, or ಕನ್ನಡ
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                num: '01',
                icon: Sprout,
                title: 'Growers list fresh harvests',
                desc: 'Farmers upload photos, videos, harvest dates, quantities, and set their own price — with full control over farm location privacy.',
              },
              {
                num: '02',
                icon: ShoppingBag,
                title: 'Buyers connect directly',
                desc: 'Discover crops by district, organic status, or distance. Call, message on WhatsApp, send an enquiry, or place a pickup order.',
              },
              {
                num: '03',
                icon: BarChart3,
                title: 'Live data guides every season',
                desc: 'Real Karnataka APMC mandi prices, 7-day district weather, and agro-climatic advisories help plan what and when to harvest.',
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="bg-white rounded-2xl border border-line border-t-4 border-t-agri-900 p-6 shadow-card space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-agri-50 border border-agri-200 text-agri-800 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="font-display text-3xl font-semibold text-terracotta-500">
                      {step.num}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-charcoal">{step.title}</h3>
                  <p className="text-sm text-sage-600 leading-relaxed">{step.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. WHY BUY DIRECT (Editorial Split) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <div className="rounded-[24px] overflow-hidden border border-line shadow-editorial aspect-[4/5] bg-sand">
              <img
                src={DIRECT_TRADE_IMAGE}
                alt="Fresh local farm produce market"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-8">
            <div className="space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-terracotta-600">
                Direct Agricultural Trade
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-charcoal leading-tight">
                Better margins for farmers. Fresher food for families.
              </h2>
              <p className="text-sm sm:text-base text-sage-600 leading-relaxed">
                By removing layers of commission agents, both sides see the real price, real harvest date, and real origin behind every sack of grain or crate of tomatoes.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-line p-6 shadow-card space-y-4">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-agri-800 bg-agri-50 px-3 py-1 rounded-full">
                  <Sprout className="w-3.5 h-3.5" /> For Farmers
                </span>
                <ul className="space-y-2.5 text-sm text-charcoal">
                  {[
                    'Keep 100% of your quoted farm-gate price',
                    'Track live Karnataka APMC benchmarks',
                    'District-specific crop & weather advice',
                    'Manage KYC & location visibility privately',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-agri-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-white rounded-2xl border border-line p-6 shadow-card space-y-4">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-terracotta-700 bg-terracotta-50 px-3 py-1 rounded-full">
                  <ShoppingBag className="w-3.5 h-3.5" /> For Buyers
                </span>
                <ul className="space-y-2.5 text-sm text-charcoal">
                  {[
                    'Direct farm-fresh harvests & organic options',
                    'Compare farm rates vs daily mandi medians',
                    'Filter nearby farms with GPS distance',
                    'Save favourites & track pickup orders',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-terracotta-500 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. RECENTLY LISTED CROPS */}
      {recentCrops.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-terracotta-600">
                Fresh Arrivals
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-charcoal mt-1">
                Recently Listed Harvests
              </h2>
            </div>
            <Link
              to="/marketplace?sortBy=recent"
              className="text-sm font-semibold text-agri-800 hover:text-terracotta-600 inline-flex items-center gap-1"
            >
              See newest <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {recentCrops.map((crop) => (
              <CropCard key={`recent-${crop.id}`} crop={crop} onContact={() => navigate(`/crops/${crop.id}`)} />
            ))}
          </div>
        </section>
      )}

      {/* 7. GROWER STORIES */}
      <section className="bg-white border-y border-line py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-terracotta-600">
              Community Voices
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-charcoal mt-1">
              Built alongside growers across Karnataka.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {FARMER_STORIES.map((story) => (
              <figure
                key={story.name}
                className="bg-cream rounded-2xl border border-line p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <Quote className="w-6 h-6 text-gold-400" />
                  <blockquote className="text-sm text-charcoal leading-relaxed">
                    "{story.quote}"
                  </blockquote>
                </div>
                <figcaption className="pt-4 border-t border-line flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-charcoal">{story.name}</div>
                    <div className="text-xs text-sage-500 inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-terracotta-500" /> {story.region}
                    </div>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-agri-800 bg-agri-50 px-2.5 py-1 rounded-full">
                    {story.crop}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* 8. TRUST & TRANSPARENCY + VOICE CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Eye,
              title: 'Transparent Market Data',
              desc: 'Official AGMARKNET mandi rates cleaned for outliers and separated clearly from demo baselines.',
            },
            {
              icon: Scale,
              title: 'Zero Hidden Commission',
              desc: 'Direct farm-to-buyer contact and pickup coordination — quoted prices stay between you and the grower.',
            },
            {
              icon: Lock,
              title: 'Privacy by Default',
              desc: 'Farmers choose whether to share exact pickup coordinates or only district-level area publicly.',
            },
          ].map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div key={pillar.title} className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-agri-50 border border-agri-100 text-agri-800 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-charcoal">{pillar.title}</h3>
                  <p className="text-xs text-sage-600 leading-relaxed">{pillar.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="relative overflow-hidden rounded-[28px] bg-agri-900 text-ivory p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8 shadow-editorial">
          <div className="bg-grid-pattern absolute inset-0 opacity-40 pointer-events-none" />
          <div className="relative space-y-2.5 max-w-xl">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-gold-300">
              <ShieldCheck className="w-4 h-4" /> Multilingual Voice &amp; Insights
            </span>
            <h3 className="font-display text-2xl sm:text-3xl font-semibold leading-tight">
              Ask today's tomato price in English, Hindi, or Kannada.
            </h3>
            <p className="text-sm text-sage-200 leading-relaxed">
              Navigate listings, compare mandi benchmarks, or check 7-day Karnataka district weather hands-free.
            </p>
          </div>
          <div className="relative flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenVoice}
              className="inline-flex items-center gap-2 bg-terracotta-500 hover:bg-terracotta-600 text-ivory font-semibold px-6 py-3 rounded-full text-sm shadow-lg transition-colors"
            >
              <Mic className="w-4 h-4" /> Open Voice Assistant
            </button>
            <Link
              to="/analytics"
              className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 text-ivory font-semibold px-6 py-3 rounded-full text-sm transition-colors"
            >
              <BarChart3 className="w-4 h-4 text-gold-300" /> View Insights
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
