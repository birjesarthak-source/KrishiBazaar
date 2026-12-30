import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Mic,
  Menu,
  X,
  LogOut,
  ShoppingBag,
  BarChart3,
  LayoutDashboard,
  Home,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth';
import KrishiLogo from './KrishiLogo';
import NotificationBell from './NotificationBell';
import LanguageToggle from './LanguageToggle';

export default function Navbar({ onToggleVoice, voiceOpen }) {
  const { t } = useTranslation();
  const { user, isAuthenticated, isFarmer, isCustomer, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `relative px-3.5 py-2 rounded-full text-[13px] font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap ${
      isActive
        ? 'bg-agri-900 text-ivory shadow-sm'
        : 'text-sage-700 hover:text-charcoal hover:bg-sand/80'
    }`;

  return (
    <header className="sticky top-0 z-50 bg-ivory/90 backdrop-blur-md border-b border-line">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-4">
        {/* Unique Brand Mark */}
        <Link to="/" className="shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-agri-700 rounded-xl">
          <KrishiLogo variant="dark" showTagline />
        </Link>

        {/* Refined Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-white/70 border border-line" aria-label="Main navigation">
          <NavLink to="/" end className={navLinkClass}>
            <Home className="w-3.5 h-3.5" /> {t('home')}
          </NavLink>
          <NavLink to="/marketplace" className={navLinkClass}>
            <ShoppingBag className="w-3.5 h-3.5" /> {t('marketplace')}
          </NavLink>
          <NavLink to="/analytics" className={navLinkClass}>
            <BarChart3 className="w-3.5 h-3.5" /> {t('marketInsights')}
          </NavLink>
          {isFarmer && (
            <>
              <NavLink to="/farmer/dashboard" className={navLinkClass}>
                <LayoutDashboard className="w-3.5 h-3.5" /> {t('farmerStudio')}
              </NavLink>
              <NavLink to="/farmer/rtc-verification" className={navLinkClass}>
                {t('rtcVerification')}
              </NavLink>
            </>
          )}
          {isCustomer && (
            <NavLink to="/customer/dashboard" className={navLinkClass}>
              <LayoutDashboard className="w-3.5 h-3.5" /> {t('myOrders')}
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin/dashboard" className={navLinkClass}>
              <LayoutDashboard className="w-3.5 h-3.5" /> {t('admin')}
            </NavLink>
          )}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <LanguageToggle className="hidden sm:inline-flex" />
          <button
            type="button"
            onClick={onToggleVoice}
            className={`px-3.5 py-2 rounded-full font-semibold text-xs sm:text-[13px] flex items-center gap-1.5 transition-all border ${
              voiceOpen
                ? 'bg-terracotta-500 text-ivory border-terracotta-600 shadow-sm'
                : 'bg-white hover:bg-terracotta-50 text-charcoal border-line hover:border-terracotta-200'
            }`}
            title="Open Multilingual Voice Assistant"
            aria-pressed={voiceOpen}
          >
            <Mic className={`w-3.5 h-3.5 ${voiceOpen ? 'text-ivory' : 'text-terracotta-600'}`} />
            <span className="hidden sm:inline">{t('voice')}</span>
          </button>

          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <NotificationBell />
              <div className="flex items-center gap-2 bg-white border border-line pl-1.5 pr-2 py-1 rounded-full">
              <div className="w-7 h-7 rounded-full bg-agri-900 text-gold-300 font-bold text-xs flex items-center justify-center">
                {user.fullName?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div className="hidden sm:block text-left pr-1">
                <div className="text-xs font-bold text-charcoal leading-tight max-w-[110px] truncate">
                  {user.fullName}
                </div>
                <div className="text-[9px] font-bold text-sage-600 uppercase tracking-wider">
                  {user.role === 'FARMER' ? t('common.farmer') : user.role === 'CUSTOMER' ? t('common.customer') : t('common.adminRole')}
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="p-1.5 rounded-full text-sage-500 hover:text-terracotta-600 hover:bg-terracotta-50 transition-colors"
                title={t('signOut')}
                aria-label={t('signOut')}
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
              </div>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/login"
                className="px-4 py-2 rounded-full text-[13px] font-semibold text-charcoal hover:bg-sand transition-colors"
              >
                {t('signIn')}
              </Link>
              <Link
                to="/register/farmer"
                className="px-4 py-2 rounded-full bg-agri-900 hover:bg-agri-800 text-ivory text-[13px] font-semibold shadow-sm transition-colors"
              >
                {t('joinKrishiBazaar')}
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 rounded-full border border-line bg-white text-charcoal"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-line bg-ivory px-4 py-4 space-y-1.5 shadow-editorial">
          <Link to="/" onClick={() => setMobileOpen(false)} className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-charcoal hover:bg-sand">
            {t('home')}
          </Link>
          <Link to="/marketplace" onClick={() => setMobileOpen(false)} className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-charcoal hover:bg-sand">
            {t('marketplace')}
          </Link>
          <Link to="/analytics" onClick={() => setMobileOpen(false)} className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-charcoal hover:bg-sand">
            {t('marketInsights')}
          </Link>
          {isFarmer && (
            <>
              <Link to="/farmer/dashboard" onClick={() => setMobileOpen(false)} className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-agri-900 bg-agri-100">
                {t('farmerStudio')}
              </Link>
              <Link to="/farmer/rtc-verification" onClick={() => setMobileOpen(false)} className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-charcoal hover:bg-sand">
                {t('rtcVerification')}
              </Link>
            </>
          )}
          <div className="pt-2 px-2">
            <LanguageToggle />
          </div>
          {isCustomer && (
            <Link to="/customer/dashboard" onClick={() => setMobileOpen(false)} className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-agri-900 bg-agri-100">
              {t('myOrders')}
            </Link>
          )}
          {isAdmin && (
            <Link to="/admin/dashboard" onClick={() => setMobileOpen(false)} className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-agri-900 bg-agri-100">
              {t('admin')}
            </Link>
          )}
          {isAuthenticated ? (
            <div className="pt-3 mt-2 border-t border-line flex items-center justify-between gap-3 px-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-agri-900 text-gold-300 font-bold text-xs flex items-center justify-center shrink-0">
                  {user.fullName?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-charcoal truncate">{user.fullName}</div>
                  <div className="text-[10px] font-semibold text-sage-600 uppercase tracking-wider">
                    {user.role === 'FARMER' ? t('common.farmer') : user.role === 'CUSTOMER' ? t('common.customer') : t('common.adminRole')}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-full bg-terracotta-50 border border-terracotta-200 text-terracotta-700 text-xs font-semibold inline-flex items-center gap-1 shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" /> {t('signOut')}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 pt-3 mt-2 border-t border-line">
              <Link to="/login" onClick={() => setMobileOpen(false)} className="text-center py-2.5 rounded-full border border-line bg-white text-xs font-semibold text-charcoal">
                {t('signIn')}
              </Link>
              <Link to="/register/farmer" onClick={() => setMobileOpen(false)} className="text-center py-2.5 rounded-full bg-agri-900 text-ivory text-xs font-semibold">
                {t('auth.registerAsFarmer')}
              </Link>
              <Link to="/register/customer" onClick={() => setMobileOpen(false)} className="col-span-2 text-center py-2.5 rounded-full bg-terracotta-500 text-ivory text-xs font-semibold">
                {t('auth.registerAsBuyer')}
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
