import { memo, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Megaphone,
  CalendarDays,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Moon,
} from 'lucide-react';
import { formatRupiah } from '../../lib/storage';
import TawunSlideBlock from './TawunSlideBlock';

const THEME_ACCENTS = {
  midnight_sapphire: {
    isLight: false,
    accent: '#F5B82E',
    accentText: '#0F172A',
    border: 'rgba(245, 184, 46, 0.35)',
    text: '#F8FAFC',
    mutedText: '#E2E8F0',
    surface: 'rgba(15, 26, 48, 0.42)',
    chipBg: 'rgba(255, 255, 255, 0.14)',
    tickerBg: 'rgba(0, 0, 0, 0.35)',
    inColor: '#6EE7B7',
    outColor: '#FDA4AF',
    dotInactive: 'rgba(255, 255, 255, 0.35)',
  },
  emerald_gold: {
    isLight: false,
    accent: '#F3CF7A',
    accentText: '#0F172A',
    border: 'rgba(243, 207, 122, 0.35)',
    text: '#F8FAFC',
    mutedText: '#E2E8F0',
    surface: 'rgba(11, 77, 58, 0.42)',
    chipBg: 'rgba(255, 255, 255, 0.14)',
    tickerBg: 'rgba(0, 0, 0, 0.32)',
    inColor: '#6EE7B7',
    outColor: '#FDA4AF',
    dotInactive: 'rgba(255, 255, 255, 0.35)',
  },
  classic_ivory: {
    isLight: false,
    accent: '#FDE68A',
    accentText: '#1C1917',
    border: 'rgba(253, 230, 138, 0.35)',
    text: '#FFFBEB',
    mutedText: '#F5F5F4',
    surface: 'rgba(58, 52, 42, 0.44)',
    chipBg: 'rgba(255, 255, 255, 0.14)',
    tickerBg: 'rgba(0, 0, 0, 0.32)',
    inColor: '#6EE7B7',
    outColor: '#FDA4AF',
    dotInactive: 'rgba(255, 255, 255, 0.35)',
  },
  warm_sand: {
    isLight: false,
    accent: '#FDBA74',
    accentText: '#431407',
    border: 'rgba(253, 186, 116, 0.35)',
    text: '#FFF7ED',
    mutedText: '#FFEDD5',
    surface: 'rgba(74, 45, 26, 0.44)',
    chipBg: 'rgba(255, 255, 255, 0.14)',
    tickerBg: 'rgba(0, 0, 0, 0.32)',
    inColor: '#6EE7B7',
    outColor: '#FDA4AF',
    dotInactive: 'rgba(255, 255, 255, 0.35)',
  },
  minimalist_dark: {
    isLight: false,
    accent: '#34D399',
    accentText: '#09090B',
    border: 'rgba(52, 211, 153, 0.35)',
    text: '#F4F4F5',
    mutedText: '#D4D4D8',
    surface: 'rgba(24, 24, 27, 0.48)',
    chipBg: 'rgba(255, 255, 255, 0.12)',
    tickerBg: 'rgba(0, 0, 0, 0.4)',
    inColor: '#6EE7B7',
    outColor: '#FDA4AF',
    dotInactive: 'rgba(255, 255, 255, 0.35)',
  },
  // === 3 TEMA CERAH ===
  bright_sky: {
    isLight: true,
    accent: '#0284C7',
    accentText: '#FFFFFF',
    border: 'rgba(2, 132, 199, 0.28)',
    text: '#0F172A',
    mutedText: '#334155',
    surface: 'rgba(255, 255, 255, 0.78)',
    chipBg: 'rgba(255, 255, 255, 0.85)',
    tickerBg: 'rgba(255, 255, 255, 0.82)',
    inColor: '#047857',
    outColor: '#BE123C',
    dotInactive: 'rgba(15, 23, 42, 0.25)',
  },
  bright_emerald: {
    isLight: true,
    accent: '#047857',
    accentText: '#FFFFFF',
    border: 'rgba(4, 120, 87, 0.28)',
    text: '#064E3B',
    mutedText: '#1E293B',
    surface: 'rgba(255, 255, 255, 0.80)',
    chipBg: 'rgba(255, 255, 255, 0.88)',
    tickerBg: 'rgba(255, 255, 255, 0.84)',
    inColor: '#047857',
    outColor: '#BE123C',
    dotInactive: 'rgba(6, 78, 59, 0.25)',
  },
  bright_ivory: {
    isLight: true,
    accent: '#B45309',
    accentText: '#FFFFFF',
    border: 'rgba(180, 83, 9, 0.28)',
    text: '#451A03',
    mutedText: '#57534E',
    surface: 'rgba(255, 255, 255, 0.80)',
    chipBg: 'rgba(255, 255, 255, 0.88)',
    tickerBg: 'rgba(255, 255, 255, 0.84)',
    inColor: '#047857',
    outColor: '#BE123C',
    dotInactive: 'rgba(69, 26, 3, 0.25)',
  },
};

