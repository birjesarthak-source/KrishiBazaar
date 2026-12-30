import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured, signOutSupabase } from '../../supabase/supabaseClient';
import { authService } from '../services/authService';
import api from '../services/api';
import i18n from '../../i18n';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('kb_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => localStorage.getItem('kb_token') || null);

  const saveSession = useCallback((authData) => {
    if (!authData?.token || !authData?.user) return;
    localStorage.setItem('kb_token', authData.token);
    localStorage.setItem('kb_user', JSON.stringify(authData.user));
    setToken(authData.token);
    setUser(authData.user);
    api.get('/api/user/language').then((res) => {
      const lang = res?.data?.language;
      const configured = Boolean(res?.data?.configured);
      const localLang = localStorage.getItem('kb_lang');
      if (configured && (lang === 'en' || lang === 'kn')) {
        i18n.changeLanguage(lang);
        localStorage.setItem('kb_lang', lang);
        const voiceLang = lang === 'kn' ? 'kn-IN' : 'en-IN';
        localStorage.setItem('kb_voice_language', voiceLang);
        window.dispatchEvent(new CustomEvent('kb-language-change', { detail: { language: lang, voiceLang } }));
      } else if (!configured && (localLang === 'kn' || localLang === 'en')) {
        api.put('/api/user/language', { language: localLang }).catch(() => {});
      }
    }).catch(() => {});
  }, []);

  const updateUserSummary = useCallback((partial) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...partial };
      localStorage.setItem('kb_user', JSON.stringify(next));
      return next;
    });
  }, []);

  const clearLocalSession = useCallback(() => {
    localStorage.removeItem('kb_token');
    localStorage.removeItem('kb_user');
    setToken(null);
    setUser(null);
  }, []);

  const logout = useCallback(async () => {
    await signOutSupabase();
    clearLocalSession();
  }, [clearLocalSession]);

  // Keep local session synced with Supabase Auth token refreshes and sign-out events
  useEffect(() => {
    const onExpired = () => {
      clearLocalSession();
    };
    window.addEventListener('kb-session-expired', onExpired);

    if (!isSupabaseConfigured || !supabase) {
      return () => window.removeEventListener('kb-session-expired', onExpired);
    }

    let mounted = true;

    const { data: subscriptionData } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;
        if (event === 'SIGNED_OUT') {
          const savedRaw = localStorage.getItem('kb_user');
          try {
            const saved = savedRaw ? JSON.parse(savedRaw) : null;
            if (saved?.authProvider === 'SUPABASE') {
              clearLocalSession();
            }
          } catch {
            clearLocalSession();
          }
          return;
        }
        if ((event === 'TOKEN_REFRESHED' || event === 'SIGNED_IN') && session?.access_token) {
          const savedRaw = localStorage.getItem('kb_user');
          try {
            const saved = savedRaw ? JSON.parse(savedRaw) : null;
            if (saved?.authProvider === 'SUPABASE') {
              localStorage.setItem('kb_token', session.access_token);
              setToken(session.access_token);
            }
          } catch {
            // Ignore malformed localStorage entries
          }
        }
      }
    );

    // Refresh DB-authoritative user profile on load for persisted Supabase sessions
    (async () => {
      try {
        const savedRaw = localStorage.getItem('kb_user');
        const saved = savedRaw ? JSON.parse(savedRaw) : null;
        if (saved?.authProvider !== 'SUPABASE') return;

        const { data } = await supabase.auth.getSession();
        const accessToken = data?.session?.access_token;
        if (!accessToken) {
          if (mounted) clearLocalSession();
          return;
        }
        const meRes = await authService.getMe(accessToken);
        if (mounted && meRes?.data) {
          saveSession({ token: accessToken, user: meRes.data });
        }
      } catch {
        // Keep session clearing explicit on 401 via kb-session-expired
      }
    })();

    return () => {
      mounted = false;
      window.removeEventListener('kb-session-expired', onExpired);
      subscriptionData?.subscription?.unsubscribe();
    };
  }, [clearLocalSession, saveSession]);

  const isEmailVerified =
    user?.authProvider === 'SUPABASE' ? Boolean(user?.emailVerified) : true;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        isEmailVerified,
        isFarmer: user?.role === 'FARMER',
        isCustomer: user?.role === 'CUSTOMER',
        isAdmin: user?.role === 'ADMIN',
        saveSession,
        updateUserSummary,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
