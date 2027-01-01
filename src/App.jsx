import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Monitor,
  LayoutDashboard,
  Wallet,
  Settings,
  LogOut,
  Wifi,
  WifiOff,
  BookOpen,
  ShieldCheck,
} from 'lucide-react';

import TvDisplay from './components/tv/TvDisplay';
import FinanceTab from './components/admin/FinanceTab';
import ContentTab from './components/admin/ContentTab';
import SettingsTab from './components/admin/SettingsTab';
import LoginModal from './components/auth/LoginModal';

import {
  fetchTvData,
  fetchAdminExtras,
  loadLocalData,
  saveLocalData,
} from './lib/storage';
import { supabase, isSupabaseConfigured } from './lib/supabase';

const ADMIN_EMAILS = [
  'siskacoc2@gmail.com',
];

const BENDAHARA_EMAILS = [
  'rizalsenyum5@gmail.com',
];

const getUserRole = (userObj) => {
  const email = userObj?.email?.toLowerCase() || '';
  if (ADMIN_EMAILS.includes(email)) return 'admin';
  if (BENDAHARA_EMAILS.includes(email)) return 'bendahara';
  return null;
};

function isAdminEntry() {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.toLowerCase();
  const isAdminPath = path.startsWith('/admin') || path.startsWith('/login') || path.startsWith('/bendahara');
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) && window.innerWidth < 768;
  return isAdminPath || isMobile;
}

function cacheAppearance(nextSettings) {
  if (!nextSettings) return;
  try {
    if (nextSettings.active_theme) {
      localStorage.setItem('ibnul_qoyyim_tv_theme', nextSettings.active_theme);
    }
    if (nextSettings.active_layout) {
      localStorage.setItem('ibnul_qoyyim_tv_layout', nextSettings.active_layout);
    }
  } catch {
    // Abaikan jika WebView membatasi localStorage
  }
}

function getSettingsFingerprint(settings) {
  if (!settings) return '';
  return JSON.stringify({
    updated_at: settings.updated_at || '',
    running_text: settings.running_text || '',
    active_theme: settings.active_theme || '',
    active_layout: settings.active_layout || '',
    slide_interval_seconds: settings.slide_interval_seconds || '',
    finance_slide_seconds: settings.finance_slide_seconds || '',
    show_finance_on_tv: settings.show_finance_on_tv ?? true,
    ramadhan_mode: Boolean(settings.ramadhan_mode),
    test_mode: settings.test_mode || '',
    test_mode_at: settings.test_mode_at || '',
    kajian_schedule: settings.kajian_schedule || [],
    announcements: settings.announcements || [],
    jumat_schedule: settings.jumat_schedule || [],
    ramadhan_schedule: settings.ramadhan_schedule || [],
    daily_quotes: settings.daily_quotes || [],
  });
}

function getTransactionsFingerprint(transactions) {
  const list = Array.isArray(transactions) ? transactions : [];
  const head = list[0];
  const tail = list[list.length - 1];
  let sumIn = 0;
  let sumOut = 0;

  for (let i = 0; i < list.length; i += 1) {
    const tx = list[i];
    const amt = Number(tx?.amount) || 0;
    if (tx?.type === 'in') sumIn += amt;
    else if (tx?.type === 'out') sumOut += amt;
  }

  return [
    list.length,
    sumIn,
    sumOut,
    head ? `${head.id ?? ''}:${head.amount ?? ''}:${head.date ?? head.created_at ?? ''}` : '',
    tail ? `${tail.id ?? ''}:${tail.amount ?? ''}:${tail.date ?? tail.created_at ?? ''}` : '',
  ].join('|');
}

const SYNC_COOLDOWN_MS = 60000;