function formatIndoDate(isoDate) {
  if (!isoDate) return '';
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d
    .toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
    .replace(/^Minggu\b/i, 'Ahad');
}

function formatShortDate(rawDate) {
  if (!rawDate) return '-';
  const d = new Date(rawDate);
  if (Number.isNaN(d.getTime())) return String(rawDate);
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
  });
}

function InfoSlidesComponent({ settings = {}, transactions = [] }) {
  const theme = THEME_ACCENTS[settings.active_theme] || THEME_ACCENTS.midnight_sapphire;
  const intervalMs = Math.max(4, Number(settings.slide_interval_seconds) || 8) * 1000;
  const textShadow = theme.isLight ? 'none' : '0 2px 8px rgba(0, 0, 0, 0.45)';
  const isVerticalFinance = settings.active_layout === 'clean_slide_left';

  const financeSummary = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const monthLabel = now.toLocaleDateString('id-ID', {
      month: 'long',
      year: 'numeric',
    });

    const periodRange = `1 - ${new Date(currentYear, currentMonth + 1, 0).getDate()} ${monthLabel}`;

    let monthIn = 0;
    let monthOut = 0;
    let allIn = 0;
    let allOut = 0;
    const monthTransactions = [];

    const sorted = [...transactions].sort((a, b) => {
      const da = new Date(b.date || b.created_at || 0).getTime();
      const db = new Date(a.date || a.created_at || 0).getTime();
      return da - db;
    });

    sorted.forEach((tx) => {
      const val = Number(tx.amount) || 0;
      if (tx.type === 'in') allIn += val;
      else if (tx.type === 'out') allOut += val;

      const rawDate = tx.date || tx.created_at;
      if (rawDate) {
        const d = new Date(rawDate);
        if (!Number.isNaN(d.getTime()) && d.getMonth() === currentMonth && d.getFullYear() === currentYear) {
          if (tx.type === 'in') monthIn += val;
          else if (tx.type === 'out') monthOut += val;
          monthTransactions.push(tx);
        }
      }
    });

    return {
      monthLabel,
      periodRange,
      totalIn: monthIn,
      totalOut: monthOut,
      balance: allIn - allOut,
      monthTransactions,
    };
  }, [transactions]);

  const tickerText = useMemo(() => {
    if (!financeSummary.monthTransactions.length) return '';
    return financeSummary.monthTransactions
      .map((tx) => {
        const isIn = tx.type === 'in';
        const desc = tx.description || tx.title || tx.note || tx.category || '-';
        const dateText = formatShortDate(tx.date || tx.created_at);
        return `${isIn ? 'MASUK' : 'KELUAR'} ${dateText}: ${desc} (${formatRupiah(tx.amount)})`;
      })
      .join(' • ');
  }, [financeSummary.monthTransactions]);

  const tickerDurationSec = useMemo(() => {
    const estimated = Math.round(tickerText.length * 0.32);
    return Math.min(240, Math.max(45, estimated));
  }, [tickerText]);

  const slides = useMemo(() => {
    const list = [];

    if (settings.show_finance_on_tv !== false) {
      list.push({ type: 'finance', ...financeSummary });
    }

    // Slide Ta'wun (terpisah dari kas masjid, hanya kampanye aktif)
    if (Array.isArray(settings.tawun_campaigns)) {
      settings.tawun_campaigns
        .filter((c) => c && c.active !== false && c.title)
        .forEach((campaign) => {
          list.push({ type: 'tawun', campaign });
        });
    }

    if (Array.isArray(settings.kajian_schedule) && settings.kajian_schedule.length > 0) {
      const withPoster = settings.kajian_schedule.filter((item) => item.poster_url);
      const withoutPoster = settings.kajian_schedule.filter((item) => !item.poster_url);

      withPoster.forEach((item) => {
        list.push({ type: 'kajian_poster', item });
      });

      for (let i = 0; i < withoutPoster.length; i += 2) {
        list.push({
          type: 'kajian',
          items: withoutPoster.slice(i, i + 2),
        });
      }
    }

    if (Array.isArray(settings.ramadhan_schedule) && settings.ramadhan_schedule.length > 0) {
      for (let i = 0; i < settings.ramadhan_schedule.length; i += 2) {
        list.push({
          type: 'ramadhan',
          items: settings.ramadhan_schedule.slice(i, i + 2),
        });
      }
    }

    if (Array.isArray(settings.announcements) && settings.announcements.length > 0) {
      settings.announcements.forEach((an) => list.push({ type: 'announcement', item: an }));
    }

    const todayIso = new Date().toISOString().slice(0, 10);
    const upcomingJumat = Array.isArray(settings.jumat_schedule)
      ? [...settings.jumat_schedule]
          .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
          .find((j) => (j.date || '') >= todayIso && (j.khatib || j.imam || j.muadzin))
      : null;

    if (upcomingJumat) {
      list.push({
        type: 'jumat',
        date: upcomingJumat.date,
        khatib: upcomingJumat.khatib || '-',
        imam: upcomingJumat.imam || '-',
        muadzin: upcomingJumat.muadzin || '-',
      });
    } else if (settings.jumat_khatib || settings.jumat_imam || settings.jumat_muadzin) {
      list.push({
        type: 'jumat',
        date: '',
        khatib: settings.jumat_khatib || '-',
        imam: settings.jumat_imam || '-',
        muadzin: settings.jumat_muadzin || '-',
      });
    }

    return list;
  }, [settings, financeSummary]);

  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (activeIndex >= slides.length) setActiveIndex(0);
  }, [slides.length, activeIndex]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const currentSlide = slides[activeIndex % slides.length];
    const financeMs = Math.max(5, Number(settings.finance_slide_seconds) || 20) * 1000;
    const duration = currentSlide?.type === 'finance' ? financeMs : intervalMs;

    const timer = setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, duration);

    return () => clearTimeout(timer);
  }, [slides, activeIndex, intervalMs, settings.finance_slide_seconds]);

  if (slides.length === 0) return null;

  const safeIndex = activeIndex % slides.length;
  const current = slides[safeIndex];

  return (
    <div
      style={{
        backgroundColor: 'transparent',
        border: 'none',
        boxShadow: 'none',
        borderRadius: '0px',
        padding: '12px 16px',
        color: theme.text,
        textShadow,
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        height: '100%',
        width: '100%',
        maxWidth: '100%',
        flex: 1,
        minHeight: 0,
        minWidth: 0,
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        overflow: 'hidden',
      }}
    >
      <style>{`
        @keyframes slideTxTicker {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        .slide-tx-ticker {
          display: inline-flex;
          white-space: nowrap;
          will-change: transform;
          animation-name: slideTxTicker;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
      `}</style>

      {/* AREA KONTEN SLIDE */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          minWidth: 0,
          width: '100%',
          maxWidth: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        {/* SLIDE LAPORAN KAS BULANAN */}
        {current.type === 'finance' && (
          <div style={{ width: '100%', maxWidth: '100%', minWidth: 0, overflow: 'hidden' }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                marginBottom: isVerticalFinance ? '22px' : '18px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  color: theme.accent,
                  fontSize: isVerticalFinance ? '24px' : '20px',
                  fontWeight: '800',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                }}
              >
                <Wallet size={isVerticalFinance ? 28 : 24} /> Laporan Kas Masjid • {current.monthLabel}
              </div>
              <span
                style={{
                  backgroundColor: theme.chipBg,
                  border: `1px solid ${theme.border}`,
                  borderRadius: '999px',
                  padding: '6px 18px',
                  fontSize: isVerticalFinance ? '16px' : '15px',
                  fontWeight: '700',
                  color: theme.text,
                  textShadow: 'none',
                }}
              >
                Periode: {current.periodRange}
              </span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: isVerticalFinance ? '1fr' : 'repeat(3, minmax(0, 1fr))',
                gap: isVerticalFinance ? '18px' : '16px',
                width: '100%',
                boxSizing: 'border-box',
              }}
            >
              <div
                style={{
                  backgroundColor: theme.isLight ? 'rgba(236, 253, 245, 0.88)' : 'rgba(16, 185, 129, 0.22)',
                  border: `1px solid ${theme.isLight ? 'rgba(4, 120, 87, 0.28)' : 'rgba(52, 211, 153, 0.35)'}`,
                  borderRadius: '18px',
                  padding: isVerticalFinance ? '24px 32px' : '20px 20px',
                  minWidth: 0,
                  display: isVerticalFinance ? 'flex' : 'block',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backdropFilter: 'blur(6px)',
                }}
              >
                <p
                  style={{
                    margin: 0,
                    fontSize: isVerticalFinance ? '20px' : '14px',
                    fontWeight: '800',
                    color: theme.inColor,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    textShadow: 'none',
                  }}
                >
                  <ArrowDownLeft size={isVerticalFinance ? 26 : 18} style={{ flexShrink: 0 }} />
                  <span>PEMASUKAN ({current.monthLabel.toUpperCase()})</span>
                </p>
                <p
                  style={{
                    margin: isVerticalFinance ? 0 : '10px 0 0',
                    fontSize: isVerticalFinance ? '42px' : 'clamp(20px, 2vw, 28px)',
                    fontWeight: '800',
                    fontFamily: '"JetBrains Mono", monospace',
                    color: theme.text,
                    overflowWrap: 'break-word',
                    textShadow: 'none',
                  }}
                >
                  {formatRupiah(current.totalIn)}
                </p>
              </div>

              <div
                style={{
                  backgroundColor: theme.isLight ? 'rgba(255, 241, 242, 0.88)' : 'rgba(244, 63, 94, 0.22)',
                  border: `1px solid ${theme.isLight ? 'rgba(190, 18, 60, 0.25)' : 'rgba(251, 113, 133, 0.35)'}`,
                  borderRadius: '18px',
                  padding: isVerticalFinance ? '24px 32px' : '20px 20px',
                  minWidth: 0,
                  display: isVerticalFinance ? 'flex' : 'block',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backdropFilter: 'blur(6px)',
                }}
              >
                <p
                  style={{
                    margin: 0,
                    fontSize: isVerticalFinance ? '20px' : '14px',
                    fontWeight: '800',
                    color: theme.outColor,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    textShadow: 'none',
                  }}
                >
                  <ArrowUpRight size={isVerticalFinance ? 26 : 18} style={{ flexShrink: 0 }} />
                  <span>PENGELUARAN ({current.monthLabel.toUpperCase()})</span>
                </p>
                <p
                  style={{
                    margin: isVerticalFinance ? 0 : '10px 0 0',
                    fontSize: isVerticalFinance ? '42px' : 'clamp(20px, 2vw, 28px)',
                    fontWeight: '800',
                    fontFamily: '"JetBrains Mono", monospace',
                    color: theme.text,
                    overflowWrap: 'break-word',
                    textShadow: 'none',
                  }}
                >
                  {formatRupiah(current.totalOut)}
                </p>
              </div>

              <div
                style={{
                  backgroundColor: theme.surface,
                  border: `1.5px solid ${theme.border}`,
                  borderRadius: '18px',
                  padding: isVerticalFinance ? '26px 32px' : '20px 20px',
                  minWidth: 0,
                  display: isVerticalFinance ? 'flex' : 'block',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backdropFilter: 'blur(6px)',
                }}
              >
                <p
                  style={{
                    margin: 0,
                    fontSize: isVerticalFinance ? '22px' : '14px',
                    fontWeight: '800',
                    color: theme.accent,
                    textShadow: 'none',
                  }}
                >
                  TOTAL SALDO AKHIR
                </p>
                <p
                  style={{
                    margin: isVerticalFinance ? 0 : '10px 0 0',
                    fontSize: isVerticalFinance ? '46px' : 'clamp(20px, 2vw, 28px)',
                    fontWeight: '800',
                    fontFamily: '"JetBrains Mono", monospace',
                    color: theme.accent,
                    overflowWrap: 'break-word',
                    textShadow: 'none',
                  }}
                >
                  {formatRupiah(current.balance)}
                </p>
              </div>
            </div>

            <div
              style={{
                marginTop: '20px',
                width: '100%',
                maxWidth: '100%',
                boxSizing: 'border-box',
                backgroundColor: theme.tickerBg,
                border: `1px solid ${theme.border}`,
                borderRadius: '12px',
                padding: '12px 16px',
                overflow: 'hidden',
                whiteSpace: 'nowrap',
                backdropFilter: 'blur(6px)',
              }}
            >
              {current.monthTransactions.length > 0 ? (
                <div
                  key={tickerText}
                  className="slide-tx-ticker"
                  style={{
                    fontSize: isVerticalFinance ? '18px' : '16px',
                    fontWeight: '700',
                    color: theme.text,
                    textShadow: 'none',
                    animationDuration: `${tickerDurationSec}s`,
                  }}
                >
                  {[0, 1].map((dup) => (
                    <div key={dup} style={{ display: 'inline-flex', alignItems: 'center' }}>
                      {current.monthTransactions.map((tx, idx) => {
                        const isIn = tx.type === 'in';
                        const desc = tx.description || tx.title || tx.note || tx.category || '-';
                        const dateText = formatShortDate(tx.date || tx.created_at);
                        return (
                          <span key={`${dup}-${tx.id || idx}`} style={{ marginRight: '56px' }}>
                            <span style={{ color: isIn ? theme.inColor : theme.outColor }}>
                              {isIn ? '▼ MASUK' : '▲ KELUAR'}
                            </span>{' '}
                            <span style={{ color: theme.accent }}>{dateText}:</span> {desc}{' '}
                            <span style={{ fontFamily: '"JetBrains Mono", monospace', color: isIn ? theme.inColor : theme.outColor }}>
                              ({isIn ? '+' : '-'}{formatRupiah(tx.amount)})
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ margin: 0, fontSize: '15px', textAlign: 'center', color: theme.mutedText, textShadow: 'none' }}>
                  Belum ada rincian transaksi pada bulan {current.monthLabel}.
                </p>
              )}
            </div>
          </div>
        )}

        {/* SLIDE TA'WUN / PENGGALANGAN DANA */}
        {current.type === 'tawun' && (
          <TawunSlideBlock campaign={current.campaign} theme={theme} compact={isVerticalFinance} />
        )}

        {/* SLIDE KAJIAN DENGAN POSTER */}
        {current.type === 'kajian_poster' && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '40px',
              height: '100%',
              minHeight: 0,
              overflow: 'hidden',
              padding: '0 12px',
            }}
          >
            <div
              style={{
                flex: '0 0 auto',
                maxWidth: '500px',
                height: '100%',
                maxHeight: '100%',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                borderRadius: '16px',
                overflow: 'hidden',
              }}
            >
              <img
                src={current.item.poster_url}
                alt={current.item.topic}
                style={{
                  maxWidth: '100%',
                  maxHeight: '100%',
                  width: 'auto',
                  height: 'auto',
                  objectFit: 'contain',
                  borderRadius: '14px',
                  display: 'block',
                  boxShadow: '0 10px 28px rgba(0,0,0,0.28)',
                }}
              />
            </div>

            <div style={{ maxWidth: '620px', minWidth: 0 }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  color: theme.accent,
                  fontSize: '18px',
                  fontWeight: '800',
                  textTransform: 'uppercase',
                  letterSpacing: '1.2px',
                  marginBottom: '14px',
                }}
              >
                <BookOpen size={22} /> Kajian & Ta'lim
              </div>

              <h2 style={{ margin: 0, fontSize: '42px', fontWeight: '800', lineHeight: 1.2, color: theme.text }}>
                {current.item.topic}
              </h2>

              <p style={{ margin: '12px 0 0', fontSize: '28px', fontWeight: '700', color: theme.accent }}>
                {current.item.ustadz}
              </p>

              <div style={{ marginTop: '20px', display: 'inline-flex', flexWrap: 'wrap', gap: '12px' }}>
                <span
                  style={{
                    backgroundColor: theme.chipBg,
                    border: `1px solid ${theme.border}`,
                    padding: '10px 20px',
                    borderRadius: '999px',
                    fontSize: '18px',
                    fontWeight: '700',
                    color: theme.text,
                    textShadow: 'none',
                  }}
                >
                  {current.item.day} • {current.item.time}
                </span>
                <span
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.accentText,
                    padding: '10px 20px',
                    borderRadius: '999px',
                    fontSize: '18px',
                    fontWeight: '800',
                    textShadow: 'none',
                  }}
                >
                  {current.item.audience}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* SLIDE JADWAL KAJIAN (TANPA POSTER) */}
        {current.type === 'kajian' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: theme.accent, fontSize: '19px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '16px' }}>
              <BookOpen size={22} /> Jadwal Kajian & Ta'lim
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '18px' }}>
              {current.items.map((item) => (
                <div
                  key={item.id}
                  style={{
                    backgroundColor: theme.surface,
                    borderRadius: '16px',
                    padding: '24px 26px',
                    borderLeft: `5px solid ${theme.accent}`,
                    backdropFilter: 'blur(6px)',
                  }}
                >
                  <p style={{ margin: 0, fontSize: '16px', fontWeight: '700', color: theme.accent, textShadow: 'none' }}>
                    {item.day} • {item.time} ({item.audience})
                  </p>
                  <p style={{ margin: '8px 0 6px', fontSize: '25px', fontWeight: '800', color: theme.text, textShadow: 'none' }}>
                    {item.topic}
                  </p>
                  <p style={{ margin: 0, fontSize: '19px', color: theme.mutedText, textShadow: 'none' }}>
                    {item.ustadz}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SLIDE JADWAL RAMADHAN */}
        {current.type === 'ramadhan' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: theme.accent, fontSize: '19px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '16px' }}>
              <Moon size={22} /> Jadwal Ramadhan (Kultum & Tarawih)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '18px' }}>
              {current.items.map((item) => (
                <div
                  key={item.id}
                  style={{
                    backgroundColor: theme.surface,
                    borderRadius: '16px',
                    padding: '24px 26px',
                    borderLeft: `5px solid ${theme.accent}`,
                    backdropFilter: 'blur(6px)',
                  }}
                >
                  <p style={{ margin: 0, fontSize: '17px', fontWeight: '800', color: theme.accent, textShadow: 'none' }}>
                    {item.night} {item.date ? `• ${formatIndoDate(item.date)}` : ''}
                  </p>
                  <p style={{ margin: '10px 0 4px', fontSize: '19px', fontWeight: '700', color: theme.text, textShadow: 'none' }}>
                    Kultum: {item.kultum_speaker || '-'}
                  </p>
                  {item.kultum_topic && (
                    <p style={{ margin: '0 0 8px', fontSize: '16px', color: theme.mutedText, textShadow: 'none' }}>
                      Tema: {item.kultum_topic}
                    </p>
                  )}
                  <p style={{ margin: '6px 0 0', fontSize: '17px', color: theme.text, textShadow: 'none' }}>
                    <strong>Imam:</strong> {item.imam_tarawih || '-'}  •  <strong>Bilal:</strong> {item.muadzin || '-'}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SLIDE PENGUMUMAN */}
        {current.type === 'announcement' && (
          <div style={{ textAlign: 'center', padding: '0 24px' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: theme.accent, fontSize: '19px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '1.2px', marginBottom: '14px' }}>
              <Megaphone size={24} /> Pengumuman Masjid
            </div>
            <h3 style={{ margin: 0, fontSize: '44px', fontWeight: '800', lineHeight: 1.2, color: theme.text }}>
              {current.item.title}
            </h3>
            {current.item.date && (
              <p style={{ margin: '12px 0 0', fontSize: '24px', color: theme.accent, fontWeight: '700' }}>
                {current.item.date}
              </p>
            )}
            {current.item.detail && (
              <p style={{ margin: '14px auto 0', maxWidth: '880px', fontSize: '25px', lineHeight: 1.5, color: theme.mutedText }}>
                {current.item.detail}
              </p>
            )}
          </div>
        )}

        {/* SLIDE PETUGAS JUM'AT */}
        {current.type === 'jumat' && (
          <div>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                marginBottom: '18px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: theme.accent, fontSize: '19px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '1px' }}>
                <CalendarDays size={22} /> Petugas Sholat Jum'at
              </div>
              {current.date && (
                <span
                  style={{
                    backgroundColor: theme.chipBg,
                    border: `1px solid ${theme.border}`,
                    borderRadius: '999px',
                    padding: '6px 16px',
                    fontSize: '15px',
                    fontWeight: '700',
                    color: theme.text,
                    textShadow: 'none',
                  }}
                >
                  {formatIndoDate(current.date)}
                </span>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '18px' }}>
              {[
                { label: 'Khatib', value: current.khatib },
                { label: 'Imam', value: current.imam },
                { label: 'Muadzin', value: current.muadzin },
              ].map((row) => (
                <div
                  key={row.label}
                  style={{
                    backgroundColor: theme.surface,
                    borderRadius: '16px',
                    padding: '26px 22px',
                    border: `1px solid ${theme.border}`,
                    backdropFilter: 'blur(6px)',
                  }}
                >
                  <p style={{ margin: 0, fontSize: '15px', fontWeight: '700', color: theme.accent, textTransform: 'uppercase', textShadow: 'none' }}>
                    {row.label}
                  </p>
                  <p style={{ margin: '8px 0 0', fontSize: '26px', fontWeight: '800', color: theme.text, textShadow: 'none' }}>
                    {row.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* INDIKATOR DOT SLIDE */}
      {slides.length > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', paddingTop: '14px', flexShrink: 0 }}>
          {slides.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Slide ${idx + 1}`}
              style={{
                width: idx === safeIndex ? '30px' : '10px',
                height: '10px',
                borderRadius: '999px',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                backgroundColor: idx === safeIndex ? theme.accent : theme.dotInactive,
                transition: 'all 0.3s ease',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

const InfoSlides = memo(InfoSlidesComponent);
export default InfoSlides;