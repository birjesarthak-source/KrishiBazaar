import React, { useEffect, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { negotiationService } from '../services/negotiationService';

export default function NotificationBell() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState([]);

  const loadNotifications = async () => {
    try {
      const res = await negotiationService.getNotifications();
      setUnreadCount(Number(res.data?.unreadCount || 0));
      setItems(res.data?.notifications || []);
    } catch {
      // Ignore transient errors while polling
    }
  };

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, 60_000);
    return () => clearInterval(timer);
  }, []);

  const handleMarkRead = async (id) => {
    try {
      await negotiationService.markRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // ignore
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          if (!open) loadNotifications();
        }}
        className="relative p-2 rounded-full bg-white border border-line text-charcoal hover:bg-sand transition-colors"
        title={t('notifications.title')}
        aria-label={t('notifications.title')}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-terracotta-600 text-ivory text-[10px] font-black flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-line shadow-editorial z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-line flex items-center justify-between">
            <span className="text-xs font-extrabold text-charcoal">{t('notifications.title')}</span>
            <span className="text-[11px] font-semibold text-sage-500">{t('notifications.unread', { count: unreadCount })}</span>
          </div>
          <div className="max-h-72 overflow-y-auto divide-y divide-line">
            {items.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-sage-500">
                {t('notifications.empty')}
              </div>
            ) : (
              items.map((n) => (
                <div
                  key={n.id}
                  className={`px-4 py-3 text-xs space-y-1 ${n.read ? 'bg-white' : 'bg-agri-50/60'}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-charcoal">{n.title}</p>
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(n.id)}
                        className="text-agri-700 hover:text-agri-900 shrink-0"
                        title={t('notifications.markRead')}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-sage-600">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