export default function App() {
  const [data, setData] = useState(() => loadLocalData());
  const [mode, setMode] = useState(() => (isAdminEntry() ? 'login' : 'tv'));
  const [role, setRole] = useState(null);
  const [adminTab, setAdminTab] = useState('finance');
  const [showControls, setShowControls] = useState(true);
  const [user, setUser] = useState(null);
  const [showLogin, setShowLogin] = useState(false);
  const [pendingAccess, setPendingAccess] = useState(null);
  const [syncStatus, setSyncStatus] = useState(
    isSupabaseConfigured ? 'checking' : 'offline'
  );

  const isSyncingRef = useRef(false);
  const lastSyncAtRef = useRef(0);
  const txSyncTimerRef = useRef(null);
  const adminExtrasLoadedRef = useRef(false);

  const applyAuthenticatedUser = useCallback((currentUser, fallbackTab = 'finance') => {
    setUser(currentUser);
    if (!currentUser) {
      setRole(null);
      return null;
    }

    const userRole = getUserRole(currentUser);
    setRole(userRole);

    if (!userRole) {
      alert(`Email ${currentUser.email} belum terdaftar sebagai Admin DKM atau Bendahara.`);
      return null;
    }

    if (userRole === 'bendahara') {
      setAdminTab('finance');
    } else if (fallbackTab) {
      setAdminTab(fallbackTab);
    }

    return userRole;
  }, []);

  useEffect(() => {
    if (mode === 'tv') {
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
      document.body.style.height = '100vh';
    } else {
      document.documentElement.style.overflow = 'auto';
      document.body.style.overflow = 'auto';
      document.body.style.height = 'auto';
    }

    return () => {
      document.documentElement.style.overflow = 'auto';
      document.body.style.overflow = 'auto';
      document.body.style.height = 'auto';
    };
  }, [mode]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    supabase.auth.getSession().then(({ data: sessionData }) => {
      const currentUser = sessionData?.session?.user ?? null;
      const userRole = applyAuthenticatedUser(currentUser, 'settings');
      if (currentUser && userRole && isAdminEntry()) {
        setMode('admin');
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;
      const userRole = applyAuthenticatedUser(currentUser, 'settings');
      if (!currentUser || !userRole) {
        if (mode === 'admin') {
          setMode(isAdminEntry() ? 'login' : 'tv');
        }
      }
    });

    return () => listener?.subscription?.unsubscribe();
  }, [applyAuthenticatedUser, mode]);

  // Muat assets & mustahik hanya saat masuk portal admin/pengurus
  useEffect(() => {
    if (mode !== 'admin' || !user || !role || adminExtrasLoadedRef.current) return;
    adminExtrasLoadedRef.current = true;

    fetchAdminExtras()
      .then((extras) => {
        if (!extras) return;
        setData((prev) => {
          const next = {
            ...prev,
            assets: extras.assets ?? prev.assets,
            mustahik: extras.mustahik ?? prev.mustahik,
          };
          saveLocalData(next);
          return next;
        });
      })
      .catch(() => {
        adminExtrasLoadedRef.current = false;
      });
  }, [mode, user, role]);

  const syncFromRemoteIfChanged = useCallback(async ({ force = false } = {}) => {
    if (!isSupabaseConfigured || !supabase || isSyncingRef.current) return;
    const now = Date.now();
    if (!force && now - lastSyncAtRef.current < SYNC_COOLDOWN_MS) return;

    isSyncingRef.current = true;
    lastSyncAtRef.current = now;
    try {
      const latest = await fetchTvData();
      if (!latest) return;

      setData((prev) => {
        const prevSettingsFp = getSettingsFingerprint(prev?.settings);
        const nextSettingsFp = getSettingsFingerprint(latest?.settings);
        const prevTxFp = getTransactionsFingerprint(prev?.transactions);
        const nextTxFp = getTransactionsFingerprint(latest?.transactions);

        const settingsChanged = prevSettingsFp !== nextSettingsFp;
        const txChanged = prevTxFp !== nextTxFp;

        if (!settingsChanged && !txChanged) return prev;

        const next = {
          ...prev,
          settings: settingsChanged ? latest.settings : prev.settings,
          transactions: txChanged ? latest.transactions : prev.transactions,
          slides: latest.slides ?? prev.slides,
          runningTexts: latest.runningTexts ?? prev.runningTexts,
          fridayOfficers: latest.fridayOfficers ?? prev.fridayOfficers,
        };

        saveLocalData(next);
        if (settingsChanged) {
          cacheAppearance(next.settings);
        }
        return next;
      });
      setSyncStatus('connected');
    } catch {
      // Pertahankan cache lokal jika jaringan sedang turun
    } finally {
      isSyncingRef.current = false;
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      try {
        const loaded = await fetchTvData();
        if (!isMounted) return;
        if (loaded) {
          setData((prev) => ({ ...prev, ...loaded }));
          cacheAppearance(loaded?.settings);
          lastSyncAtRef.current = Date.now();
          setSyncStatus('connected');
        } else {
          setSyncStatus('offline');
        }
      } catch {
        if (isMounted) setSyncStatus('offline');
      }
    }

    load();

    if (!isSupabaseConfigured || !supabase) return;

    const channel = supabase
      .channel('masjid-realtime-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'masjid_settings' },
        (payload) => {
          if (payload.new && isMounted) {
            setData((prev) => {
              const mergedSettings = { ...prev.settings, ...payload.new };
              const prevFp = getSettingsFingerprint(prev?.settings);
              const nextFp = getSettingsFingerprint(mergedSettings);
              if (prevFp === nextFp) return prev;

              const next = { ...prev, settings: mergedSettings };
              saveLocalData(next);
              cacheAppearance(mergedSettings);
              return next;
            });
            setSyncStatus('connected');
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'transactions' },
        (payload) => {
          if (!isMounted) return;

          if (payload.eventType === 'INSERT' && payload.new) {
            setData((prev) => {
              const exists = (prev.transactions || []).some((t) => t.id === payload.new.id);
              if (exists) return prev;
              const next = { ...prev, transactions: [payload.new, ...(prev.transactions || [])] };
              saveLocalData(next);
              return next;
            });
            setSyncStatus('connected');
            return;
          }

          if (payload.eventType === 'DELETE' && payload.old?.id != null) {
            setData((prev) => {
              const next = {
                ...prev,
                transactions: (prev.transactions || []).filter((t) => t.id !== payload.old.id),
              };
              saveLocalData(next);
              return next;
            });
            setSyncStatus('connected');
            return;
          }

          clearTimeout(txSyncTimerRef.current);
          txSyncTimerRef.current = setTimeout(() => {
            syncFromRemoteIfChanged({ force: true });
          }, 4000);
        }
      )
      .subscribe();

    return () => {
      isMounted = false;
      clearTimeout(txSyncTimerRef.current);
      supabase.removeChannel(channel);
    };
  }, [syncFromRemoteIfChanged]);

  useEffect(() => {
    let isMounted = true;
    let appListenerRemove = null;

    const handleForeground = () => {
      if (!isMounted) return;
      if (document.visibilityState === 'visible') {
        syncFromRemoteIfChanged({ force: false });
      }
    };

    document.addEventListener('visibilitychange', handleForeground);
    window.addEventListener('focus', handleForeground);

    const capApp = window?.Capacitor?.Plugins?.App;
    if (capApp?.addListener) {
      Promise.resolve(
        capApp.addListener('appStateChange', ({ isActive }) => {
          if (isActive && isMounted) {
            syncFromRemoteIfChanged({ force: false });
          }
        })
      )
        .then((handle) => {
          appListenerRemove = () => handle?.remove?.();
        })
        .catch(() => {});
    }

    return () => {
      isMounted = false;
      document.removeEventListener('visibilitychange', handleForeground);
      window.removeEventListener('focus', handleForeground);
      appListenerRemove?.();
    };
  }, [syncFromRemoteIfChanged]);

  useEffect(() => {
    if (mode !== 'tv') {
      setShowControls(true);
      return;
    }
    let timer = setTimeout(() => setShowControls(false), 5000);
    const reset = () => {
      setShowControls(true);
      clearTimeout(timer);
      timer = setTimeout(() => setShowControls(false), 5000);
    };
    window.addEventListener('mousemove', reset);
    window.addEventListener('touchstart', reset);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('mousemove', reset);
      window.removeEventListener('touchstart', reset);
    };
  }, [mode]);

  const requestAccess = (targetTab) => {
    if (!user) {
      setPendingAccess({ tab: targetTab });
      setShowLogin(true);
      return;
    }
    const userRole = getUserRole(user);
    if (!userRole) {
      alert(`Email ${user.email} belum terdaftar sebagai Admin DKM atau Bendahara.`);
      return;
    }
    setRole(userRole);
    setAdminTab(userRole === 'bendahara' ? 'finance' : targetTab);
    setMode('admin');
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    adminExtrasLoadedRef.current = false;
    setUser(null);
    setRole(null);
    setMode(isAdminEntry() ? 'login' : 'tv');
  };

  const handleLoginSuccess = async (loggedInUser) => {
    const userRole = getUserRole(loggedInUser);
    if (!userRole) {
      if (isSupabaseConfigured && supabase) {
        await supabase.auth.signOut();
      }
      setUser(null);
      setRole(null);
      alert(`Email ${loggedInUser?.email || ''} tidak memiliki akses Admin DKM atau Bendahara.`);
      return;
    }

    setUser(loggedInUser);
    setRole(userRole);
    setAdminTab(
      userRole === 'bendahara'
        ? 'finance'
        : pendingAccess?.tab || 'settings'
    );
    setPendingAccess(null);
    setShowLogin(false);
    setMode('admin');
  };

  const handleAddTx = async (tx) => {
    setData((prev) => {
      const next = { ...prev, transactions: [tx, ...(prev.transactions || [])] };
      saveLocalData(next);
      return next;
    });

    if (isSupabaseConfigured && supabase) {
      const { id: _ignored, ...payload } = tx;
      const { data: inserted, error } = await supabase
        .from('transactions')
        .insert([payload])
        .select()
        .single();

      if (error) {
        setSyncStatus('offline');
        alert(`Tersimpan lokal (Supabase error: ${error.message})`);
      } else if (inserted) {
        setSyncStatus('connected');
        setData((prev) => {
          const filtered = (prev.transactions || []).filter((item) => item.id !== tx.id);
          const next = { ...prev, transactions: [inserted, ...filtered] };
          saveLocalData(next);
          return next;
        });
      }
    }
  };

  const handleDeleteTx = async (id) => {
    setData((prev) => {
      const next = {
        ...prev,
        transactions: (prev.transactions || []).filter((t) => t.id !== id),
      };
      saveLocalData(next);
      return next;
    });

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('transactions').delete().eq('id', id);
      if (error) {
        alert(`Gagal hapus di Supabase: ${error.message}`);
      } else {
        setSyncStatus('connected');
      }
    }
  };

  const persistSettings = async (settings, { silent = false } = {}) => {
    const nextSettings = {
      ...settings,
      updated_at: new Date().toISOString(),
    };

    setData((prev) => {
      const next = { ...prev, settings: nextSettings };
      saveLocalData(next);
      return next;
    });
    cacheAppearance(nextSettings);

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('masjid_settings').upsert({
        ...nextSettings,
        id: 1,
      });

      if (error) {
        setSyncStatus('offline');
        if (!silent) {
          alert(`Tersimpan lokal (Supabase error: ${error.message})`);
        }
        return false;
      }
      setSyncStatus('connected');
    }

    if (!silent) {
      alert('Pengaturan berhasil disimpan & langsung otomatis update di TV Display!');
    }
    return true;
  };

  const handleSaveSettings = (settings) => persistSettings(settings, { silent: false });
  const handleSaveSettingsSilent = (settings) => persistSettings(settings, { silent: true });

  if (mode === 'login') {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: 'linear-gradient(160deg, #064E3B 0%, #04221B 60%, #0F172A 100%)',
          color: '#FFFFFF',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          fontFamily: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '400px',
            backgroundColor: 'rgba(15, 23, 42, 0.72)',
            border: '1px solid rgba(255,255,255,0.14)',
            borderRadius: '24px',
            padding: '32px 24px',
            boxShadow: '0 20px 50px rgba(0,0,0,0.4)',
          }}
        >
          {data.settings?.logo_url ? (
            <img
              src={data.settings.logo_url}
              alt="Logo Masjid"
              style={{
                width: '72px',
                height: '72px',
                borderRadius: '18px',
                objectFit: 'contain',
                backgroundColor: '#FFFFFF',
                padding: '6px',
                margin: '0 auto 16px',
                display: 'block',
              }}
            />
          ) : (
            <div
              style={{
                width: '68px',
                height: '68px',
                borderRadius: '18px',
                backgroundColor: '#FBBF24',
                color: '#064E3B',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: '800',
                fontSize: '28px',
                margin: '0 auto 16px',
              }}
            >
              {(data.settings?.name || 'M').charAt(0)}
            </div>
          )}

          <h1 style={{ margin: '0 0 6px', fontSize: '22px', fontWeight: '800', color: '#FDE68A' }}>
            {data.settings?.name || 'Masjid Ibnul Qoyyim'}
          </h1>
          <p style={{ margin: '0 0 24px', fontSize: '14px', color: '#CBD5E1' }}>
            Portal Pengurus • Admin DKM & Bendahara
          </p>

          <button
            onClick={() => setShowLogin(true)}
            style={{
              width: '100%',
              backgroundColor: '#059669',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '12px',
              padding: '14px 18px',
              fontSize: '15px',
              fontWeight: '800',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              cursor: 'pointer',
              boxShadow: '0 6px 18px rgba(5, 150, 105, 0.35)',
            }}
          >
            <ShieldCheck size={18} /> Masuk sebagai Admin / Bendahara
          </button>

          <button
            onClick={() => setMode('tv')}
            style={{
              width: '100%',
              marginTop: '12px',
              backgroundColor: 'transparent',
              color: '#CBD5E1',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '12px',
              padding: '11px 16px',
              fontSize: '13px',
              fontWeight: '700',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              cursor: 'pointer',
            }}
          >
            <Monitor size={15} /> Buka Layar TV Display
          </button>
        </div>

        <LoginModal
          isOpen={showLogin}
          onClose={() => {
            setShowLogin(false);
            setPendingAccess(null);
          }}
          onLoginSuccess={handleLoginSuccess}
        />
      </div>
    );
  }

  if (mode === 'tv') {
    return (
      <>
        <TvDisplay data={data} showControls={showControls} />
        {showControls && (
          <div
            style={{
              position: 'fixed',
              top: '16px',
              right: '16px',
              zIndex: 9999,
              display: 'flex',
              gap: '8px',
            }}
          >
            <button
              onClick={() => requestAccess('finance')}
              style={{
                backgroundColor: '#059669',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '10px',
                padding: '8px 14px',
                fontSize: '12px',
                fontWeight: '700',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
              }}
            >
              <Wallet size={15} /> Bendahara
            </button>
            <button
              onClick={() => requestAccess('settings')}
              style={{
                backgroundColor: '#0F172A',
                color: '#FFFFFF',
                border: '1px solid rgba(255,255,255,0.25)',
                borderRadius: '10px',
                padding: '8px 14px',
                fontSize: '12px',
                fontWeight: '700',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
              }}
            >
              <LayoutDashboard size={15} /> Admin DKM
            </button>
          </div>
        )}

        <LoginModal
          isOpen={showLogin}
          onClose={() => {
            setShowLogin(false);
            setPendingAccess(null);
          }}
          onLoginSuccess={handleLoginSuccess}
        />
      </>
    );
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#F3F6F4',
        color: '#1E293B',
        fontFamily: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
      }}
    >
      <header
        style={{
          background: 'linear-gradient(135deg, #065F46 0%, #047857 100%)',
          color: '#FFFFFF',
          padding: '16px 24px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
        }}
      >
        <div
          style={{
            maxWidth: '1150px',
            margin: '0 auto',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {data.settings?.logo_url ? (
              <img
                src={data.settings.logo_url}
                alt="Logo Masjid"
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '12px',
                  objectFit: 'contain',
                  backgroundColor: '#FFFFFF',
                  padding: '3px',
                }}
              />
            ) : (
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '12px',
                  backgroundColor: '#FBBF24',
                  color: '#064E3B',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: '800',
                  fontSize: '20px',
                }}
              >
                {(data.settings?.name || 'M').charAt(0)}
              </div>
            )}
            <div>
              <h1 style={{ margin: 0, fontSize: '18px', fontWeight: '800' }}>
                {data.settings?.name || 'Masjid Ibnul Qoyyim'}
              </h1>
              <p
                style={{
                  margin: 0,
                  fontSize: '12px',
                  color: '#D1FAE5',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <span>
                  {role === 'admin' ? 'Portal Admin DKM' : 'Portal Bendahara'}
                </span>
                <span>•</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  {syncStatus === 'connected' ? (
                    <>
                      <Wifi size={13} /> Online (Realtime)
                    </>
                  ) : (
                    <>
                      <WifiOff size={13} /> Offline (Lokal)
                    </>
                  )}
                </span>
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={() => setMode('tv')}
              style={{
                backgroundColor: '#FFFFFF',
                color: '#065F46',
                border: 'none',
                borderRadius: '10px',
                padding: '9px 14px',
                fontSize: '13px',
                fontWeight: '700',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
              }}
            >
              <Monitor size={16} /> Lihat Layar TV
            </button>

            {user && (
              <button
                onClick={handleLogout}
                style={{
                  backgroundColor: 'rgba(255,255,255,0.16)',
                  color: '#FFFFFF',
                  border: '1px solid rgba(255,255,255,0.3)',
                  borderRadius: '10px',
                  padding: '9px 12px',
                  fontSize: '13px',
                  fontWeight: '700',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                }}
              >
                <LogOut size={16} /> Keluar
              </button>
            )}
          </div>
        </div>
      </header>

      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderBottom: '1px solid #E2E8F0',
          padding: '0 24px',
        }}
      >
        <div
          style={{
            maxWidth: '1150px',
            margin: '0 auto',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <button
            onClick={() => setAdminTab('finance')}
            style={{
              padding: '14px 18px',
              fontSize: '14px',
              fontWeight: '700',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              color: adminTab === 'finance' ? '#047857' : '#64748B',
              borderBottom:
                adminTab === 'finance'
                  ? '3px solid #047857'
                  : '3px solid transparent',
            }}
          >
            <Wallet size={17} /> Keuangan & Kas
          </button>

          {role === 'admin' && (
            <>
              <button
                onClick={() => setAdminTab('content')}
                style={{
                  padding: '14px 18px',
                  fontSize: '14px',
                  fontWeight: '700',
                  border: 'none',
                  background: 'none',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  color: adminTab === 'content' ? '#047857' : '#64748B',
                  borderBottom:
                    adminTab === 'content'
                      ? '3px solid #047857'
                      : '3px solid transparent',
                }}
              >
                <BookOpen size={17} /> Kajian & Info
              </button>

              <button
                onClick={() => setAdminTab('settings')}
                style={{
                  padding: '14px 18px',
                  fontSize: '14px',
                  fontWeight: '700',
                  border: 'none',
                  background: 'none',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  color: adminTab === 'settings' ? '#047857' : '#64748B',
                  borderBottom:
                    adminTab === 'settings'
                      ? '3px solid #047857'
                      : '3px solid transparent',
                }}
              >
                <Settings size={17} /> Pengaturan & Tema TV
              </button>
            </>
          )}
        </div>
      </div>

      <main
        style={{
          maxWidth: '1150px',
          margin: '0 auto',
          padding: '24px',
        }}
      >
        {adminTab === 'finance' || role === 'bendahara' ? (
          <FinanceTab
            transactions={data.transactions}
            settings={data.settings}
            onAdd={handleAddTx}
            onDelete={handleDeleteTx}
            role={role}
          />
        ) : adminTab === 'content' ? (
          <ContentTab settings={data.settings} onSave={handleSaveSettings} />
        ) : (
          <SettingsTab
            settings={data.settings}
            onSave={handleSaveSettings}
            onSaveSilent={handleSaveSettingsSilent}
          />
        )}
      </main>
    </div>
  );
}