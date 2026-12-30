import React, { useEffect, useRef, useState } from 'react';
import { Bell, Check, CheckCheck, Volume2, VolumeX, BellRing } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { negotiationService } from '../services/negotiationService';

const SOUND_PREF_KEY = 'kb_notif_sound';

/**
 * Plays a gentle two-tone chime using the Web Audio API (no external audio file required).
 */
function playNotificationChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    [523.25, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.12);
      gain.gain.setValueAtTime(0.0001, now + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.14, now + i * 0.12 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.12 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.38);
    });
    setTimeout(() => ctx.close().catch(() => {}), 800);
  } catch {
    // Browser autoplay policies may block audio before first user gesture
  }
}

export default function NotificationBell() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState([]);
  const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem(SOUND_PREF_KEY) !== 'off');
  const [browserPermission, setBrowserPermission] = useState(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  const seenIdsRef = useRef(new Set());
  const initializedRef = useRef(false);

  const loadNotifications = async () => {
    try {
      const res = await negotiationService.getNotifications();
      const list = res.data?.notifications || [];
      const unread = Number(res.data?.unreadCount || 0);

      // Alert only on genuinely new unread notifications after initial load
      if (initializedRef.current) {
        const freshUnread = list.filter((n) => !n.read && !seenIdsRef.current.has(n.id));
        if (freshUnread.length > 0) {
          if (soundEnabled) {
            playNotificationChime();
          }
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            const latest = freshUnread[0];
            try {
              new Notification(latest.title || 'KrishiBazaar', {
                body: latest.message || 'You have a new notification.',
              });
            } catch {
              // ignore unsupported Notification constructor environments
            }
          }
        }
      }

      list.forEach((n) => seenIdsRef.current.add(n.id));
      initializedRef.current = true;
      setUnreadCount(unread);
      setItems(list);
    } catch {
      // Ignore transient errors while polling
    }
  };

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, 30_000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [soundEnabled]);

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      localStorage.setItem(SOUND_PREF_KEY, next ? 'on' : 'off');
      if (next) playNotificationChime();
      return next;
    });
  };

  const requestDesktopPermission = async () => {
    if (typeof Notification === 'undefined') return;
    try {
      const perm = await Notification.requestPermission();
      setBrowserPermission(perm);
      if (perm === 'granted') {
        playNotificationChime();
        new Notification('KrishiBazaar Alerts Enabled', {
          body: 'You will now receive instant updates for enquiries and RTC verification.',
        });
      }
    } catch {
      // ignore
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await negotiationService.markRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    const unreadItems = items.filter((n) => !n.read);
    await Promise.all(unreadItems.map((n) => negotiationService.markRead(n.id).catch(() => {})));
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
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
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-terracotta-600 text-ivory text-[10px] font-black flex items-center justify-center animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-line shadow-editorial z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-line flex items-center justify-between gap-2">
            <div>
              <span className="text-xs font-extrabold text-charcoal">{t('notifications.title')}</span>
              <span className="ml-2 text-[11px] font-semibold text-sage-500">
                {t('notifications.unread', { count: unreadCount })}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleSound}
                className={`p-1.5 rounded-full border text-[10px] ${
                  soundEnabled
                    ? 'bg-agri-50 border-agri-200 text-agri-800'
                    : 'bg-slate-50 border-line text-sage-500'
                }`}
                title={soundEnabled ? 'Mute notification sound' : 'Enable notification sound'}
                aria-label={soundEnabled ? 'Mute notification sound' : 'Enable notification sound'}
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="p-1.5 rounded-full bg-sand hover:bg-agri-50 text-agri-800"
                  title="Mark all as read"
                  aria-label="Mark all as read"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {browserPermission === 'default' && (
            <button
              type="button"
              onClick={requestDesktopPermission}
              className="w-full px-4 py-2.5 bg-amber-50 border-b border-amber-200 text-left text-[11px] font-semibold text-amber-900 hover:bg-amber-100 flex items-center gap-2 transition-colors"
            >
              <BellRing className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span>Enable browser alerts &amp; sound for instant updates</span>
            </button>
          )}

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
