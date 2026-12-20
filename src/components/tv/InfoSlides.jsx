import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Megaphone,
  Quote,
  CalendarDays,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Moon,
} from 'lucide-react';
import { formatRupiah } from '../../lib/storage';

const THEME_ACCENTS = {
  midnight_sapphire: { bg: 'rgba(15, 26, 48, 0.84)', accent: '#F5B82E', border: 'rgba(245, 184, 46, 0.35)', text: '#F8FAFC' },
  emerald_gold: { bg: 'rgba(11, 77, 58, 0.84)', accent: '#F3CF7A', border: 'rgba(243, 207, 122, 0.35)', text: '#F8FAFC' },
  classic_ivory: { bg: 'rgba(58, 52, 42, 0.86)', accent: '#FDE68A', border: 'rgba(253, 230, 138, 0.35)', text: '#FFFBEB' },
  warm_sand: { bg: 'rgba(74, 45, 26, 0.86)', accent: '#FDBA74', border: 'rgba(253, 186, 116, 0.35)', text: '#FFF7ED' },
  minimalist_dark: { bg: 'rgba(24, 24, 27, 0.88)', accent: '#34D399', border: 'rgba(52, 211, 153, 0.35)', text: '#F4F4F5' },
};

function formatIndoDate(isoDate) {
  if (!isoDate) return '';
  const d = new Date(`${isoDate}T00:00:00`);
  if (isNaN(d)) return isoDate;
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
  if (isNaN(d)) return String(rawDate);
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
  });
}

