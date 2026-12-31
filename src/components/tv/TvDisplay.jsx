import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { MapPin, Wallet, Clock, Volume2, VolumeX, QrCode, Mic, Quote } from 'lucide-react';
import { calculateBalances, formatRupiah } from '../../lib/storage';
import { calculatePrayerTimes } from '../../lib/prayerTimes';
import { supabase } from '../../lib/supabase';
import InfoSlides from './InfoSlides';

const THEMES = {
  midnight_sapphire: {
    overlay: 'linear-gradient(180deg, rgba(10,18,36,0.84) 0%, rgba(15,26,48,0.94) 100%)',
    accent: '#F5B82E',
    card: 'rgba(15, 26, 48, 0.90)',
    border: 'rgba(245, 184, 46, 0.45)',
    text: '#FFFFFF',
    mutedText: '#E2E8F0',
    prayers: {
      imsak: { bg: 'rgba(30, 41, 59, 0.92)', border: '#94A3B8', accent: '#CBD5E1' },
      subuh: { bg: 'rgba(30, 58, 138, 0.94)', border: '#60A5FA', accent: '#BFDBFE' },
      syuruq: { bg: 'rgba(51, 65, 85, 0.92)', border: '#CBD5E1', accent: '#E2E8F0' },
      dzuhur: { bg: 'rgba(15, 118, 110, 0.94)', border: '#2DD4BF', accent: '#99F6E4' },
      ashar: { bg: 'rgba(180, 83, 9, 0.94)', border: '#FBBF24', accent: '#FDE68A' },
      maghrib: { bg: 'rgba(194, 65, 12, 0.94)', border: '#FB923C', accent: '#FED7AA' },
      isya: { bg: 'rgba(76, 29, 149, 0.94)', border: '#A78BFA', accent: '#DDD6FE' },
    },
  },
  emerald_gold: {
    overlay: 'linear-gradient(180deg, rgba(6,44,34,0.84) 0%, rgba(11,77,58,0.94) 100%)',
    accent: '#F3CF7A',
    card: 'rgba(11, 77, 58, 0.90)',
    border: 'rgba(243, 207, 122, 0.45)',
    text: '#FFFFFF',
    mutedText: '#E2E8F0',
    prayers: {
      imsak: { bg: 'rgba(6, 78, 59, 0.90)', border: '#6EE7B7', accent: '#D1FAE5' },
      subuh: { bg: 'rgba(6, 78, 59, 0.95)', border: '#34D399', accent: '#A7F3D0' },
      syuruq: { bg: 'rgba(15, 118, 110, 0.90)', border: '#5EEAD4', accent: '#CCFBF1' },
      dzuhur: { bg: 'rgba(13, 148, 136, 0.94)', border: '#5EEAD4', accent: '#CCFBF1' },
      ashar: { bg: 'rgba(161, 98, 7, 0.94)', border: '#FACC15', accent: '#FEF08A' },
      maghrib: { bg: 'rgba(154, 52, 18, 0.94)', border: '#FDBA74', accent: '#FFEDD5' },
      isya: { bg: 'rgba(17, 94, 89, 0.95)', border: '#F3CF7A', accent: '#FDE68A' },
    },
  },
  classic_ivory: {
    overlay: 'linear-gradient(180deg, rgba(38,34,27,0.84) 0%, rgba(58,52,42,0.94) 100%)',
    accent: '#FDE68A',
    card: 'rgba(58, 52, 42, 0.92)',
    border: 'rgba(253, 230, 138, 0.45)',
    text: '#FFFFFF',
    mutedText: '#F5F5F4',
    prayers: {
      imsak: { bg: 'rgba(68, 64, 60, 0.90)', border: '#A8A29E', accent: '#E7E5E4' },
      subuh: { bg: 'rgba(68, 64, 60, 0.95)', border: '#D6D3D1', accent: '#F5F5F4' },
      syuruq: { bg: 'rgba(87, 83, 78, 0.90)', border: '#D6D3D1', accent: '#F5F5F4' },
      dzuhur: { bg: 'rgba(120, 113, 108, 0.94)', border: '#E7E5E4', accent: '#FAFAF9' },
      ashar: { bg: 'rgba(146, 64, 14, 0.94)', border: '#FCD34D', accent: '#FEF3C7' },
      maghrib: { bg: 'rgba(154, 52, 18, 0.94)', border: '#FDBA74', accent: '#FFEDD5' },
      isya: { bg: 'rgba(41, 37, 36, 0.95)', border: '#FDE68A', accent: '#FEF9C3' },
    },
  },
  warm_sand: {
    overlay: 'linear-gradient(180deg, rgba(46,28,16,0.84) 0%, rgba(74,45,26,0.94) 100%)',
    accent: '#FDBA74',
    card: 'rgba(74, 45, 26, 0.92)',
    border: 'rgba(253, 186, 116, 0.45)',
    text: '#FFFFFF',
    mutedText: '#FFEDD5',
    prayers: {
      imsak: { bg: 'rgba(67, 20, 7, 0.90)', border: '#FDBA74', accent: '#FFEDD5' },
      subuh: { bg: 'rgba(124, 45, 18, 0.94)', border: '#FDBA74', accent: '#FFEDD5' },
      syuruq: { bg: 'rgba(120, 53, 15, 0.90)', border: '#FCD34D', accent: '#FEF3C7' },
      dzuhur: { bg: 'rgba(180, 83, 9, 0.94)', border: '#FCD34D', accent: '#FEF3C7' },
      ashar: { bg: 'rgba(161, 98, 7, 0.94)', border: '#FDE047', accent: '#FEF9C3' },
      maghrib: { bg: 'rgba(194, 65, 12, 0.95)', border: '#FB923C', accent: '#FED7AA' },
      isya: { bg: 'rgba(67, 20, 7, 0.95)', border: '#FDBA74', accent: '#FFEDD5' },
    },
  },
  minimalist_dark: {
    overlay: 'linear-gradient(180deg, rgba(12,12,14,0.90) 0%, rgba(24,24,27,0.96) 100%)',
    accent: '#34D399',
    card: 'rgba(24, 24, 27, 0.94)',
    border: 'rgba(52, 211, 153, 0.45)',
    text: '#FFFFFF',
    mutedText: '#E2E8F0',
    prayers: {
      imsak: { bg: 'rgba(24, 24, 27, 0.92)', border: '#64748B', accent: '#94A3B8' },
      subuh: { bg: 'rgba(24, 24, 27, 0.96)', border: '#38BDF8', accent: '#BAE6FD' },
      syuruq: { bg: 'rgba(24, 24, 27, 0.92)', border: '#94A3B8', accent: '#CBD5E1' },
      dzuhur: { bg: 'rgba(24, 24, 27, 0.96)', border: '#34D399', accent: '#A7F3D0' },
      ashar: { bg: 'rgba(24, 24, 27, 0.96)', border: '#FBBF24', accent: '#FDE68A' },
      maghrib: { bg: 'rgba(24, 24, 27, 0.96)', border: '#FB7185', accent: '#FECDD3' },
      isya: { bg: 'rgba(24, 24, 27, 0.96)', border: '#A78BFA', accent: '#DDD6FE' },
    },
  },
  bright_sky: {
    isLight: true,
    overlay: 'linear-gradient(180deg, rgba(224,242,254,0.88) 0%, rgba(186,230,253,0.92) 100%)',
    accent: '#0284C7',
    card: 'rgba(255, 255, 255, 0.94)',
    border: 'rgba(2, 132, 199, 0.35)',
    text: '#0F172A',
    mutedText: '#334155',
    prayers: {
      imsak: { bg: '#0891B2', border: '#67E8F9', accent: '#ECFEFF' },
      subuh: { bg: '#2563EB', border: '#93C5FD', accent: '#EFF6FF' },
      syuruq: { bg: '#0284C7', border: '#7DD3FC', accent: '#F0F9FF' },
      dzuhur: { bg: '#0D9488', border: '#5EEAD4', accent: '#F0FDFA' },
      ashar: { bg: '#D97706', border: '#FCD34D', accent: '#FFFBEB' },
      maghrib: { bg: '#EA580C', border: '#FDBA74', accent: '#FFF7ED' },
      isya: { bg: '#4F46E5', border: '#A5B4FC', accent: '#EEF2FF' },
    },
  },
  bright_emerald: {
    isLight: true,
    overlay: 'linear-gradient(180deg, rgba(236,253,245,0.90) 0%, rgba(209,250,229,0.94) 100%)',
    accent: '#047857',
    card: 'rgba(255, 255, 255, 0.95)',
    border: 'rgba(4, 120, 87, 0.35)',
    text: '#064E3B',
    mutedText: '#1E293B',
    prayers: {
      imsak: { bg: '#0F766E', border: '#5EEAD4', accent: '#F0FDFA' },
      subuh: { bg: '#047857', border: '#6EE7B7', accent: '#ECFDF5' },
      syuruq: { bg: '#0D9488', border: '#99F6E4', accent: '#F0FDFA' },
      dzuhur: { bg: '#059669', border: '#6EE7B7', accent: '#ECFDF5' },
      ashar: { bg: '#B45309', border: '#FCD34D', accent: '#FFFBEB' },
      maghrib: { bg: '#C2410C', border: '#FDBA74', accent: '#FFF7ED' },
      isya: { bg: '#115E59', border: '#5EEAD4', accent: '#F0FDFA' },
    },
  },
  bright_ivory: {
    isLight: true,
    overlay: 'linear-gradient(180deg, rgba(254,249,235,0.90) 0%, rgba(254,243,199,0.92) 100%)',
    accent: '#B45309',
    card: 'rgba(255, 255, 255, 0.95)',
    border: 'rgba(180, 83, 9, 0.35)',
    text: '#451A03',
    mutedText: '#57534E',
    prayers: {
      imsak: { bg: '#78716C', border: '#D6D3D1', accent: '#FAFAF9' },
      subuh: { bg: '#0369A1', border: '#7DD3FC', accent: '#F0F9FF' },
      syuruq: { bg: '#A16207', border: '#FDE047', accent: '#FEFCE8' },
      dzuhur: { bg: '#047857', border: '#6EE7B7', accent: '#ECFDF5' },
      ashar: { bg: '#B45309', border: '#FCD34D', accent: '#FFFBEB' },
      maghrib: { bg: '#C2410C', border: '#FDBA74', accent: '#FFF7ED' },
      isya: { bg: '#57534E', border: '#D6D3D1', accent: '#FAFAF9' },
    },
  },
};

