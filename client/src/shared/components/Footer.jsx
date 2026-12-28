import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, ArrowUpRight } from 'lucide-react';
import KrishiLogo from './KrishiLogo';

export default function Footer() {
  return (
    <footer className="bg-agri-950 text-sage-200 border-t border-agri-900 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-5 space-y-4">
          <KrishiLogo variant="light" showTagline size="lg" />
          <p className="text-sm text-sage-300 max-w-sm leading-relaxed">
            Reimagining agricultural trade across Karnataka — direct farm-gate connections, transparent APMC intelligence, and multilingual voice assistance.
          </p>
          <span className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-wider uppercase text-gold-300 border border-agri-800 bg-agri-900/70 px-3 py-1.5 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Phase 1 · Karnataka (31 Districts)
          </span>
        </div>

        <div className="md:col-span-2 space-y-3 text-sm">
          <h4 className="font-semibold text-ivory text-xs uppercase tracking-[0.14em] mb-3">
            Platform
          </h4>
          <Link to="/marketplace" className="block text-sage-300 hover:text-gold-300 transition-colors">Marketplace</Link>
          <Link to="/analytics" className="block text-sage-300 hover:text-gold-300 transition-colors">Market Insights</Link>
          <Link to="/analytics?tab=weather" className="block text-sage-300 hover:text-gold-300 transition-colors">Weather Outlook</Link>
          <Link to="/analytics?tab=recommendations" className="block text-sage-300 hover:text-gold-300 transition-colors">Crop Advisory</Link>
        </div>

        <div className="md:col-span-2 space-y-3 text-sm">
          <h4 className="font-semibold text-ivory text-xs uppercase tracking-[0.14em] mb-3">
            Get Started
          </h4>
          <Link to="/register/farmer" className="inline-flex items-center gap-1 text-sage-300 hover:text-gold-300 transition-colors">
            Sell Harvest <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
          <Link to="/register/customer" className="block text-sage-300 hover:text-gold-300 transition-colors">Buy Direct</Link>
          <Link to="/login" className="block text-sage-300 hover:text-gold-300 transition-colors">Sign In</Link>
        </div>

        <div className="md:col-span-3 space-y-3 text-sm">
          <h4 className="font-semibold text-ivory text-xs uppercase tracking-[0.14em] mb-3">
            Support
          </h4>
          <div className="flex items-center gap-2.5 text-sage-300">
            <Mail className="w-4 h-4 text-gold-400 shrink-0" /> support@krishibazaar.in
          </div>
          <div className="flex items-center gap-2.5 text-sage-300">
            <Phone className="w-4 h-4 text-gold-400 shrink-0" /> +91 1800-000-0000
          </div>
          <div className="flex items-center gap-2.5 text-sage-300">
            <MapPin className="w-4 h-4 text-gold-400 shrink-0" /> Bengaluru & Kolar, Karnataka
          </div>
        </div>
      </div>

      <div className="border-t border-agri-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-sage-400">
          <p>© 2026 KrishiBazaar. Built for direct Indian agricultural commerce.</p>
          <p>English · हिंदी · ಕನ್ನಡ Voice Enabled</p>
        </div>
      </div>
    </footer>
  );
}
