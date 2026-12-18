import React from 'react';
import { Link } from 'react-router-dom';
import { Sprout, Mail, Phone, MapPin } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-agri-950 text-emerald-100 border-t border-agri-900 mt-16 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-2 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-agri-600 rounded-xl flex items-center justify-center text-white">
              <Sprout className="w-5 h-5" />
            </div>
            <span className="text-lg font-black text-white">KrishiBazaar</span>
          </div>
          <p className="text-xs text-emerald-200/80 max-w-md leading-relaxed">
            A direct Farmer-to-Customer agricultural marketplace across India with voice-assisted navigation, transparent market analytics, and direct pickup coordination.
          </p>
        </div>

        <div className="space-y-2 text-xs">
          <h4 className="font-extrabold uppercase tracking-wider text-white mb-2">Quick Links</h4>
          <Link to="/marketplace" className="block hover:text-earth-400">Crop Marketplace</Link>
          <Link to="/analytics" className="block hover:text-earth-400">Market Analytics</Link>
          <Link to="/register/farmer" className="block hover:text-earth-400">Register as Farmer</Link>
          <Link to="/register/customer" className="block hover:text-earth-400">Register as Customer</Link>
        </div>

        <div className="space-y-2 text-xs">
          <h4 className="font-extrabold uppercase tracking-wider text-white mb-2">Contact</h4>
          <div className="flex items-center gap-2 text-emerald-200/90">
            <Mail className="w-3.5 h-3.5 text-earth-400" /> support@krishibazaar.in
          </div>
          <div className="flex items-center gap-2 text-emerald-200/90">
            <Phone className="w-3.5 h-3.5 text-earth-400" /> +91 1800-000-0000 (Helpline)
          </div>
          <div className="flex items-center gap-2 text-emerald-200/90">
            <MapPin className="w-3.5 h-3.5 text-earth-400" /> Bengaluru & Pune Agri-Tech Hub
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 pt-6 border-t border-agri-900 flex flex-col sm:flex-row justify-between items-center gap-3 text-[11px] text-emerald-300/70">
        <p>© 2026 KrishiBazaar • Built with React, Spring Boot & MySQL</p>
        <p>Direct Agricultural Commerce • Rule-Based Voice Assistant & Market Insights</p>
      </div>
    </footer>
  );
}