const TAWUN_THEMES = {
  midnight_sapphire: {
    surface: 'rgba(15, 26, 48, 0.72)',
    chipBg: 'rgba(245, 184, 46, 0.18)',
    tickerBg: 'rgba(255, 255, 255, 0.16)',
    accent: '#F5B82E',
    inColor: '#34D399',
    text: '#FFFFFF',
    mutedText: '#E2E8F0',
    textShadow: 'none',
  },
  emerald_gold: {
    surface: 'rgba(11, 77, 58, 0.74)',
    chipBg: 'rgba(243, 207, 122, 0.20)',
    tickerBg: 'rgba(255, 255, 255, 0.16)',
    accent: '#F3CF7A',
    inColor: '#A7F3D0',
    text: '#FFFFFF',
    mutedText: '#E2E8F0',
    textShadow: 'none',
  },
  classic_ivory: {
    surface: 'rgba(58, 52, 42, 0.76)',
    chipBg: 'rgba(253, 230, 138, 0.20)',
    tickerBg: 'rgba(255, 255, 255, 0.16)',
    accent: '#FDE68A',
    inColor: '#86EFAC',
    text: '#FFFFFF',
    mutedText: '#F5F5F4',
    textShadow: 'none',
  },
  warm_sand: {
    surface: 'rgba(74, 45, 26, 0.76)',
    chipBg: 'rgba(253, 186, 116, 0.20)',
    tickerBg: 'rgba(255, 255, 255, 0.16)',
    accent: '#FDBA74',
    inColor: '#86EFAC',
    text: '#FFFFFF',
    mutedText: '#FFEDD5',
    textShadow: 'none',
  },
  minimalist_dark: {
    surface: 'rgba(24, 24, 27, 0.80)',
    chipBg: 'rgba(52, 211, 153, 0.18)',
    tickerBg: 'rgba(255, 255, 255, 0.14)',
    accent: '#34D399',
    inColor: '#6EE7B7',
    text: '#FFFFFF',
    mutedText: '#E2E8F0',
    textShadow: 'none',
  },
  bright_sky: {
    surface: 'rgba(255, 255, 255, 0.82)',
    chipBg: 'rgba(2, 132, 199, 0.14)',
    tickerBg: 'rgba(15, 23, 42, 0.12)',
    accent: '#0284C7',
    inColor: '#047857',
    text: '#0F172A',
    mutedText: '#334155',
    textShadow: 'none',
  },
  bright_emerald: {
    surface: 'rgba(255, 255, 255, 0.84)',
    chipBg: 'rgba(4, 120, 87, 0.14)',
    tickerBg: 'rgba(6, 78, 59, 0.12)',
    accent: '#047857',
    inColor: '#059669',
    text: '#064E3B',
    mutedText: '#1E293B',
    textShadow: 'none',
  },
  bright_ivory: {
    surface: 'rgba(255, 255, 255, 0.84)',
    chipBg: 'rgba(180, 83, 9, 0.14)',
    tickerBg: 'rgba(69, 26, 3, 0.12)',
    accent: '#B45309',
    inColor: '#047857',
    text: '#451A03',
    mutedText: '#57534E',
    textShadow: 'none',
  },
};

// Warna tetap (tidak ikut berubah saat tema diganti) untuk hitung mundur Iqomah & Urgent
const FIXED_COUNTDOWN_STYLE = {
  iqomahBg: '#064E3B',
  iqomahLabel: '#6EE7B7',
  iqomahNumber: '#F5B82E',
  urgentBg: '#7F1D1D',
  urgentLabel: '#FCA5A5',
  urgentNumber: '#FFFFFF',
};

const DEFAULT_ADZAN_MINUTES = 3;
const DEFAULT_KHUTBAH_MINUTES = 35;

const DEFAULT_IQOMAH = {
  subuh: 12,
  dzuhur: 10,
  ashar: 10,
  maghrib: 7,
  isya: 10,
};

const DEFAULT_SHALAT_MINUTES = {
  subuh: 12,
  dzuhur: 12,
  ashar: 12,
  maghrib: 10,
  isya: 12,
};

const HIJRI_MONTHS = [
  'Muharram',
  'Safar',
  'Rabiul Awal',
  'Rabiul Akhir',
  'Jumadil Awal',
  'Jumadil Akhir',
  'Rajab',
  "Sya'ban",
  'Ramadhan',
  'Syawal',
  "Dzulqa'dah",
  'Dzulhijjah',
];

const pad2 = (n) => (n < 10 ? `0${n}` : `${n}`);

function formatClockHms(date) {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

function readCachedAppearance() {
  try {
    return {
      theme: localStorage.getItem('ibnul_qoyyim_tv_theme') || '',
      layout: localStorage.getItem('ibnul_qoyyim_tv_layout') || '',
    };
  } catch {
    return { theme: '', layout: '' };
  }
}

function writeCachedAppearance(theme, layout) {
  try {
    if (theme) localStorage.setItem('ibnul_qoyyim_tv_theme', theme);
    if (layout) localStorage.setItem('ibnul_qoyyim_tv_layout', layout);
  } catch {
    // Abaikan jika WebView membatasi localStorage
  }
}

function readCachedData() {
  try {
    const s = localStorage.getItem('ibnul_qoyyim_tv_settings');
    const t = localStorage.getItem('ibnul_qoyyim_tv_transactions');
    return {
      settings: s ? JSON.parse(s) : null,
      transactions: t ? JSON.parse(t) : null,
    };
  } catch {
    return { settings: null, transactions: null };
  }
}

function writeCachedData(settings, transactions) {
  try {
    if (settings && Object.keys(settings).length > 0) {
      localStorage.setItem('ibnul_qoyyim_tv_settings', JSON.stringify(settings));
    }
    if (Array.isArray(transactions) && transactions.length > 0) {
      localStorage.setItem('ibnul_qoyyim_tv_transactions', JSON.stringify(transactions));
    }
  } catch {
    // Abaikan jika WebView membatasi localStorage
  }
}

function getHijriDateString(date, offsetDays = 0) {
  try {
    const adjusted = new Date(date.getTime() + Number(offsetDays || 0) * 86400000);
    const parts = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    }).formatToParts(adjusted);

    const day = parts.find((p) => p.type === 'day')?.value;
    const monthNum = Number(parts.find((p) => p.type === 'month')?.value);
    const year = parts.find((p) => p.type === 'year')?.value;
    const monthName = HIJRI_MONTHS[monthNum - 1];

    if (!day || !monthName || !year) return '';
    return `${day} ${monthName} ${year} H`;
  } catch {
    return '';
  }
}

