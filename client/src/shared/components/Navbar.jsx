import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Sprout,
  Mic,
  Menu,
  X,
  LogOut,
  ShoppingBag,
  BarChart3,
  LayoutDashboard,
  Home,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export default function Navbar({ onToggleVoice, voiceOpen }) {
  const { user, isAuthenticated, isFarmer, isCustomer, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `px-3.5 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
      isActive ? 'bg-white text-agri-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
    }`;

  return (
    <header className="bg-white/95 backdrop-blur-md border-b border-slate-200/90 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-11 h-11 bg-gradient-to-br from-agri-500 to-agri-800 rounded-2xl flex items-center justify-center text-white shadow-md shadow-agri-600/20 group-hover:scale-105 transition-transform">
            <Sprout className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xl font-black text-slate-900 tracking-tight block leading-none">
              Krishi<span className="text-agri-600">Bazaar</span>
            </span>
            <span className="text-[11px] font-bold text-agri-700">Direct Farm Marketplace</span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1 bg-slate-100 p-1.5 rounded-2xl border border-slate-200/70">
          <NavLink to="/" end className={navLinkClass}>
            <Home className="w-4 h-4" /> Home
          </NavLink>
          <NavLink to="/marketplace" className={navLinkClass}>
            <ShoppingBag className="w-4 h-4" /> Marketplace
          </NavLink>
          <NavLink to="/analytics" className={navLinkClass}>
            <BarChart3 className="w-4 h-4" /> Analytics
          </NavLink>
          {isFarmer && (
            <NavLink to="/farmer/dashboard" className={navLinkClass}>
              <LayoutDashboard className="w-4 h-4" /> Farmer Hub
            </NavLink>
          )}
          {isCustomer && (
            <NavLink to="/customer/dashboard" className={navLinkClass}>
              <LayoutDashboard className="w-4 h-4" /> Customer Hub
            </NavLink>
          )}
        </nav>

        {/* Actions: Voice Mic + Auth */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleVoice}
            className={`px-3 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-all border ${
              voiceOpen
                ? 'bg-earth-400 text-slate-950 border-earth-500 shadow-md'
                : 'bg-agri-50 hover:bg-agri-100 text-agri-800 border-agri-200'
            }`}
            title="Open Voice Assistant"
          >
            <Mic className="w-4 h-4" />
            <span className="hidden sm:inline">Voice Assistant</span>
          </button>

          {isAuthenticated ? (
            <div className="flex items-center gap-2 bg-slate-100 border border-slate-200 pl-2.5 pr-2 py-1.5 rounded-xl">
              <div className="w-7 h-7 rounded-lg bg-agri-600 text-white font-extrabold text-xs flex items-center justify-center">
                {user.fullName?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div className="hidden sm:block text-left">
                <div className="text-xs font-extrabold text-slate-900 leading-tight max-w-[110px] truncate">
                  {user.fullName}
                </div>
                <div className="text-[10px] font-bold text-agri-700 uppercase">{user.role}</div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/login"
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Login
              </Link>
              <Link
                to="/register/farmer"
                className="px-3.5 py-2 rounded-xl bg-agri-600 hover:bg-agri-700 text-white text-xs font-bold shadow-sm"
              >
                Register
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2 shadow-lg">
          <Link to="/" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-xl text-sm font-bold text-slate-700 hover:bg-agri-50">
            Home
          </Link>
          <Link to="/marketplace" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-xl text-sm font-bold text-slate-700 hover:bg-agri-50">
            Marketplace
          </Link>
          <Link to="/analytics" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-xl text-sm font-bold text-slate-700 hover:bg-agri-50">
            Analytics Dashboard
          </Link>
          {isFarmer && (
            <Link to="/farmer/dashboard" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-xl text-sm font-bold text-agri-700 bg-agri-50">
              Farmer Hub
            </Link>
          )}
          {isCustomer && (
            <Link to="/customer/dashboard" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-xl text-sm font-bold text-agri-700 bg-agri-50">
              Customer Hub
            </Link>
          )}
          {!isAuthenticated && (
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
              <Link to="/login" onClick={() => setMobileOpen(false)} className="text-center py-2 rounded-xl border border-slate-200 text-xs font-bold">
                Login
              </Link>
              <Link to="/register/farmer" onClick={() => setMobileOpen(false)} className="text-center py-2 rounded-xl bg-agri-600 text-white text-xs font-bold">
                Farmer Sign Up
              </Link>
              <Link to="/register/customer" onClick={() => setMobileOpen(false)} className="text-center py-2 rounded-xl bg-earth-500 text-slate-950 text-xs font-bold">
                Buyer Sign Up
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
