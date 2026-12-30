import React from 'react';
import { useTranslation } from 'react-i18next';
import { Languages } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../hooks/useAuth';

export default function LanguageToggle({ className = '' }) {
  const { i18n } = useTranslation();
  const { isAuthenticated } = useAuth();
  const current = i18n.language === 'kn' ? 'kn' : 'en';

  const handleChange = async (nextLang) => {
    await i18n.changeLanguage(nextLang);
    try {
      localStorage.setItem('kb_lang', nextLang);
      const voiceLang = nextLang === 'kn' ? 'kn-IN' : 'en-IN';
      localStorage.setItem('kb_voice_language', voiceLang);
      window.dispatchEvent(new CustomEvent('kb-language-change', { detail: { language: nextLang, voiceLang } }));
      if (isAuthenticated) {
        await api.put('/api/user/language', { language: nextLang }).catch(() => {});
      }
    } catch {
      // ignore storage/API errors
    }
  };

  return (
    <div
      className={`inline-flex items-center gap-1 bg-white border border-line rounded-full p-0.5 text-[11px] font-bold ${className}`}
      role="group"
      aria-label="Language selector"
    >
      <Languages className="w-3.5 h-3.5 text-agri-700 ml-2 mr-0.5 hidden sm:inline" />
      <button
        type="button"
        onClick={() => handleChange('en')}
        className={`px-2.5 py-1 rounded-full transition-colors ${
          current === 'en' ? 'bg-agri-900 text-ivory' : 'text-sage-600 hover:text-charcoal'
        }`}
      >
        English
      </button>
      <button
        type="button"
        onClick={() => handleChange('kn')}
        className={`px-2.5 py-1 rounded-full transition-colors ${
          current === 'kn' ? 'bg-agri-900 text-ivory' : 'text-sage-600 hover:text-charcoal'
        }`}
      >
        ಕನ್ನಡ
      </button>
    </div>
  );
}