export default function InfoSlides({ settings = {}, transactions = [] }) {
  const theme = THEME_ACCENTS[settings.active_theme] || THEME_ACCENTS.midnight_sapphire;
  const intervalMs = Math.max(4, Number(settings.slide_interval_seconds) || 8) * 1000;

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
        if (!isNaN(d) && d.getMonth() === currentMonth && d.getFullYear() === currentYear) {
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

  const slides = useMemo(() => {
    const list = [];

    if (settings.show_finance_on_tv !== false) {
      list.push({ type: 'finance', ...financeSummary });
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

    // JADWAL RAMADHAN (KULTUM & IMAM TARAWIH) — 2 malam per slide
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

    if (Array.isArray(settings.daily_quotes) && settings.daily_quotes.length > 0) {
      settings.daily_quotes.forEach((qt) => list.push({ type: 'quote', item: qt }));
    }

    // PETUGAS JUM'AT: otomatis pilih Jum'at terdekat dari jadwal 6 bulan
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
        backgroundColor: theme.bg,
        border: `1px solid ${theme.border}`,
        borderRadius: '22px',
        padding: '24px 30px',
        color: theme.text,
        backdropFilter: 'blur(10px)',
        boxShadow: '0 12px 32px rgba(0,0,0,0.28)',
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        height: '330px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        overflow: 'hidden',
      }}
    >
      {/* AREA KONTEN SLIDE */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        {/* SLIDE LAPORAN KAS BULANAN + TEKS BERJALAN RINCIAN DI BAWAHNYA */}
        {current.type === 'finance' && (
          <div>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                marginBottom: '14px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: theme.accent, fontSize: '16px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '1px' }}>
                <Wallet size={20} /> Laporan Kas Masjid • {current.monthLabel}
              </div>
              <span
                style={{
                  backgroundColor: 'rgba(255,255,255,0.12)',
                  border: `1px solid ${theme.border}`,
                  borderRadius: '999px',
                  padding: '5px 14px',
                  fontSize: '13px',
                  fontWeight: '700',
                  color: '#FFFFFF',
                }}
              >
                Periode: {current.periodRange}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
              <div style={{ backgroundColor: 'rgba(16, 185, 129, 0.16)', border: '1px solid rgba(52, 211, 153, 0.35)', borderRadius: '16px', padding: '18px 20px' }}>
                <p style={{ margin: 0, fontSize: '13px', fontWeight: '700', color: '#6EE7B7', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <ArrowDownLeft size={16} /> PEMASUKAN ({current.monthLabel.toUpperCase()})
                </p>
                <p style={{ margin: '8px 0 0', fontSize: '26px', fontWeight: '800', fontFamily: '"JetBrains Mono", monospace', color: '#FFFFFF' }}>
                  {formatRupiah(current.totalIn)}
                </p>
              </div>

              <div style={{ backgroundColor: 'rgba(244, 63, 94, 0.16)', border: '1px solid rgba(251, 113, 133, 0.35)', borderRadius: '16px', padding: '18px 20px' }}>
                <p style={{ margin: 0, fontSize: '13px', fontWeight: '700', color: '#FDA4AF', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <ArrowUpRight size={16} /> PENGELUARAN ({current.monthLabel.toUpperCase()})
                </p>
                <p style={{ margin: '8px 0 0', fontSize: '26px', fontWeight: '800', fontFamily: '"JetBrains Mono", monospace', color: '#FFFFFF' }}>
                  {formatRupiah(current.totalOut)}
                </p>
              </div>

              <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.10)', border: `1px solid ${theme.border}`, borderRadius: '16px', padding: '18px 20px' }}>
                <p style={{ margin: 0, fontSize: '13px', fontWeight: '700', color: theme.accent }}>
                  TOTAL SALDO AKHIR
                </p>
                <p style={{ margin: '8px 0 0', fontSize: '26px', fontWeight: '800', fontFamily: '"JetBrains Mono", monospace', color: theme.accent }}>
                  {formatRupiah(current.balance)}
                </p>
              </div>
            </div>

            {/* TEKS BERJALAN RINCIAN PEMASUKAN & PENGELUARAN BULAN INI */}
            <div
              style={{
                marginTop: '14px',
                backgroundColor: 'rgba(0, 0, 0, 0.28)',
                border: `1px solid ${theme.border}`,
                borderRadius: '10px',
                padding: '7px 14px',
                overflow: 'hidden',
                whiteSpace: 'nowrap',
              }}
            >
              {current.monthTransactions.length > 0 ? (
                <marquee scrollamount="5" style={{ fontSize: '14px', fontWeight: '700', color: '#FFFFFF' }}>
                  {current.monthTransactions.map((tx, idx) => {
                    const isIn = tx.type === 'in';
                    const desc = tx.description || tx.title || tx.note || tx.category || '-';
                    const dateText = formatShortDate(tx.date || tx.created_at);
                    return (
                      <span key={tx.id || idx} style={{ marginRight: '32px' }}>
                        <span style={{ color: isIn ? '#6EE7B7' : '#FDA4AF' }}>
                          {isIn ? '▼ MASUK' : '▲ KELUAR'}
                        </span>{' '}
                        <span style={{ color: theme.accent }}>{dateText}:</span> {desc}{' '}
                        <span style={{ fontFamily: '"JetBrains Mono", monospace', color: isIn ? '#6EE7B7' : '#FDA4AF' }}>
                          ({isIn ? '+' : '-'}{formatRupiah(tx.amount)})
                        </span>
                      </span>
                    );
                  })}
                </marquee>
              ) : (
                <p style={{ margin: 0, fontSize: '13px', textAlign: 'center', opacity: 0.75 }}>
                  Belum ada rincian transaksi pada bulan {current.monthLabel}.
                </p>
              )}
            </div>
          </div>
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
              overflow: 'hidden',
              padding: '0 24px',
            }}
          >
            <div
              style={{
                flex: '0 0 auto',
                maxWidth: '420px',
                height: '100%',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                backgroundColor: 'rgba(0,0,0,0.28)',
                borderRadius: '14px',
                padding: '8px',
                boxSizing: 'border-box',
                border: `1.5px solid ${theme.border}`,
              }}
            >
              <img
                src={current.item.poster_url}
                alt={current.item.topic}
                style={{
                  maxWidth: '100%',
                  maxHeight: '245px',
                  width: 'auto',
                  height: 'auto',
                  objectFit: 'contain',
                  borderRadius: '8px',
                  display: 'block',
                }}
              />
            </div>

            <div style={{ maxWidth: '560px', minWidth: 0 }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  color: theme.accent,
                  fontSize: '15px',
                  fontWeight: '800',
                  textTransform: 'uppercase',
                  letterSpacing: '1.2px',
                  marginBottom: '12px',
                }}
              >
                <BookOpen size={20} /> Kajian &amp; Ta&apos;lim
              </div>

              <h2 style={{ margin: 0, fontSize: '36px', fontWeight: '800', lineHeight: 1.2, color: '#FFFFFF' }}>
                {current.item.topic}
              </h2>

              <p style={{ margin: '10px 0 0', fontSize: '24px', fontWeight: '700', color: theme.accent }}>
                {current.item.ustadz}
              </p>

              <div style={{ marginTop: '18px', display: 'inline-flex', flexWrap: 'wrap', gap: '10px' }}>
                <span style={{ backgroundColor: 'rgba(255,255,255,0.12)', border: `1px solid ${theme.border}`, padding: '8px 16px', borderRadius: '999px', fontSize: '16px', fontWeight: '700' }}>
                  {current.item.day} • {current.item.time}
                </span>
                <span style={{ backgroundColor: theme.accent, color: '#0F172A', padding: '8px 16px', borderRadius: '999px', fontSize: '16px', fontWeight: '800' }}>
                  {current.item.audience}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* SLIDE JADWAL KAJIAN (TANPA POSTER) */}
        {current.type === 'kajian' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: theme.accent, fontSize: '15px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '14px' }}>
              <BookOpen size={19} /> Jadwal Kajian &amp; Ta&apos;lim
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
              {current.items.map((item) => (
                <div
                  key={item.id}
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.08)',
                    borderRadius: '14px',
                    padding: '18px 20px',
                    borderLeft: `4px solid ${theme.accent}`,
                  }}
                >
                  <p style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: theme.accent }}>
                    {item.day} • {item.time} ({item.audience})
                  </p>
                  <p style={{ margin: '6px 0 4px', fontSize: '21px', fontWeight: '800' }}>{item.topic}</p>
                  <p style={{ margin: 0, fontSize: '16px', opacity: 0.9 }}>{item.ustadz}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SLIDE JADWAL RAMADHAN (KULTUM & IMAM TARAWIH) */}
        {current.type === 'ramadhan' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: theme.accent, fontSize: '15px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '14px' }}>
              <Moon size={19} /> Jadwal Ramadhan (Kultum &amp; Tarawih)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
              {current.items.map((item) => (
                <div
                  key={item.id}
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.08)',
                    borderRadius: '14px',
                    padding: '18px 20px',
                    borderLeft: `4px solid ${theme.accent}`,
                  }}
                >
                  <p style={{ margin: 0, fontSize: '15px', fontWeight: '800', color: theme.accent }}>
                    {item.night} {item.date ? `• ${formatIndoDate(item.date)}` : ''}
                  </p>
                  <p style={{ margin: '8px 0 2px', fontSize: '16px', fontWeight: '700', color: '#FFFFFF' }}>
                    Kultum: {item.kultum_speaker || '-'}
                  </p>
                  {item.kultum_topic && (
                    <p style={{ margin: '0 0 6px', fontSize: '14px', opacity: 0.85 }}>
                      Tema: {item.kultum_topic}
                    </p>
                  )}
                  <p style={{ margin: '4px 0 0', fontSize: '15px', opacity: 0.95 }}>
                    <strong>Imam:</strong> {item.imam_tarawih || '-'} &nbsp;•&nbsp; <strong>Bilal:</strong> {item.muadzin || '-'}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SLIDE PENGUMUMAN */}
        {current.type === 'announcement' && (
          <div style={{ textAlign: 'center', padding: '0 24px' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: theme.accent, fontSize: '15px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '1.2px', marginBottom: '12px' }}>
              <Megaphone size={20} /> Pengumuman Masjid
            </div>
            <h3 style={{ margin: 0, fontSize: '36px', fontWeight: '800', lineHeight: 1.2, color: '#FFFFFF' }}>{current.item.title}</h3>
            {current.item.date && <p style={{ margin: '10px 0 0', fontSize: '20px', color: theme.accent, fontWeight: '700' }}>{current.item.date}</p>}
            {current.item.detail && <p style={{ margin: '12px auto 0', maxWidth: '780px', fontSize: '21px', lineHeight: 1.5, opacity: 0.92 }}>{current.item.detail}</p>}
          </div>
        )}

        {/* SLIDE AYAT / HADITS */}
        {current.type === 'quote' && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: theme.accent, fontSize: '13px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '10px' }}>
              <Quote size={17} /> Mutiara Hikmah
            </div>
            {current.item.arabic && (
              <p dir="rtl" style={{ margin: '0 0 10px', fontSize: '28px', lineHeight: 1.65, fontFamily: '"Amiri", serif', color: theme.accent }}>
                {current.item.arabic}
              </p>
            )}
            <p style={{ margin: 0, fontSize: '20px', fontWeight: '600', lineHeight: 1.45 }}>&ldquo;{current.item.translation}&rdquo;</p>
            {current.item.source && <p style={{ margin: '8px 0 0', fontSize: '15px', fontWeight: '700', opacity: 0.85 }}>— {current.item.source}</p>}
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
                marginBottom: '14px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: theme.accent, fontSize: '15px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '1px' }}>
                <CalendarDays size={19} /> Petugas Sholat Jum&apos;at
              </div>
              {current.date && (
                <span
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.12)',
                    border: `1px solid ${theme.border}`,
                    borderRadius: '999px',
                    padding: '5px 14px',
                    fontSize: '13px',
                    fontWeight: '700',
                    color: '#FFFFFF',
                  }}
                >
                  {formatIndoDate(current.date)}
                </span>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
              {[
                { label: 'Khatib', value: current.khatib },
                { label: 'Imam', value: current.imam },
                { label: 'Muadzin', value: current.muadzin },
              ].map((row) => (
                <div key={row.label} style={{ backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: '14px', padding: '20px 18px' }}>
                  <p style={{ margin: 0, fontSize: '13px', fontWeight: '700', color: theme.accent, textTransform: 'uppercase' }}>{row.label}</p>
                  <p style={{ margin: '6px 0 0', fontSize: '22px', fontWeight: '800' }}>{row.value}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* INDIKATOR DOT SLIDE */}
      {slides.length > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', paddingTop: '12px' }}>
          {slides.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Slide ${idx + 1}`}
              style={{
                width: idx === safeIndex ? '26px' : '9px',
                height: '9px',
                borderRadius: '999px',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                backgroundColor: idx === safeIndex ? theme.accent : 'rgba(255,255,255,0.35)',
                transition: 'all 0.3s ease',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}