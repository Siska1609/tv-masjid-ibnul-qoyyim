import { useEffect, useMemo, useRef, useState } from 'react';
import { MapPin, Wallet, Clock, Volume2, VolumeX, QrCode, Mic, Quote } from 'lucide-react';
import { calculateBalances, formatRupiah } from '../../lib/storage';
import { calculatePrayerTimes } from '../../lib/prayerTimes';
import InfoSlides from './InfoSlides';

const THEMES = {
  midnight_sapphire: {
    overlay: 'linear-gradient(180deg, rgba(10,18,36,0.82) 0%, rgba(15,26,48,0.92) 100%)',
    accent: '#F5B82E',
    card: 'rgba(15, 26, 48, 0.88)',
    border: 'rgba(245, 184, 46, 0.45)',
    prayers: {
      imsak: { bg: 'rgba(30, 41, 59, 0.90)', border: '#94A3B8', accent: '#CBD5E1' },
      subuh: { bg: 'rgba(30, 58, 138, 0.92)', border: '#60A5FA', accent: '#BFDBFE' },
      syuruq: { bg: 'rgba(51, 65, 85, 0.90)', border: '#CBD5E1', accent: '#E2E8F0' },
      dzuhur: { bg: 'rgba(15, 118, 110, 0.92)', border: '#2DD4BF', accent: '#99F6E4' },
      ashar: { bg: 'rgba(180, 83, 9, 0.92)', border: '#FBBF24', accent: '#FDE68A' },
      maghrib: { bg: 'rgba(194, 65, 12, 0.92)', border: '#FB923C', accent: '#FED7AA' },
      isya: { bg: 'rgba(76, 29, 149, 0.92)', border: '#A78BFA', accent: '#DDD6FE' },
    },
  },
  emerald_gold: {
    overlay: 'linear-gradient(180deg, rgba(6,44,34,0.82) 0%, rgba(11,77,58,0.92) 100%)',
    accent: '#F3CF7A',
    card: 'rgba(11, 77, 58, 0.88)',
    border: 'rgba(243, 207, 122, 0.45)',
    prayers: {
      imsak: { bg: 'rgba(6, 78, 59, 0.85)', border: '#6EE7B7', accent: '#D1FAE5' },
      subuh: { bg: 'rgba(6, 78, 59, 0.93)', border: '#34D399', accent: '#A7F3D0' },
      syuruq: { bg: 'rgba(15, 118, 110, 0.85)', border: '#5EEAD4', accent: '#CCFBF1' },
      dzuhur: { bg: 'rgba(13, 148, 136, 0.92)', border: '#5EEAD4', accent: '#CCFBF1' },
      ashar: { bg: 'rgba(161, 98, 7, 0.92)', border: '#FACC15', accent: '#FEF08A' },
      maghrib: { bg: 'rgba(154, 52, 18, 0.92)', border: '#FDBA74', accent: '#FFEDD5' },
      isya: { bg: 'rgba(17, 94, 89, 0.93)', border: '#F3CF7A', accent: '#FDE68A' },
    },
  },
  classic_ivory: {
    overlay: 'linear-gradient(180deg, rgba(38,34,27,0.82) 0%, rgba(58,52,42,0.92) 100%)',
    accent: '#FDE68A',
    card: 'rgba(58, 52, 42, 0.89)',
    border: 'rgba(253, 230, 138, 0.45)',
    prayers: {
      imsak: { bg: 'rgba(68, 64, 60, 0.86)', border: '#A8A29E', accent: '#E7E5E4' },
      subuh: { bg: 'rgba(68, 64, 60, 0.93)', border: '#D6D3D1', accent: '#F5F5F4' },
      syuruq: { bg: 'rgba(87, 83, 78, 0.86)', border: '#D6D3D1', accent: '#F5F5F4' },
      dzuhur: { bg: 'rgba(120, 113, 108, 0.92)', border: '#E7E5E4', accent: '#FAFAF9' },
      ashar: { bg: 'rgba(146, 64, 14, 0.92)', border: '#FCD34D', accent: '#FEF3C7' },
      maghrib: { bg: 'rgba(154, 52, 18, 0.92)', border: '#FDBA74', accent: '#FFEDD5' },
      isya: { bg: 'rgba(41, 37, 36, 0.94)', border: '#FDE68A', accent: '#FEF9C3' },
    },
  },
  warm_sand: {
    overlay: 'linear-gradient(180deg, rgba(46,28,16,0.82) 0%, rgba(74,45,26,0.92) 100%)',
    accent: '#FDBA74',
    card: 'rgba(74, 45, 26, 0.89)',
    border: 'rgba(253, 186, 116, 0.45)',
    prayers: {
      imsak: { bg: 'rgba(67, 20, 7, 0.86)', border: '#FDBA74', accent: '#FFEDD5' },
      subuh: { bg: 'rgba(124, 45, 18, 0.92)', border: '#FDBA74', accent: '#FFEDD5' },
      syuruq: { bg: 'rgba(120, 53, 15, 0.86)', border: '#FCD34D', accent: '#FEF3C7' },
      dzuhur: { bg: 'rgba(180, 83, 9, 0.92)', border: '#FCD34D', accent: '#FEF3C7' },
      ashar: { bg: 'rgba(161, 98, 7, 0.92)', border: '#FDE047', accent: '#FEF9C3' },
      maghrib: { bg: 'rgba(194, 65, 12, 0.93)', border: '#FB923C', accent: '#FED7AA' },
      isya: { bg: 'rgba(67, 20, 7, 0.94)', border: '#FDBA74', accent: '#FFEDD5' },
    },
  },
  minimalist_dark: {
    overlay: 'linear-gradient(180deg, rgba(12,12,14,0.88) 0%, rgba(24,24,27,0.95) 100%)',
    accent: '#34D399',
    card: 'rgba(24, 24, 27, 0.92)',
    border: 'rgba(52, 211, 153, 0.45)',
    prayers: {
      imsak: { bg: 'rgba(24, 24, 27, 0.90)', border: '#64748B', accent: '#94A3B8' },
      subuh: { bg: 'rgba(24, 24, 27, 0.95)', border: '#38BDF8', accent: '#BAE6FD' },
      syuruq: { bg: 'rgba(24, 24, 27, 0.90)', border: '#94A3B8', accent: '#CBD5E1' },
      dzuhur: { bg: 'rgba(24, 24, 27, 0.95)', border: '#34D399', accent: '#A7F3D0' },
      ashar: { bg: 'rgba(24, 24, 27, 0.95)', border: '#FBBF24', accent: '#FDE68A' },
      maghrib: { bg: 'rgba(24, 24, 27, 0.95)', border: '#FB7185', accent: '#FECDD3' },
      isya: { bg: 'rgba(24, 24, 27, 0.95)', border: '#A78BFA', accent: '#DDD6FE' },
    },
  },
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

function getHijriDateString(date, offsetDays = 0) {
  try {
    const adjusted = new Date(date.getTime() + Number(offsetDays || 0) * 86400000);
    const formatted = new Intl.DateTimeFormat('id-ID-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(adjusted);
    return formatted.includes('H') ? formatted : `${formatted} H`;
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

export default function TvDisplay({ data, showControls = true }) {
  const settings = data?.settings || {};
  const transactions = data?.transactions || [];
  const theme = THEMES[settings.active_theme] || THEMES.midnight_sapphire;
  const isRamadhanMode = Boolean(settings.ramadhan_mode);

  const [scale, setScale] = useState(1);
  const [timeOffsetMs, setTimeOffsetMs] = useState(0);
  const [forceKhutbahPreview, setForceKhutbahPreview] = useState(false);
  const [forceShalatPreview, setForceShalatPreview] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [quoteIndex, setQuoteIndex] = useState(0);
  const audioCtxRef = useRef(null);
  const lastBeepRef = useRef('');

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
    setNow(new Date(Date.now() + timeOffsetMs));
    const t = setInterval(() => setNow(new Date(Date.now() + timeOffsetMs)), 1000);
    return () => clearInterval(t);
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

  const todayJumatInfo = useMemo(() => {
    const todayIso = now.toISOString().slice(0, 10);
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
  }, [now, settings.jumat_schedule, settings.jumat_khatib, settings.jumat_imam, settings.jumat_muadzin]);

  const dateKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;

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
  const isFriday = now.getDay() === 5;

  const simulateAdzan = () => {
    setForceKhutbahPreview(false);
    setForceShalatPreview(false);
    const dzuhur = obligatoryPrayers.find((p) => p.id === 'dzuhur') || obligatoryPrayers[1];
    const target = new Date();
    target.setHours(dzuhur.hours, dzuhur.minutes, 0, 0);
    setTimeOffsetMs(target.getTime() - 10000 - Date.now());
  };

  const simulateIqomah = () => {
    setForceKhutbahPreview(false);
    setForceShalatPreview(false);
    const dzuhur = obligatoryPrayers.find((p) => p.id === 'dzuhur') || obligatoryPrayers[1];
    const iqomahMap = { ...DEFAULT_IQOMAH, ...(settings.iqomah_minutes || {}) };
    const adzanTime = new Date();
    adzanTime.setHours(dzuhur.hours, dzuhur.minutes, 0, 0);
    const adzanEnd = new Date(adzanTime.getTime() + adzanMinutes * 60000);
    const iqomahEnd = new Date(adzanEnd.getTime() + (Number(iqomahMap.dzuhur) || 10) * 60000);
    setTimeOffsetMs(iqomahEnd.getTime() - 10000 - Date.now());
  };

  const prayerStatus = useMemo(() => {
    if (forceKhutbahPreview) {
      return {
        mode: 'khutbah',
        id: 'dzuhur',
        label: "Jum'at",
        diffSec: khutbahMinutes * 60,
        countdown: `${String(khutbahMinutes).padStart(2, '0')}:00`,
      };
    }

    if (forceShalatPreview) {
      const shalatMin = Number(settings.shalat_minutes?.dzuhur) || DEFAULT_SHALAT_MINUTES.dzuhur;
      return {
        mode: 'shalat',
        id: 'dzuhur',
        label: isFriday ? "Jum'at" : 'Dzuhur',
        diffSec: shalatMin * 60,
        countdown: `${String(shalatMin).padStart(2, '0')}:00`,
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
        const mins = String(Math.floor(diffSec / 60)).padStart(2, '0');
        const secs = String(diffSec % 60).padStart(2, '0');
        return {
          mode: 'adzan',
          id: p.id,
          label: isFriday && p.id === 'dzuhur' ? "Jum'at" : p.label,
          diffSec,
          countdown: `${mins}:${secs}`,
        };
      }

      if (isFriday && p.id === 'dzuhur') {
        const khutbahEnd = new Date(adzanEnd.getTime() + khutbahMinutes * 60000);
        if (now >= adzanEnd && now < khutbahEnd) {
          const diffSec = Math.max(0, Math.floor((khutbahEnd - now) / 1000));
          const mins = String(Math.floor(diffSec / 60)).padStart(2, '0');
          const secs = String(diffSec % 60).padStart(2, '0');
          return {
            mode: 'khutbah',
            id: p.id,
            label: "Jum'at",
            diffSec,
            countdown: `${mins}:${secs}`,
          };
        }

        const shalatEnd = new Date(khutbahEnd.getTime() + (Number(shalatMap.dzuhur) || 12) * 60000);
        if (now >= khutbahEnd && now < shalatEnd) {
          const diffSec = Math.max(0, Math.floor((shalatEnd - now) / 1000));
          const mins = String(Math.floor(diffSec / 60)).padStart(2, '0');
          const secs = String(diffSec % 60).padStart(2, '0');
          return {
            mode: 'shalat',
            id: p.id,
            label: "Jum'at",
            diffSec,
            countdown: `${mins}:${secs}`,
          };
        }
        continue;
      }

      const iqomahEnd = new Date(adzanEnd.getTime() + (Number(iqomahMap[p.id]) || 10) * 60000);
      if (now >= adzanEnd && now < iqomahEnd) {
        const diffSec = Math.max(0, Math.floor((iqomahEnd - now) / 1000));
        const mins = String(Math.floor(diffSec / 60)).padStart(2, '0');
        const secs = String(diffSec % 60).padStart(2, '0');
        return {
          mode: 'iqomah',
          id: p.id,
          label: p.label,
          diffSec,
          countdown: `${mins}:${secs}`,
        };
      }

      const shalatEnd = new Date(iqomahEnd.getTime() + (Number(shalatMap[p.id]) || 12) * 60000);
      if (now >= iqomahEnd && now < shalatEnd) {
        const diffSec = Math.max(0, Math.floor((shalatEnd - now) / 1000));
        const mins = String(Math.floor(diffSec / 60)).padStart(2, '0');
        const secs = String(diffSec % 60).padStart(2, '0');
        return {
          mode: 'shalat',
          id: p.id,
          label: p.label,
          diffSec,
          countdown: `${mins}:${secs}`,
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
    if (!target) {
      const subuh = obligatoryPrayers[0];
      const dt = new Date(now);
      dt.setDate(dt.getDate() + 1);
      dt.setHours(subuh.hours, subuh.minutes, 0, 0);
      target = { ...subuh, targetDate: dt };
    }

    const diffSec = Math.max(0, Math.floor((target.targetDate - now) / 1000));
    const hrs = String(Math.floor(diffSec / 3600)).padStart(2, '0');
    const mins = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
    const secs = String(diffSec % 60).padStart(2, '0');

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

    if (mode !== 'adzan' && mode !== 'khutbah' && mode !== 'shalat' && diffSec <= 10 && diffSec >= 0) {
      const key = `${mode}-${id}-${diffSec}`;
      if (lastBeepRef.current !== key) {
        lastBeepRef.current = key;

        if (!audioCtxRef.current) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (AudioCtx) audioCtxRef.current = new AudioCtx();
        }

        if (audioCtxRef.current) {
          if (diffSec === 0) {
            playTone(audioCtxRef.current, mode === 'iqomah' ? 1046 : 880, 0.7, 0.35);
          } else {
            playTone(audioCtxRef.current, mode === 'iqomah' ? 987 : 784, 0.14, 0.25);
          }
        }
      }
    }
  }, [audioEnabled, prayerStatus]);

  const timeString = now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const dateString = now
    .toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
    .replace(/^Minggu\b/i, 'Ahad');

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

  const overlayBg = isUrgent
    ? 'radial-gradient(circle at center, rgba(153, 27, 27, 0.98) 0%, rgba(15, 23, 42, 0.99) 100%)'
    : isAdzanMode
    ? 'radial-gradient(circle at center, rgba(146, 64, 14, 0.98) 0%, rgba(15, 23, 42, 0.99) 100%)'
    : 'radial-gradient(circle at center, rgba(6, 78, 59, 0.98) 0%, rgba(10, 18, 36, 0.99) 100%)';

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

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: '#000000',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
      }}
    >
      <style>{`
        @keyframes tvMarquee {
          0% {
            transform: translate3d(100%, 0, 0);
          }
          100% {
            transform: translate3d(-100%, 0, 0);
          }
        }
        .tv-marquee-track {
          display: inline-block;
          white-space: nowrap;
          padding-left: 100%;
          animation: tvMarquee 45s linear infinite;
          will-change: transform;
        }
      `}</style>

      {/* LAYAR KHUSUS MODE SHALAT */}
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
              color: theme.accent,
              opacity: 0.85,
            }}
          >
            Shalat {prayerStatus.label} Sedang Berlangsung
          </p>
          <h2 style={{ margin: '18px 0 10px', fontSize: 'clamp(34px, 5vw, 56px)', fontWeight: '800', color: '#F8FAFC' }}>
            Mohon Tenang &amp; Luruskan Shaf
          </h2>
          <p style={{ margin: '0 0 14px', fontSize: '22px', opacity: 0.72, fontFamily: '"JetBrains Mono", monospace' }}>
            {timeString} • Sisa estimasi {prayerStatus.countdown}
          </p>
          <p style={{ margin: 0, fontSize: '19px', opacity: 0.6 }}>
            {settings.name || 'Masjid Ibnul Qoyyim'}
          </p>
        </div>
      )}

      {/* LAYAR KHUSUS KHUTBAH JUM'AT */}
      {!isShalatMode && isKhutbahMode && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 5000,
            background: 'radial-gradient(circle at center, rgba(6, 78, 59, 0.98) 0%, rgba(10, 18, 36, 0.99) 100%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: '40px',
            color: '#FFFFFF',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              backgroundColor: 'rgba(255,255,255,0.12)',
              border: `1.5px solid ${theme.accent}`,
              borderRadius: '999px',
              padding: '10px 24px',
              fontSize: '20px',
              fontWeight: '800',
              letterSpacing: '2px',
              textTransform: 'uppercase',
              color: theme.accent,
              marginBottom: '20px',
            }}
          >
            <Mic size={22} /> Khutbah Jum&apos;at Sedang Berlangsung
          </div>

          <h2 style={{ margin: 0, fontSize: 'clamp(34px, 5vw, 60px)', fontWeight: '800', color: '#FFFFFF', lineHeight: 1.2 }}>
            Mohon Diam &amp; Dengarkan Khutbah
          </h2>

          <p style={{ margin: '16px 0 36px', fontSize: '22px', color: '#E2E8F0', maxWidth: '780px', lineHeight: 1.5 }}>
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
                  backgroundColor: 'rgba(255,255,255,0.08)',
                  border: `1.5px solid ${theme.border}`,
                  borderRadius: '18px',
                  padding: '20px 18px',
                }}
              >
                <p style={{ margin: 0, fontSize: '14px', fontWeight: '800', color: theme.accent, textTransform: 'uppercase', letterSpacing: '1px' }}>
                  {item.label}
                </p>
                <p style={{ margin: '8px 0 0', fontSize: '24px', fontWeight: '800', color: '#FFFFFF' }}>
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '20px', color: '#CBD5E1', fontWeight: '700' }}>
            <span style={{ fontFamily: '"JetBrains Mono", monospace', color: theme.accent, fontSize: '28px' }}>
              {timeString}
            </span>
            <span>•</span>
            <span>{settings.name || 'Masjid Ibnul Qoyyim'}</span>
          </div>
        </div>
      )}

      {/* OVERLAY FULL LAYAR (ADZAN / IQOMAH / URGENT) */}
      {showFullscreenOverlay && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 5000,
            background: overlayBg,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: '40px',
            color: '#FFFFFF',
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: '28px',
              fontWeight: '800',
              letterSpacing: '4px',
              textTransform: 'uppercase',
              color: isUrgent ? '#FCA5A5' : isAdzanMode ? '#FDE68A' : '#6EE7B7',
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
              color: isUrgent ? '#FFFFFF' : theme.accent,
              textShadow: '0 8px 28px rgba(0,0,0,0.45)',
            }}
          >
            {prayerStatus.mode === 'countdown'
              ? String(prayerStatus.diffSec).padStart(2, '0')
              : prayerStatus.countdown}
          </div>

          <h2 style={{ margin: 0, fontSize: 'clamp(28px, 4vw, 48px)', fontWeight: '800', color: '#FFFFFF' }}>
            {isAdzanMode
              ? 'Dengarkan & Jawablah Seruan Adzan'
              : prayerStatus.mode === 'iqomah'
              ? 'Luruskan & Rapatkan Shaf'
              : `Waktu Sholat ${prayerStatus.label} Segera Tiba`}
          </h2>

          <p style={{ margin: '16px 0 0', fontSize: '22px', opacity: 0.88, maxWidth: '720px' }}>
            {settings.name || 'Masjid Ibnul Qoyyim'} • Mohon heningkan atau nonaktifkan ponsel Anda
          </p>
        </div>
      )}

      {/* TOMBOL AKTIFKAN AUDIO & SIMULASI */}
      {showControls && (
        <div
          style={{
            position: 'fixed',
            top: '16px',
            left: '16px',
            zIndex: 9999,
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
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

          <button
            type="button"
            onClick={simulateAdzan}
            style={{
              backgroundColor: 'rgba(180, 83, 9, 0.92)',
              color: '#FFFFFF',
              border: '1px solid #FBBF24',
              borderRadius: '10px',
              padding: '8px 12px',
              fontSize: '12px',
              fontWeight: '700',
              cursor: 'pointer',
            }}
          >
            Tes Adzan (10d)
          </button>

          <button
            type="button"
            onClick={simulateIqomah}
            style={{
              backgroundColor: 'rgba(15, 118, 110, 0.92)',
              color: '#FFFFFF',
              border: '1px solid #34D399',
              borderRadius: '10px',
              padding: '8px 12px',
              fontSize: '12px',
              fontWeight: '700',
              cursor: 'pointer',
            }}
          >
            Tes Iqomah (10d)
          </button>

          <button
            type="button"
            onClick={() => {
              setForceKhutbahPreview(false);
              setForceShalatPreview((prev) => !prev);
            }}
            style={{
              backgroundColor: forceShalatPreview ? '#DC2626' : 'rgba(30, 41, 59, 0.94)',
              color: '#FFFFFF',
              border: `1px solid ${forceShalatPreview ? '#FCA5A5' : '#94A3B8'}`,
              borderRadius: '10px',
              padding: '8px 12px',
              fontSize: '12px',
              fontWeight: '700',
              cursor: 'pointer',
            }}
          >
            {forceShalatPreview ? 'Tutup Tes Shalat' : 'Tes Shalat'}
          </button>

          <button
            type="button"
            onClick={() => {
              setForceShalatPreview(false);
              setForceKhutbahPreview((prev) => !prev);
            }}
            style={{
              backgroundColor: forceKhutbahPreview ? '#DC2626' : 'rgba(6, 78, 59, 0.94)',
              color: '#FFFFFF',
              border: `1px solid ${forceKhutbahPreview ? '#FCA5A5' : theme.accent}`,
              borderRadius: '10px',
              padding: '8px 12px',
              fontSize: '12px',
              fontWeight: '700',
              cursor: 'pointer',
            }}
          >
            {forceKhutbahPreview ? 'Tutup Tes Khutbah' : "Tes Khutbah Jum'at"}
          </button>

          {(timeOffsetMs !== 0 || forceShalatPreview || forceKhutbahPreview) && (
            <button
              type="button"
              onClick={() => {
                setTimeOffsetMs(0);
                setForceShalatPreview(false);
                setForceKhutbahPreview(false);
              }}
              style={{
                backgroundColor: 'rgba(220, 38, 38, 0.92)',
                color: '#FFFFFF',
                border: '1px solid #FCA5A5',
                borderRadius: '10px',
                padding: '8px 12px',
                fontSize: '12px',
                fontWeight: '700',
                cursor: 'pointer',
              }}
            >
              Reset Jam
            </button>
          )}
        </div>
      )}

      {/* KANVAS TV DISPLAY 1920x1080 AUTO-SCALE (GPU OPTIMIZED) */}
      <div
        style={{
          position: 'relative',
          width: '1920px',
          height: '1080px',
          transform: `scale(${scale}) translateZ(0)`,
          transformOrigin: 'center center',
          flexShrink: 0,
          backgroundImage: settings.background_video_url ? 'none' : `url(${bgImage})`,
          backgroundColor: '#0A1224',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          color: '#FFFFFF',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          overflow: 'hidden',
        }}
      >
        {settings.background_video_url && (
          <video
            src={settings.background_video_url}
            autoPlay
            loop
            muted
            playsInline
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              zIndex: 0,
            }}
          />
        )}

        {/* OVERLAY STATIS ELEGAN */}
        <div style={{ position: 'absolute', inset: 0, background: theme.overlay, zIndex: 1 }} />

        {/* HEADER */}
        <header
          style={{
            position: 'relative',
            zIndex: 10,
            padding: '32px 52px 8px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '24px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
            {settings.logo_url && (
              <img
                src={settings.logo_url}
                alt="Logo Masjid"
                style={{
                  width: '104px',
                  height: '104px',
                  objectFit: 'contain',
                  borderRadius: '22px',
                  backgroundColor: 'rgba(255,255,255,0.12)',
                  border: `1.5px solid ${theme.border}`,
                  padding: '8px',
                  flexShrink: 0,
                }}
              />
            )}
            <div>
              <h1 style={{ margin: 0, fontSize: '54px', fontWeight: '800', letterSpacing: '-0.5px', color: theme.accent, lineHeight: 1.08 }}>
                {settings.name || 'Masjid Ibnul Qoyyim'}
              </h1>
              <p style={{ margin: '8px 0 0', fontSize: '23px', opacity: 0.92, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <MapPin size={22} color={theme.accent} />
                {settings.address || 'Timika, Papua Tengah'}
              </p>
              {settings.show_finance_on_tv !== false && (
                <div
                  style={{
                    marginTop: '12px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '12px',
                    backgroundColor: theme.card,
                    border: `1.5px solid ${theme.border}`,
                    borderRadius: '999px',
                    padding: '9px 24px',
                    fontSize: '21px',
                    fontWeight: '700',
                  }}
                >
                  <Wallet size={22} color={theme.accent} />
                  <span>Saldo Kas:</span>
                  <span style={{ color: theme.accent, fontFamily: '"JetBrains Mono", monospace' }}>
                    {formatRupiah(balances.total)}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div
              style={{
                fontSize: '94px',
                fontWeight: '800',
                lineHeight: 0.95,
                fontFamily: '"JetBrains Mono", monospace',
                color: '#FFFFFF',
                textShadow: '0 4px 16px rgba(0,0,0,0.45)',
              }}
            >
              {timeString}
            </div>
            <p style={{ margin: '10px 0 0', fontSize: '25px', color: theme.accent, fontWeight: '700' }}>
              {dateString}
            </p>
            {(hijriDateString || isRamadhanMode) && (
              <p style={{ margin: '4px 0 0', fontSize: '20px', color: '#E2E8F0', fontWeight: '600', opacity: 0.94 }}>
                {hijriDateString}
                {isRamadhanMode && (
                  <span style={{ marginLeft: '10px', color: '#6EE7B7', fontWeight: '800' }}>
                    • {ramadhanDay ? `Ramadhan Hari ke-${ramadhanDay}` : 'Mode Ramadhan'}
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
                backgroundColor: isUrgent ? 'rgba(220, 38, 38, 0.94)' : theme.card,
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
                padding: '8px 24px',
                fontSize: '21px',
                fontWeight: '800',
                boxShadow: '0 4px 12px rgba(0,0,0,0.28)',
              }}
            >
              <Clock size={22} color={isUrgent ? '#FFFFFF' : theme.accent} />
              <span>{countdownHeaderLabel}</span>
              <span
                style={{
                  color: isUrgent ? '#FFFFFF' : theme.accent,
                  fontFamily: '"JetBrains Mono", monospace',
                  fontSize: '25px',
                  fontWeight: '800',
                }}
              >
                -{prayerStatus.countdown}
              </span>
            </div>
          </div>
        </header>

        {/* TENGAH: SLIDE INFO + QRIS */}
        <div
          style={{
            position: 'relative',
            zIndex: 10,
            width: '100%',
            padding: '0 52px',
            boxSizing: 'border-box',
            display: 'grid',
            gridTemplateColumns: settings.qris_url ? '1fr 340px' : '1fr',
            gap: '28px',
            alignItems: 'stretch',
            height: '450px',
          }}
        >
          <InfoSlides settings={settings} transactions={transactions} />

          {settings.qris_url && (
            <div
              style={{
                backgroundColor: theme.card,
                border: `2px solid ${theme.border}`,
                borderRadius: '26px',
                padding: '22px',
                height: '450px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                boxShadow: '0 8px 24px rgba(0,0,0,0.28)',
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
                    maxWidth: '265px',
                    maxHeight: '265px',
                    objectFit: 'contain',
                    display: 'block',
                    borderRadius: '8px',
                  }}
                />
              </div>

              <p style={{ margin: '14px 0 0', fontSize: '16px', fontWeight: '700', opacity: 0.92, lineHeight: 1.35 }}>
                Scan dengan m-Banking atau e-Wallet Anda
              </p>
            </div>
          )}
        </div>

        {/* STRIP KHUSUS KUTIPAN HADITS / MUTIARA HIKMAH */}
        {activeQuote && (
          <div style={{ position: 'relative', zIndex: 10, padding: '0 52px' }}>
            <div
              style={{
                backgroundColor: theme.card,
                border: `1.5px solid ${theme.border}`,
                borderRadius: '20px',
                padding: '16px 32px',
                boxShadow: '0 6px 18px rgba(0,0,0,0.25)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                minHeight: '115px',
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  color: '#6EE7B7',
                  backgroundColor: 'rgba(16, 185, 129, 0.16)',
                  border: '1px solid rgba(110, 231, 183, 0.45)',
                  borderRadius: '999px',
                  padding: '4px 14px',
                  fontSize: '13px',
                  fontWeight: '800',
                  textTransform: 'uppercase',
                  letterSpacing: '1.2px',
                  marginBottom: '8px',
                }}
              >
                <Quote size={15} /> Mutiara Hikmah &amp; Hadits
              </div>

              {activeQuote.arabic && (
                <p
                  dir="rtl"
                  style={{
                    margin: '0 0 6px',
                    fontSize: '26px',
                    lineHeight: 1.45,
                    fontFamily: '"Amiri", serif',
                    color: theme.accent,
                  }}
                >
                  {activeQuote.arabic}
                </p>
              )}

              <p
                style={{
                  margin: 0,
                  fontSize: '19px',
                  fontWeight: '600',
                  lineHeight: 1.35,
                  color: '#FFFFFF',
                }}
              >
                &ldquo;{activeQuote.translation}&rdquo;
                {activeQuoteNarrator && (
                  <span style={{ marginLeft: '10px', fontSize: '16px', fontWeight: '700', color: theme.accent }}>
                    — {activeQuoteNarrator}
                  </span>
                )}
              </p>
            </div>
          </div>
        )}

        {/* BAWAH: 7 KOTAK JADWAL */}
        <footer style={{ position: 'relative', zIndex: 10 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              gap: '14px',
              padding: '0 52px 20px',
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
              const isOptional = !isRamadhanHighlight && (p.id === 'imsak' || p.id === 'syuruq');

              return (
                <div
                  key={p.id}
                  style={{
                    backgroundColor: pTheme.bg,
                    border: isNext
                      ? `3.5px solid ${theme.accent}`
                      : isRamadhanHighlight
                      ? '2.5px solid #6EE7B7'
                      : `2px solid ${pTheme.border}`,
                    borderRadius: '20px',
                    padding: '20px 10px',
                    textAlign: 'center',
                    opacity: isOptional ? 0.94 : 1,
                    boxShadow: isNext
                      ? `0 0 22px rgba(245, 184, 46, 0.45), 0 6px 16px rgba(0,0,0,0.32)`
                      : isRamadhanHighlight
                      ? '0 0 18px rgba(110, 231, 183, 0.28), 0 6px 16px rgba(0,0,0,0.28)'
                      : '0 6px 16px rgba(0,0,0,0.24)',
                    transform: isNext ? 'translateY(-8px)' : 'none',
                  }}
                >
                  <p
                    style={{
                      margin: 0,
                      fontSize: '18px',
                      fontWeight: '800',
                      color: isNext ? theme.accent : isRamadhanHighlight ? '#6EE7B7' : pTheme.accent,
                      textTransform: 'uppercase',
                      letterSpacing: '1.2px',
                    }}
                  >
                    {isFriday && p.id === 'dzuhur' ? "Jum'at" : p.label} {isNext ? '•' : ''}
                  </p>
                  <p
                    style={{
                      margin: '6px 0 0',
                      fontSize: '42px',
                      fontWeight: '800',
                      fontFamily: '"JetBrains Mono", monospace',
                      color: '#FFFFFF',
                    }}
                  >
                    {p.formatted}
                  </p>
                </div>
              );
            })}
          </div>

          {/* RUNNING TEXT (CSS GPU TRANSFORM - SUPER MULUS) */}
          <div
            style={{
              backgroundColor: theme.accent,
              color: '#0F172A',
              padding: '14px 0',
              overflow: 'hidden',
              whiteSpace: 'nowrap',
              fontWeight: '800',
              fontSize: '23px',
            }}
          >
            <div className="tv-marquee-track">{runningText}</div>
          </div>
        </footer>
      </div>
    </div>
  );
}