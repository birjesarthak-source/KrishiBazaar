import React from 'react';
import { Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder,
  className = '',
}) {
  const { t } = useTranslation();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (onSubmit) onSubmit(value);
      }}
      className={`relative flex items-center ${className}`}
    >
      <Search className="w-4 h-4 text-sage-500 absolute left-4 pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder || t('marketplacePage.searchPlaceholder')}
        className="w-full bg-white border border-line rounded-full pl-11 pr-20 py-3 text-sm font-medium text-charcoal placeholder:text-sage-400 focus:outline-none focus:border-agri-700 focus:ring-2 focus:ring-agri-100 shadow-sm transition-all"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute right-16 text-sage-400 hover:text-charcoal p-1"
          aria-label={t('common.clear')}
        >
          <X className="w-4 h-4" />
        </button>
      )}
      <button
        type="submit"
        className="absolute right-1.5 bg-agri-900 hover:bg-agri-800 text-ivory text-xs font-semibold px-4 py-2 rounded-full transition-colors"
      >
        {t('common.find')}
      </button>
    </form>
  );
}