function getRamadhanDay(now, startDateStr) {
  if (!startDateStr) return null;
  const start = new Date(`${startDateStr}T00:00:00`);
  if (Number.isNaN(start.getTime())) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.floor((today.getTime() - start.getTime()) / 86400000) + 1;
  if (diffDays >= 1 && diffDays <= 30) return diffDays;
  return null;
}

function playTone(audioCtx, freq = 880, duration = 0.16, volume = 0.25) {
  if (!audioCtx) return;
  try {
    const run = () => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(volume, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    };

    if (audioCtx.state === 'suspended') {
      audioCtx.resume().then(run).catch(() => {});
    } else {
      run();
    }
  } catch {
    // Abaikan jika browser memblokir audio sebelum interaksi user
  }
}

function TvDisplayComponent({ data, showControls = true }) {
  const [cachedData] = useState(() => readCachedData());
  const settings =
    data?.settings && Object.keys(data.settings).length > 0
      ? data.settings
      : cachedData.settings || {};
  const transactions =
    Array.isArray(data?.transactions) && data.transactions.length > 0
      ? data.transactions
      : cachedData.transactions || [];

  useEffect(() => {
    writeCachedData(data?.settings, data?.transactions);
  }, [data?.settings, data?.transactions]);

  const [instantTheme, setInstantTheme] = useState(() => readCachedAppearance().theme);
  const [instantLayout, setInstantLayout] = useState(() => readCachedAppearance().layout);

  useEffect(() => {
    if (settings.active_theme && THEMES[settings.active_theme]) {
      setInstantTheme(settings.active_theme);
    }
    if (settings.active_layout) {
      setInstantLayout(settings.active_layout);
    }
  }, [settings.active_theme, settings.active_layout, settings.updated_at]);

  const activeThemeKey =
    (instantTheme && THEMES[instantTheme] && instantTheme) ||
    settings.active_theme ||
    'midnight_sapphire';
  const theme = THEMES[activeThemeKey] || THEMES.midnight_sapphire;
  const activeTawunTheme = TAWUN_THEMES[activeThemeKey] || TAWUN_THEMES.midnight_sapphire;
  const activeLayout = instantLayout || settings.active_layout || 'classic_bottom';
  const isRamadhanMode = Boolean(settings.ramadhan_mode);
  const primaryText = theme.text || '#FFFFFF';
  const secondaryText = theme.mutedText || '#E2E8F0';
  const accentTextOnBg = theme.isLight ? '#FFFFFF' : '#0F172A';

  const effectiveSettings = useMemo(
    () => ({
      ...settings,
      active_theme: activeThemeKey,
      active_layout: activeLayout,
      tawun_theme: activeTawunTheme,
    }),
    [settings, activeThemeKey, activeLayout, activeTawunTheme]
  );

  const [scale, setScale] = useState(1);
  const [timeOffsetMs, setTimeOffsetMs] = useState(0);
  const [forceKhutbahPreview, setForceKhutbahPreview] = useState(false);
  const [forceShalatPreview, setForceShalatPreview] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [quoteIndex, setQuoteIndex] = useState(0);
  const audioCtxRef = useRef(null);
  const videoRef = useRef(null);
  const lastBeepRef = useRef('');
  const prevModeRef = useRef(null);
  const simulateAdzanRef = useRef(() => {});
  const simulateIqomahRef = useRef(() => {});

  const quotes = useMemo(
    () => (Array.isArray(settings.daily_quotes) ? settings.daily_quotes : []),
    [settings.daily_quotes]
  );

  useEffect(() => {
    const unlock = () => {
      if (!audioCtxRef.current) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
    };

    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    if (quotes.length <= 1) return;
    const t = setInterval(() => {
      setQuoteIndex((prev) => (prev + 1) % quotes.length);
    }, 10000);
    return () => clearInterval(t);
  }, [quotes.length]);

  useEffect(() => {
    const handleResize = () => {
      const scaleX = window.innerWidth / 1920;
      const scaleY = window.innerHeight / 1080;
      setScale(Math.min(scaleX, scaleY));
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    let lastSec = Math.floor((Date.now() + timeOffsetMs) / 1000);
    setNow(new Date(Date.now() + timeOffsetMs));

    const timer = setInterval(() => {
      const currentMs = Date.now() + timeOffsetMs;
      const currentSec = Math.floor(currentMs / 1000);
      if (currentSec !== lastSec) {
        lastSec = currentSec;
        setNow(new Date(currentMs));
      }
    }, 250);

    const onVisibility = () => {
      if (videoRef.current) {
        if (document.hidden) {
          videoRef.current.pause();
        } else {
          videoRef.current.play().catch(() => {});
        }
      }
      if (!document.hidden) {
        const currentMs = Date.now() + timeOffsetMs;
        lastSec = Math.floor(currentMs / 1000);
        setNow(new Date(currentMs));
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [timeOffsetMs]);

  const toggleAudio = () => {
    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) audioCtxRef.current = new AudioCtx();
    }
    const next = !audioEnabled;
    setAudioEnabled(next);
    if (next) {
      playTone(audioCtxRef.current, 660, 0.12, 0.2);
    }
  };

  const balances = useMemo(() => calculateBalances(transactions), [transactions]);

  const dateKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
  const isFriday = now.getDay() === 5;

  const todayJumatInfo = useMemo(() => {
    const todayIso = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
    const list = Array.isArray(settings.jumat_schedule) ? settings.jumat_schedule : [];
    const sorted = [...list].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    const match =
      sorted.find((j) => j.date === todayIso) ||
      sorted.find((j) => (j.date || '') >= todayIso && (j.khatib || j.imam || j.muadzin));

    return {
      khatib: match?.khatib || settings.jumat_khatib || '-',
      imam: match?.imam || settings.jumat_imam || '-',
      muadzin: match?.muadzin || settings.jumat_muadzin || '-',
    };
  }, [dateKey, settings.jumat_schedule, settings.jumat_khatib, settings.jumat_imam, settings.jumat_muadzin]);

  const hijriDateString = useMemo(
    () => getHijriDateString(now, settings.hijri_offset ?? 0),
    [dateKey, settings.hijri_offset]
  );

  const ramadhanDay = useMemo(
    () => (isRamadhanMode ? getRamadhanDay(now, settings.ramadhan_start_date) : null),
    [isRamadhanMode, dateKey, settings.ramadhan_start_date]
  );

  const prayerSchedule = useMemo(() => {
    const cal = settings.prayer_calibration || {};
    const list = calculatePrayerTimes({
      date: now,
      latitude: Number(settings.latitude) || -4.5444,
      longitude: Number(settings.longitude) || 136.8872,
      timezoneOffset: 9,
      offsets: {
        imsak: Number(cal.imsak) || 0,
        subuh: 2 + (Number(cal.subuh) || 0),
        syuruq: -1 + (Number(cal.syuruq) || 0),
        dzuhur: 3 + (Number(cal.dzuhur) || 0),
        ashar: 2 + (Number(cal.ashar) || 0),
        maghrib: 4 + (Number(cal.maghrib) || 0),
        isya: 2 + (Number(cal.isya) || 0),
      },
    });

    return list.map((p) => {
      const [h, m] = p.time.split(':').map(Number);
      return {
        id: p.key,
        label: p.label,
        formatted: p.time,
        hours: h,
        minutes: m,
      };
    });
  }, [dateKey, settings.latitude, settings.longitude, settings.prayer_calibration]);

  const obligatoryPrayers = useMemo(
    () => prayerSchedule.filter((p) => p.id !== 'imsak' && p.id !== 'syuruq'),
    [prayerSchedule]
  );

  const adzanMinutes = Number(settings.adzan_minutes) || DEFAULT_ADZAN_MINUTES;
  const khutbahMinutes = Number(settings.khutbah_minutes) || DEFAULT_KHUTBAH_MINUTES;

  const simulateAdzan = () => {
    if (!obligatoryPrayers.length) return;
    setForceKhutbahPreview(false);
    setForceShalatPreview(false);
    const dzuhur = obligatoryPrayers.find((p) => p.id === 'dzuhur') || obligatoryPrayers[0];
    const target = new Date();
    target.setHours(dzuhur.hours, dzuhur.minutes, 0, 0);
    setTimeOffsetMs(target.getTime() - 10000 - Date.now());
  };

  const simulateIqomah = () => {
    if (!obligatoryPrayers.length) return;
    setForceKhutbahPreview(false);
    setForceShalatPreview(false);
    const dzuhur = obligatoryPrayers.find((p) => p.id === 'dzuhur') || obligatoryPrayers[0];
    const iqomahMap = { ...DEFAULT_IQOMAH, ...(settings.iqomah_minutes || {}) };
    const adzanTime = new Date();
    adzanTime.setHours(dzuhur.hours, dzuhur.minutes, 0, 0);
    const adzanEnd = new Date(adzanTime.getTime() + adzanMinutes * 60000);
    const iqomahEnd = new Date(adzanEnd.getTime() + (Number(iqomahMap.dzuhur) || 10) * 60000);
    setTimeOffsetMs(iqomahEnd.getTime() - 10000 - Date.now());
  };

  simulateAdzanRef.current = simulateAdzan;
  simulateIqomahRef.current = simulateIqomah;

  useEffect(() => {
    let bc = null;
    try {
      bc = new BroadcastChannel('ibnul-qoyyim-tv-appearance');
      bc.onmessage = (event) => {
        const payload = event?.data;
        if (!payload) return;
        if (payload.active_theme && THEMES[payload.active_theme]) {
          setInstantTheme(payload.active_theme);
        }
        if (payload.active_layout) {
          setInstantLayout(payload.active_layout);
        }
        writeCachedAppearance(payload.active_theme, payload.active_layout);
      };
    } catch {
      bc = null;
    }

    const onStorage = (e) => {
      if (e.key === 'ibnul_qoyyim_tv_theme' && e.newValue && THEMES[e.newValue]) {
        setInstantTheme(e.newValue);
      }
      if (e.key === 'ibnul_qoyyim_tv_layout' && e.newValue) {
        setInstantLayout(e.newValue);
      }
    };
    window.addEventListener('storage', onStorage);

    let channel = null;
    if (supabase) {
      channel = supabase
        .channel('masjid-tv-control')
        .on('broadcast', { event: 'appearance' }, ({ payload }) => {
          if (!payload) return;
          if (payload.active_theme && THEMES[payload.active_theme]) {
            setInstantTheme(payload.active_theme);
          }
          if (payload.active_layout) {
            setInstantLayout(payload.active_layout);
          }
          writeCachedAppearance(payload.active_theme, payload.active_layout);
        })
        .on('broadcast', { event: 'test_mode' }, ({ payload }) => {
          const mode = payload?.mode || 'none';
          if (mode === 'none') {
            setForceKhutbahPreview(false);
            setForceShalatPreview(false);
            setTimeOffsetMs(0);
          } else if (mode === 'adzan') {
            simulateAdzanRef.current();
          } else if (mode === 'iqomah') {
            simulateIqomahRef.current();
          } else if (mode === 'shalat') {
            setForceKhutbahPreview(false);
            setForceShalatPreview(true);
          } else if (mode === 'khutbah') {
            setForceShalatPreview(false);
            setForceKhutbahPreview(true);
          }
        })
        .subscribe();
    }

    return () => {
      bc?.close();
      window.removeEventListener('storage', onStorage);
      if (channel && supabase) supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    const testMode = settings.test_mode;
    if (!testMode || testMode === 'none') {
      setForceKhutbahPreview(false);
      setForceShalatPreview(false);
      setTimeOffsetMs(0);
      return;
    }

    if (testMode === 'adzan') {
      simulateAdzan();
    } else if (testMode === 'iqomah') {
      simulateIqomah();
    } else if (testMode === 'shalat') {
      setForceKhutbahPreview(false);
      setForceShalatPreview(true);
    } else if (testMode === 'khutbah') {
      setForceShalatPreview(false);
      setForceKhutbahPreview(true);
    }
  }, [settings.test_mode, settings.test_mode_at]);

  const prayerStatus = useMemo(() => {
    if (forceKhutbahPreview) {
      return {
        mode: 'khutbah',
        id: 'dzuhur',
        label: "Jum'at",
        diffSec: khutbahMinutes * 60,
        countdown: `${pad2(khutbahMinutes)}:00`,
      };
    }

    if (forceShalatPreview) {
      const shalatMin = Number(settings.shalat_minutes?.dzuhur) || DEFAULT_SHALAT_MINUTES.dzuhur;
      return {
        mode: 'shalat',
        id: 'dzuhur',
        label: isFriday ? "Jum'at" : 'Dzuhur',
        diffSec: shalatMin * 60,
        countdown: `${pad2(shalatMin)}:00`,
      };
    }

    const iqomahMap = { ...DEFAULT_IQOMAH, ...(settings.iqomah_minutes || {}) };
    const shalatMap = { ...DEFAULT_SHALAT_MINUTES, ...(settings.shalat_minutes || {}) };

    for (const p of obligatoryPrayers) {
      const adzanStart = new Date(now);
      adzanStart.setHours(p.hours, p.minutes, 0, 0);
      const adzanEnd = new Date(adzanStart.getTime() + adzanMinutes * 60000);

      if (now >= adzanStart && now < adzanEnd) {
        const diffSec = Math.max(0, Math.floor((adzanEnd - now) / 1000));
        return {
          mode: 'adzan',
          id: p.id,
          label: isFriday && p.id === 'dzuhur' ? "Jum'at" : p.label,
          diffSec,
          countdown: `${pad2(Math.floor(diffSec / 60))}:${pad2(diffSec % 60)}`,
        };
      }

      if (isFriday && p.id === 'dzuhur') {
        const khutbahEnd = new Date(adzanEnd.getTime() + khutbahMinutes * 60000);
        if (now >= adzanEnd && now < khutbahEnd) {
          const diffSec = Math.max(0, Math.floor((khutbahEnd - now) / 1000));
          return {
            mode: 'khutbah',
            id: p.id,
            label: "Jum'at",
            diffSec,
            countdown: `${pad2(Math.floor(diffSec / 60))}:${pad2(diffSec % 60)}`,
          };
        }

        const shalatEnd = new Date(khutbahEnd.getTime() + (Number(shalatMap.dzuhur) || 12) * 60000);
        if (now >= khutbahEnd && now < shalatEnd) {
          const diffSec = Math.max(0, Math.floor((shalatEnd - now) / 1000));
          return {
            mode: 'shalat',
            id: p.id,
            label: "Jum'at",
            diffSec,
            countdown: `${pad2(Math.floor(diffSec / 60))}:${pad2(diffSec % 60)}`,
          };
        }
        continue;
      }

      const iqomahEnd = new Date(adzanEnd.getTime() + (Number(iqomahMap[p.id]) || 10) * 60000);
      if (now >= adzanEnd && now < iqomahEnd) {
        const diffSec = Math.max(0, Math.floor((iqomahEnd - now) / 1000));
        return {
          mode: 'iqomah',
          id: p.id,
          label: p.label,
          diffSec,
          countdown: `${pad2(Math.floor(diffSec / 60))}:${pad2(diffSec % 60)}`,
        };
      }

      const shalatEnd = new Date(iqomahEnd.getTime() + (Number(shalatMap[p.id]) || 12) * 60000);
      if (now >= iqomahEnd && now < shalatEnd) {
        const diffSec = Math.max(0, Math.floor((shalatEnd - now) / 1000));
        return {
          mode: 'shalat',
          id: p.id,
          label: p.label,
          diffSec,
          countdown: `${pad2(Math.floor(diffSec / 60))}:${pad2(diffSec % 60)}`,
        };
      }
    }

    let target = null;
    for (const p of obligatoryPrayers) {
      const dt = new Date(now);
      dt.setHours(p.hours, p.minutes, 0, 0);
      if (dt > now) {
        target = { ...p, targetDate: dt };
        break;
      }
    }
    if (!target && obligatoryPrayers.length > 0) {
      const subuh = obligatoryPrayers[0];
      const dt = new Date(now);
      dt.setDate(dt.getDate() + 1);
      dt.setHours(subuh.hours, subuh.minutes, 0, 0);
      target = { ...subuh, targetDate: dt };
    }

    if (!target) {
      return { mode: 'countdown', id: 'subuh', label: 'Subuh', diffSec: 0, countdown: '00:00:00' };
    }

    const diffSec = Math.max(0, Math.floor((target.targetDate - now) / 1000));
    const hrs = pad2(Math.floor(diffSec / 3600));
    const mins = pad2(Math.floor((diffSec % 3600) / 60));
    const secs = pad2(diffSec % 60);

    return {
      mode: 'countdown',
      id: target.id,
      label: isFriday && target.id === 'dzuhur' ? "Jum'at" : target.label,
      diffSec,
      countdown: `${hrs}:${mins}:${secs}`,
    };
  }, [
    obligatoryPrayers,
    now,
    settings.iqomah_minutes,
    settings.shalat_minutes,
    adzanMinutes,
    khutbahMinutes,
    isFriday,
    forceKhutbahPreview,
    forceShalatPreview,
  ]);

  useEffect(() => {
    if (!audioEnabled) return;
    const { mode, id, diffSec } = prayerStatus;
    const prevMode = prevModeRef.current;
    prevModeRef.current = mode;

    const ensureAudioCtx = () => {
      if (!audioCtxRef.current) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      return audioCtxRef.current;
    };

    if (prevMode !== null && prevMode !== 'adzan' && mode === 'adzan') {
      const ctx = ensureAudioCtx();
      playTone(ctx, 880, 0.7, 0.35);
      return;
    }

    if (mode !== 'adzan' && mode !== 'khutbah' && mode !== 'shalat' && diffSec <= 10 && diffSec > 0) {
      const key = `${mode}-${id}-${diffSec}`;
      if (lastBeepRef.current !== key) {
        lastBeepRef.current = key;
        const ctx = ensureAudioCtx();
        playTone(ctx, mode === 'iqomah' ? 987 : 784, 0.14, 0.25);
      }
    }
  }, [audioEnabled, prayerStatus]);

  const timeString = formatClockHms(now);

  const dateString = useMemo(
    () =>
      now
        .toLocaleDateString('id-ID', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
        .replace(/^Minggu\b/i, 'Ahad'),
    [dateKey]
  );

  const runningText =
    settings.running_text ||
    'Luruskan dan rapatkan shaf. Mohon nonaktifkan atau heningkan ponsel selama berada di dalam masjid.';

  const bgImage =
    settings.background_url ||
    'https://images.unsplash.com/photo-1564769625905-50e93615e769?auto=format&fit=crop&w=1920&q=75';

  const isKhutbahMode = prayerStatus.mode === 'khutbah';
  const isShalatMode = prayerStatus.mode === 'shalat';
  const isUrgent =
    prayerStatus.mode !== 'adzan' && !isKhutbahMode && !isShalatMode && prayerStatus.diffSec <= 10;
  const isAdzanMode = prayerStatus.mode === 'adzan';
  const showFullscreenOverlay =
    !isKhutbahMode && !isShalatMode && (isAdzanMode || prayerStatus.mode === 'iqomah' || isUrgent);

  const overlaySurfaceBg = theme.isLight ? '#F8FAFC' : '#0B1220';
  const overlayAccentText = theme.accent;
  const overlayCardBg = theme.card;
  const overlayBorder = theme.border;

  // Mode Adzan ikut warna tema; Iqomah & Urgent pakai warna tetap
  const overlayBg = isUrgent
    ? FIXED_COUNTDOWN_STYLE.urgentBg
    : isAdzanMode
    ? overlaySurfaceBg
    : FIXED_COUNTDOWN_STYLE.iqomahBg;

  const overlayLabelColor = isUrgent
    ? FIXED_COUNTDOWN_STYLE.urgentLabel
    : isAdzanMode
    ? overlayAccentText
    : FIXED_COUNTDOWN_STYLE.iqomahLabel;

  const overlayNumberColor = isUrgent
    ? FIXED_COUNTDOWN_STYLE.urgentNumber
    : isAdzanMode
    ? overlayAccentText
    : FIXED_COUNTDOWN_STYLE.iqomahNumber;

  const activeQuote = quotes.length > 0 ? quotes[quoteIndex % quotes.length] : null;
  const activeQuoteNarrator = activeQuote
    ? activeQuote.source || activeQuote.narrator || activeQuote.riwayat || activeQuote.periwayat || activeQuote.rawi
    : null;

  const countdownHeaderLabel = isAdzanMode
    ? `Adzan ${prayerStatus.label}:`
    : prayerStatus.mode === 'iqomah'
    ? `Iqomah ${prayerStatus.label}:`
    : prayerStatus.mode === 'shalat'
    ? `Shalat ${prayerStatus.label}:`
    : isRamadhanMode && prayerStatus.id === 'maghrib'
    ? 'Buka Puasa (Maghrib):'
    : `Menuju ${prayerStatus.label}:`;

  const renderIdentity = (compact = false) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: compact ? '16px' : '24px', minWidth: 0 }}>
      {settings.logo_url && (
        <img
          src={settings.logo_url}
          alt="Logo Masjid"
          style={{
            width: compact ? '74px' : '104px',
            height: compact ? '74px' : '104px',
            objectFit: 'contain',
            borderRadius: '20px',
            backgroundColor: theme.isLight ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.12)',
            border: `1.5px solid ${theme.border}`,
            padding: '8px',
            flexShrink: 0,
          }}
        />
      )}
      <div style={{ minWidth: 0 }}>
        <h1
          style={{
            margin: 0,
            fontSize: compact ? '38px' : '54px',
            fontWeight: '800',
            letterSpacing: '-0.5px',
            color: theme.accent,
            lineHeight: 1.08,
          }}
        >
          {settings.name || 'Masjid Ibnul Qoyyim'}
        </h1>
        <p
          style={{
            margin: '6px 0 0',
            fontSize: compact ? '18px' : '23px',
            opacity: 0.92,
            color: primaryText,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <MapPin size={compact ? 18 : 22} color={theme.accent} style={{ flexShrink: 0 }} />
          {settings.address || 'Timika, Papua Tengah'}
        </p>
        {settings.show_finance_on_tv !== false && (
          <div
            style={{
              marginTop: '10px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              backgroundColor: theme.card,
              border: `1.5px solid ${theme.border}`,
              borderRadius: '999px',
              padding: compact ? '6px 16px' : '9px 24px',
              fontSize: compact ? '17px' : '21px',
              fontWeight: '700',
              color: primaryText,
            }}
          >
            <Wallet size={compact ? 18 : 22} color={theme.accent} />
            <span>Saldo Kas:</span>
            <span style={{ color: theme.accent, fontFamily: '"JetBrains Mono", monospace' }}>
              {formatRupiah(balances.total)}
            </span>
          </div>
        )}
      </div>
    </div>
  );

  const renderClockBlock = (align = 'right', size = '94px') => (
    <div style={{ textAlign: align }}>
      <div
        style={{
          fontSize: size,
          fontWeight: '800',
          lineHeight: 0.95,
          fontFamily: '"JetBrains Mono", monospace',
          color: primaryText,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {timeString}
      </div>
      <p style={{ margin: '10px 0 0', fontSize: align === 'center' ? '26px' : '24px', color: theme.accent, fontWeight: '700' }}>
        {dateString}
      </p>
      {(hijriDateString || isRamadhanMode) && (
        <p style={{ margin: '4px 0 0', fontSize: align === 'center' ? '21px' : '19px', color: secondaryText, fontWeight: '600', opacity: 0.94 }}>
          {hijriDateString}
          {isRamadhanMode && (
            <span style={{ marginLeft: '10px', color: theme.isLight ? '#047857' : '#6EE7B7', fontWeight: '800' }}>
              - {ramadhanDay ? `Ramadhan Hari ke-${ramadhanDay}` : 'Mode Ramadhan'}
            </span>
          )}
        </p>
      )}
      <div
        style={{
          marginTop: '12px',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '10px',
          backgroundColor: isUrgent ? '#DC2626' : theme.card,
          border: `2px solid ${
            isUrgent
              ? '#FCA5A5'
              : isAdzanMode
              ? '#FDE68A'
              : prayerStatus.mode === 'iqomah'
              ? '#34D399'
              : isRamadhanMode && prayerStatus.id === 'maghrib'
              ? '#6EE7B7'
              : theme.accent
          }`,
          borderRadius: '999px',
          padding: align === 'center' ? '10px 24px' : '8px 22px',
          fontSize: align === 'center' ? '22px' : '21px',
          fontWeight: '800',
          color: isUrgent ? '#FFFFFF' : primaryText,
        }}
      >
        <Clock size={align === 'center' ? 24 : 22} color={isUrgent ? '#FFFFFF' : theme.accent} />
        <span>{countdownHeaderLabel}</span>
        <span
          style={{
            color: isUrgent ? '#FFFFFF' : theme.accent,
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: align === 'center' ? '25px' : '24px',
            fontWeight: '800',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          -{prayerStatus.countdown}
        </span>
      </div>
    </div>
  );

  const renderCountdownBadge = () => (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '12px',
        backgroundColor: isUrgent ? '#DC2626' : theme.card,
        border: `2.5px solid ${isUrgent ? '#FCA5A5' : theme.accent}`,
        borderRadius: '999px',
        padding: '12px 26px',
        fontSize: '24px',
        fontWeight: '800',
        color: isUrgent ? '#FFFFFF' : primaryText,
        flexShrink: 0,
        boxShadow: '0 4px 14px rgba(0,0,0,0.12)',
      }}
    >
      <Clock size={26} color={isUrgent ? '#FFFFFF' : theme.accent} />
      <span>{countdownHeaderLabel}</span>
      <span
        style={{
          color: isUrgent ? '#FFFFFF' : theme.accent,
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: '28px',
          fontWeight: '800',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        -{prayerStatus.countdown}
      </span>
    </div>
  );

  const renderQrisCard = (height = '450px') =>
    settings.qris_url ? (
      <div
        style={{
          backgroundColor: theme.card,
          border: `2px solid ${theme.border}`,
          borderRadius: '26px',
          padding: '22px',
          height,
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          color: primaryText,
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            color: theme.accent,
            fontSize: '17px',
            fontWeight: '800',
            textTransform: 'uppercase',
            letterSpacing: '1px',
            marginBottom: '14px',
          }}
        >
          <QrCode size={20} /> Infaq via QRIS
        </div>
        <div
          style={{
            backgroundColor: '#FFFFFF',
            padding: '14px',
            borderRadius: '18px',
            width: '100%',
            boxSizing: 'border-box',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <img
            src={settings.qris_url}
            alt="QRIS Infaq Masjid"
            style={{
              width: '100%',
              maxWidth: '240px',
              maxHeight: '240px',
              objectFit: 'contain',
              display: 'block',
              borderRadius: '8px',
            }}
          />
        </div>
        <p style={{ margin: '12px 0 0', fontSize: '15px', fontWeight: '700', opacity: 0.92, lineHeight: 1.35 }}>
          Scan dengan m-Banking atau e-Wallet
        </p>
      </div>
    ) : null;

  const renderQuoteStrip = (minHeight = '92px') =>
    activeQuote ? (
      <div
        style={{
          backgroundColor: theme.card,
          border: `1.5px solid ${theme.border}`,
          borderRadius: '18px',
          padding: '12px 28px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          minHeight,
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            color: theme.isLight ? '#047857' : '#6EE7B7',
            backgroundColor: theme.isLight ? 'rgba(16, 185, 129, 0.12)' : 'rgba(16, 185, 129, 0.16)',
            border: '1px solid rgba(110, 231, 183, 0.45)',
            borderRadius: '999px',
            padding: '3px 12px',
            fontSize: '11px',
            fontWeight: '800',
            textTransform: 'uppercase',
            letterSpacing: '1.1px',
            marginBottom: '6px',
          }}
        >
          <Quote size={13} /> Mutiara Hikmah &amp; Hadits
        </div>
        {activeQuote.arabic && (
          <p
            dir="rtl"
            style={{
              margin: '0 0 4px',
              fontSize: '21px',
              lineHeight: 1.4,
              fontFamily: '"Amiri", serif',
              color: theme.accent,
            }}
          >
            {activeQuote.arabic}
          </p>
        )}
        <p style={{ margin: 0, fontSize: '16px', fontWeight: '600', lineHeight: 1.35, color: primaryText }}>
          &ldquo;{activeQuote.translation}&rdquo;
          {activeQuoteNarrator && (
            <span style={{ marginLeft: '8px', fontSize: '14px', fontWeight: '700', color: theme.accent }}>
              — {activeQuoteNarrator}
            </span>
          )}
        </p>
      </div>
    ) : null;

  const renderPrayerCardsRow = (compact = false) => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(7, 1fr)',
        gap: '14px',
        padding: compact ? '0' : '0 52px 24px',
      }}
    >
      {prayerSchedule.map((p) => {
        const pTheme = theme.prayers?.[p.id] || {
          bg: theme.card,
          border: theme.border,
          accent: theme.accent,
        };
        const isNext = p.id === prayerStatus.id;
        const isRamadhanHighlight = isRamadhanMode && (p.id === 'imsak' || p.id === 'maghrib');

        return (
          <div
            key={p.id}
            style={{
              backgroundColor: isNext ? theme.accent : pTheme.bg,
              border: isNext
                ? '3px solid #FFFFFF'
                : isRamadhanHighlight
                ? '3px solid #6EE7B7'
                : `2px solid ${pTheme.border}`,
              borderRadius: '20px',
              padding: compact ? '14px 8px' : '20px 10px',
              textAlign: 'center',
              transform: isNext ? 'translateY(-6px)' : 'none',
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: compact ? '16px' : '18px',
                fontWeight: '800',
                color: isNext ? accentTextOnBg : isRamadhanHighlight ? '#6EE7B7' : pTheme.accent,
                textTransform: 'uppercase',
                letterSpacing: '1.2px',
              }}
            >
              {isFriday && p.id === 'dzuhur' ? "Jum'at" : p.label}
              {isNext && <span className="tv-prayer-dot" />}
            </p>
            <p
              style={{
                margin: '6px 0 0',
                fontSize: compact ? '34px' : '42px',
                fontWeight: '800',
                fontFamily: '"JetBrains Mono", monospace',
                color: isNext ? accentTextOnBg : '#FFFFFF',
              }}
            >
              {p.formatted}
            </p>
          </div>
        );
      })}
    </div>
  );

  const renderPrayerCardsColumn = (compact = false) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: compact ? '10px' : '12px', height: '100%', justifyContent: 'space-between' }}>
      {prayerSchedule.map((p) => {
        const pTheme = theme.prayers?.[p.id] || {
          bg: theme.card,
          border: theme.border,
          accent: theme.accent,
        };
        const isNext = p.id === prayerStatus.id;
        const isRamadhanHighlight = isRamadhanMode && (p.id === 'imsak' || p.id === 'maghrib');

        return (
          <div
            key={p.id}
            style={{
              backgroundColor: isNext ? theme.accent : pTheme.bg,
              border: isNext
                ? '3px solid #FFFFFF'
                : isRamadhanHighlight
                ? '2.5px solid #6EE7B7'
                : `1.5px solid ${pTheme.border}`,
              borderRadius: '18px',
              padding: compact ? '12px 18px' : '16px 24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: compact ? '20px' : '24px',
                fontWeight: '800',
                color: isNext ? accentTextOnBg : isRamadhanHighlight ? '#6EE7B7' : pTheme.accent,
                textTransform: 'uppercase',
                letterSpacing: '1.2px',
              }}
            >
              {isFriday && p.id === 'dzuhur' ? "Jum'at" : p.label}
              {isNext && <span className="tv-prayer-dot" />}
            </p>
            <p
              style={{
                margin: 0,
                fontSize: compact ? '34px' : '40px',
                fontWeight: '800',
                fontFamily: '"JetBrains Mono", monospace',
                color: isNext ? accentTextOnBg : '#FFFFFF',
              }}
            >
              {p.formatted}
            </p>
          </div>
        );
      })}
    </div>
  );

  const renderRunningText = () => (
    <div
      style={{
        marginTop: '0px',
        backgroundColor: theme.accent,
        color: accentTextOnBg,
        padding: '14px 0',
        overflow: 'hidden',
        whiteSpace: 'nowrap',
        fontWeight: '800',
        fontSize: '23px',
        position: 'relative',
        zIndex: 10,
        contain: 'layout paint',
      }}
    >
      <div className="tv-marquee-track">
        <span>{runningText}</span>
        <span aria-hidden="true" style={{ marginLeft: '120px' }}>{runningText}</span>
      </div>
    </div>
  );

  const hasVideoBg = Boolean(settings.background_video_url);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: theme.isLight ? '#F8FAFC' : '#000000',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
      }}
    >
      <style>{`
        @keyframes tvMarquee {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        .tv-marquee-track {
          display: inline-flex;
          white-space: nowrap;
          animation: tvMarquee 45s linear infinite;
          contain: layout paint;
        }
        @keyframes prayerDotPulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.25; transform: scale(0.8); }
        }
        .tv-prayer-dot {
          display: inline-block;
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background-color: ${accentTextOnBg};
          margin-left: 8px;
          vertical-align: middle;
          animation: prayerDotPulse 1.3s ease-in-out infinite;
          will-change: opacity, transform;
        }
      `}</style>

      {isShalatMode && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 5000,
            backgroundColor: '#05080F',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: '40px',
            color: '#CBD5E1',
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: '24px',
              fontWeight: '700',
              letterSpacing: '3px',
              textTransform: 'uppercase',
              color: theme.accent || '#F5B82E',
              opacity: 0.85,
            }}
          >
            Shalat {prayerStatus.label} Sedang Berlangsung
          </p>
          <h2
            style={{
              margin: '18px 0 10px',
              fontSize: 'clamp(34px, 5vw, 56px)',
              fontWeight: '800',
              color: '#F8FAFC',
            }}
          >
            Mohon Tenang &amp; Luruskan Shaf
          </h2>
          <p
            style={{
              margin: '0 0 14px',
              fontSize: '22px',
              opacity: 0.72,
              fontFamily: '"JetBrains Mono", monospace',
            }}
          >
            {timeString} • Sisa estimasi {prayerStatus.countdown}
          </p>
          <p style={{ margin: 0, fontSize: '19px', opacity: 0.6 }}>
            {settings.name || 'Masjid Ibnul Qoyyim'}
          </p>
        </div>
      )}

      {!isShalatMode && isKhutbahMode && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 5000,
            backgroundColor: overlaySurfaceBg,
            backgroundImage: theme.overlay,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: '40px',
            color: primaryText,
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              backgroundColor: overlayCardBg,
              border: `1.5px solid ${overlayBorder}`,
              borderRadius: '999px',
              padding: '10px 24px',
              fontSize: '20px',
              fontWeight: '800',
              letterSpacing: '2px',
              textTransform: 'uppercase',
              color: overlayAccentText,
              marginBottom: '20px',
            }}
          >
            <Mic size={22} /> Khutbah Jum&apos;at Sedang Berlangsung
          </div>

          <h2 style={{ margin: 0, fontSize: 'clamp(34px, 5vw, 60px)', fontWeight: '800', color: primaryText, lineHeight: 1.2 }}>
            Mohon Diam &amp; Dengarkan Khutbah
          </h2>

          <p style={{ margin: '16px 0 36px', fontSize: '22px', color: secondaryText, maxWidth: '780px', lineHeight: 1.5 }}>
            “Jika engkau berkata kepada temanmu ‘diamlah’ pada hari Jum&apos;at saat imam sedang berkhutbah, maka sungguh engkau telah berbuat sia-sia.” (HR. Bukhari &amp; Muslim)
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(180px, 280px))',
              gap: '18px',
              width: '100%',
              maxWidth: '880px',
              marginBottom: '36px',
            }}
          >
            {[
              { label: 'Khatib', value: todayJumatInfo.khatib },
              { label: 'Imam', value: todayJumatInfo.imam },
              { label: 'Muadzin', value: todayJumatInfo.muadzin },
            ].map((item) => (
              <div
                key={item.label}
                style={{
                  backgroundColor: overlayCardBg,
                  border: `1.5px solid ${overlayBorder}`,
                  borderRadius: '18px',
                  padding: '20px 18px',
                }}
              >
                <p style={{ margin: 0, fontSize: '14px', fontWeight: '800', color: overlayAccentText, textTransform: 'uppercase', letterSpacing: '1px' }}>
                  {item.label}
                </p>
                <p style={{ margin: '8px 0 0', fontSize: '24px', fontWeight: '800', color: primaryText }}>
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '20px', color: secondaryText, fontWeight: '700' }}>
            <span style={{ fontFamily: '"JetBrains Mono", monospace', color: overlayAccentText, fontSize: '28px' }}>
              {timeString}
            </span>
            <span>•</span>
            <span>{settings.name || 'Masjid Ibnul Qoyyim'}</span>
          </div>
        </div>
      )}

      {showFullscreenOverlay && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 5000,
            backgroundColor: overlayBg,
            backgroundImage: isAdzanMode ? theme.overlay : 'none',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: '40px',
            color: isAdzanMode ? primaryText : '#FFFFFF',
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: '28px',
              fontWeight: '800',
              letterSpacing: '4px',
              textTransform: 'uppercase',
              color: overlayLabelColor,
            }}
          >
            {isAdzanMode
              ? `Waktu Adzan • ${prayerStatus.label}`
              : prayerStatus.mode === 'iqomah'
              ? `Menuju Iqomah • ${prayerStatus.label}`
              : `Bersiap Masuk Waktu • ${prayerStatus.label}`}
          </p>

          <div
            style={{
              margin: '24px 0',
              fontSize: 'clamp(96px, 18vw, 220px)',
              fontWeight: '800',
              lineHeight: 1,
              fontFamily: '"JetBrains Mono", monospace',
              color: overlayNumberColor,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {prayerStatus.mode === 'countdown'
              ? pad2(prayerStatus.diffSec)
              : prayerStatus.countdown}
          </div>

          <h2 style={{ margin: 0, fontSize: 'clamp(28px, 4vw, 48px)', fontWeight: '800', color: 'inherit' }}>
            {isAdzanMode
              ? 'Dengarkan & Jawablah Seruan Adzan'
              : prayerStatus.mode === 'iqomah'
              ? 'Luruskan & Rapatkan Shaf'
              : `Waktu Sholat ${prayerStatus.label} Segera Tiba`}
          </h2>

          <p style={{ margin: '16px 0 0', fontSize: '22px', opacity: 0.9, maxWidth: '720px' }}>
            {settings.name || 'Masjid Ibnul Qoyyim'} • Mohon heningkan atau nonaktifkan ponsel Anda
          </p>
        </div>
      )}

      {showControls && (
        <div style={{ position: 'fixed', top: '16px', left: '16px', zIndex: 9999, display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <button
            type="button"
            onClick={toggleAudio}
            style={{
              backgroundColor: audioEnabled ? '#059669' : 'rgba(15, 23, 42, 0.90)',
              color: '#FFFFFF',
              border: `1px solid ${audioEnabled ? '#34D399' : 'rgba(255,255,255,0.25)'}`,
              borderRadius: '10px',
              padding: '8px 14px',
              fontSize: '12px',
              fontWeight: '700',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
            }}
          >
            {audioEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            {audioEnabled ? 'Audio Alarm Aktif' : 'Aktifkan Audio'}
          </button>
        </div>
      )}

      <div
        style={{
          position: 'relative',
          width: '1920px',
          height: '1080px',
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
          flexShrink: 0,
          backgroundImage: hasVideoBg ? 'none' : `url(${bgImage})`,
          backgroundColor: theme.isLight ? '#E0F2FE' : '#0A1224',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          color: primaryText,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          overflow: 'hidden',
          contain: 'layout style paint',
        }}
      >
        {hasVideoBg && (
          <video
            ref={videoRef}
            src={settings.background_video_url}
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 0 }}
          />
        )}

        <div style={{ position: 'absolute', inset: 0, background: theme.overlay, zIndex: 1, pointerEvents: 'none' }} />

        {/* LAYOUT 1 BARU: CLEAN SLIDE FULL BESAR (ANTI-OVERFLOW) */}
        {activeLayout === 'clean_slide_left' && (
          <>
            <div
              style={{
                position: 'relative',
                zIndex: 10,
                flex: 1,
                display: 'grid',
                gridTemplateColumns: '420px minmax(0, 1fr)',
                gap: '24px',
                padding: '22px 32px 18px',
                boxSizing: 'border-box',
                minHeight: 0,
                minWidth: 0,
                overflow: 'hidden',
              }}
            >
              {/* PANEL KIRI: Jam Besar + Tanggal + 7 Waktu Sholat Vertikal */}
              <aside style={{ display: 'flex', flexDirection: 'column', gap: '14px', height: '100%', minHeight: 0, minWidth: 0 }}>
                <div
                  style={{
                    backgroundColor: theme.card,
                    border: `2px solid ${theme.border}`,
                    borderRadius: '20px',
                    padding: '16px 18px',
                    textAlign: 'center',
                    flexShrink: 0,
                    boxShadow: '0 4px 14px rgba(0,0,0,0.1)',
                  }}
                >
                  <div
                    style={{
                      fontSize: '64px',
                      fontWeight: '800',
                      lineHeight: 1,
                      fontFamily: '"JetBrains Mono", monospace',
                      color: primaryText,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {timeString}
                  </div>
                  <p style={{ margin: '8px 0 0', fontSize: '20px', color: theme.accent, fontWeight: '800' }}>
                    {dateString}
                  </p>
                  {(hijriDateString || isRamadhanMode) && (
                    <p style={{ margin: '3px 0 0', fontSize: '17px', color: secondaryText, fontWeight: '600' }}>
                      {hijriDateString}
                      {isRamadhanMode && ramadhanDay ? ` • Ramadhan ${ramadhanDay}` : ''}
                    </p>
                  )}
                </div>

                <div style={{ flex: 1, minHeight: 0 }}>
                  {renderPrayerCardsColumn(true)}
                </div>
              </aside>

              {/* AREA KANAN: Header Bersih + Countdown + SLIDE BESAR FULL */}
              <main
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px',
                  height: '100%',
                  minHeight: 0,
                  minWidth: 0,
                  width: '100%',
                  overflow: 'hidden',
                }}
              >
                <header
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '20px',
                    flexShrink: 0,
                    minWidth: 0,
                    width: '100%',
                    boxSizing: 'border-box',
                    backgroundColor: theme.card,
                    border: `1.5px solid ${theme.border}`,
                    borderRadius: '20px',
                    padding: '14px 24px',
                    boxShadow: '0 4px 14px rgba(0,0,0,0.08)',
                  }}
                >
                  {renderIdentity(true)}
                  {renderCountdownBadge()}
                </header>

                <div
                  style={{
                    flex: 1,
                    minHeight: 0,
                    minWidth: 0,
                    width: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                    borderRadius: '22px',
                  }}
                >
                  <InfoSlides settings={effectiveSettings} transactions={transactions} />
                </div>
              </main>
            </div>
            {renderRunningText()}
          </>
        )}

        {activeLayout === 'classic_bottom' && (
          <>
            <header style={{ position: 'relative', zIndex: 10, padding: '32px 52px 8px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '24px' }}>
              {renderIdentity(false)}
              {renderClockBlock('right', '94px')}
            </header>

            <div style={{ position: 'relative', zIndex: 10, width: '100%', padding: '0 52px', boxSizing: 'border-box', display: 'grid', gridTemplateColumns: settings.qris_url ? '1fr 340px' : '1fr', gap: '28px', alignItems: 'stretch', height: '450px' }}>
              <InfoSlides settings={effectiveSettings} transactions={transactions} />
              {renderQrisCard('450px')}
            </div>

            {activeQuote && (
              <div style={{ position: 'relative', zIndex: 10, padding: '0 52px' }}>
                {renderQuoteStrip('92px')}
              </div>
            )}

            <footer style={{ position: 'relative', zIndex: 10 }}>
              {renderPrayerCardsRow(false)}
              {renderRunningText()}
            </footer>
          </>
        )}

        {activeLayout === 'sidebar_left' && (
          <>
            <div style={{ position: 'relative', zIndex: 10, flex: 1, display: 'grid', gridTemplateColumns: '440px 1fr', gap: '28px', padding: '24px 44px 20px', boxSizing: 'border-box', minHeight: 0, overflow: 'hidden' }}>
              <aside style={{ display: 'flex', flexDirection: 'column', gap: '14px', height: '100%', minHeight: 0 }}>
                <div style={{ backgroundColor: theme.card, border: `1.5px solid ${theme.border}`, borderRadius: '20px', padding: '16px 20px', flexShrink: 0 }}>
                  {renderClockBlock('center', '66px')}
                </div>
                <div style={{ flex: 1, minHeight: 0 }}>
                  {renderPrayerCardsColumn()}
                </div>
              </aside>

              <main style={{ display: 'flex', flexDirection: 'column', gap: '14px', height: '100%', minHeight: 0, minWidth: 0, overflow: 'hidden' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '20px', flexShrink: 0 }}>
                  {renderIdentity(true)}
                </div>
                <div style={{ flex: 1, display: 'grid', gridTemplateColumns: settings.qris_url ? '1fr 310px' : '1fr', gap: '20px', minHeight: 0, minWidth: 0, overflow: 'hidden' }}>
                  <div style={{ height: '100%', minHeight: 0, minWidth: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                    <InfoSlides settings={effectiveSettings} transactions={transactions} />
                  </div>
                  {renderQrisCard('100%')}
                </div>
                {activeQuote && (
                  <div style={{ flexShrink: 0 }}>
                    {renderQuoteStrip('88px')}
                  </div>
                )}
              </main>
            </div>
            {renderRunningText()}
          </>
        )}

        {activeLayout === 'sidebar_right' && (
          <>
            <div style={{ position: 'relative', zIndex: 10, flex: 1, display: 'grid', gridTemplateColumns: '1fr 440px', gap: '28px', padding: '24px 44px 20px', boxSizing: 'border-box', minHeight: 0, overflow: 'hidden' }}>
              <main style={{ display: 'flex', flexDirection: 'column', gap: '14px', height: '100%', minHeight: 0, minWidth: 0, overflow: 'hidden' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '20px', flexShrink: 0 }}>
                  {renderIdentity(true)}
                </div>
                <div style={{ flex: 1, display: 'grid', gridTemplateColumns: settings.qris_url ? '1fr 310px' : '1fr', gap: '20px', minHeight: 0, minWidth: 0, overflow: 'hidden' }}>
                  <div style={{ height: '100%', minHeight: 0, minWidth: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                    <InfoSlides settings={effectiveSettings} transactions={transactions} />
                  </div>
                  {renderQrisCard('100%')}
                </div>
                {activeQuote && (
                  <div style={{ flexShrink: 0 }}>
                    {renderQuoteStrip('88px')}
                  </div>
                )}
              </main>

              <aside style={{ display: 'flex', flexDirection: 'column', gap: '14px', height: '100%', minHeight: 0 }}>
                <div style={{ backgroundColor: theme.card, border: `1.5px solid ${theme.border}`, borderRadius: '20px', padding: '16px 20px', flexShrink: 0 }}>
                  {renderClockBlock('center', '66px')}
                </div>
                <div style={{ flex: 1, minHeight: 0 }}>
                  {renderPrayerCardsColumn()}
                </div>
              </aside>
            </div>
            {renderRunningText()}
          </>
        )}

        {activeLayout === 'center_focus' && (
          <>
            <header style={{ position: 'relative', zIndex: 10, padding: '36px 56px 0', display: 'flex', justifyContent: 'center' }}>
              {renderIdentity(true)}
            </header>

            <main style={{ position: 'relative', zIndex: 10, flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '34px', padding: '0 80px' }}>
              {renderClockBlock('center', '168px')}
              <div style={{ width: '100%', maxWidth: '1200px' }}>
                {renderQuoteStrip('110px')}
              </div>
            </main>

            <footer style={{ position: 'relative', zIndex: 10 }}>
              {renderPrayerCardsRow(false)}
              {renderRunningText()}
            </footer>
          </>
        )}

        {activeLayout === 'minimal_split' && (
          <>
            <div style={{ position: 'relative', zIndex: 10, flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '36px', padding: '44px 56px 28px', boxSizing: 'border-box', alignItems: 'center' }}>
              <section style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%', padding: '10px 0' }}>
                {renderIdentity(false)}
                <div style={{ margin: 'auto 0' }}>
                  {renderClockBlock('left', '128px')}
                </div>
                {renderQuoteStrip('110px')}
              </section>

              <section style={{ display: 'grid', gridTemplateColumns: settings.qris_url ? '1fr 290px' : '1fr', gap: '22px', height: '100%', alignItems: 'stretch' }}>
                {renderPrayerCardsColumn()}
                {renderQrisCard('100%')}
              </section>
            </div>
            {renderRunningText()}
          </>
        )}
      </div>
    </div>
  );
}

const TvDisplay = memo(TvDisplayComponent);
export default TvDisplay;