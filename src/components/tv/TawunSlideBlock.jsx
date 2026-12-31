import { HeartHandshake, Landmark, PhoneCall, Users } from 'lucide-react';
import { formatRupiah } from '../../lib/storage';

export default function TawunSlideBlock({ campaign, theme, compact = false }) {
  const target = Math.max(0, Number(campaign?.target_amount) || 0);
  const collected = Math.max(0, Number(campaign?.collected_amount) || 0);
  const pct = target > 0 ? Math.min(100, Math.round((collected / target) * 100)) : 0;
  const hasBanner = Boolean(campaign?.banner_url);

  const t = {
    surface: theme?.surface || theme?.card || 'rgba(15, 26, 48, 0.78)',
    chipBg: theme?.chipBg || 'rgba(245, 184, 46, 0.18)',
    tickerBg: theme?.tickerBg || 'rgba(255, 255, 255, 0.16)',
    accent: theme?.accent || '#F5B82E',
    inColor: theme?.inColor || '#34D399',
    text: theme?.text || '#FFFFFF',
    mutedText: theme?.mutedText || '#E2E8F0',
    textShadow: theme?.textShadow || 'none',
  };

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        minWidth: 0,
        minHeight: 0,
        overflow: 'hidden',
        display: 'grid',
        gridTemplateColumns: hasBanner
          ? compact
            ? '210px minmax(0, 1fr)'
            : '300px minmax(0, 1fr)'
          : 'minmax(0, 1fr)',
        gap: compact ? '14px' : '22px',
        alignItems: 'center',
        backgroundColor: t.surface,
        borderRadius: '20px',
        padding: compact ? '14px 18px' : '20px 24px',
        backdropFilter: 'blur(6px)',
        boxSizing: 'border-box',
      }}
    >
      {/* KOLOM KIRI: POSTER / BANNER */}
      {hasBanner && (
        <div
          style={{
            height: '100%',
            maxHeight: compact ? '270px' : '370px',
            borderRadius: '14px',
            backgroundColor: 'rgba(255, 255, 255, 0.06)',
            padding: '8px',
            boxSizing: 'border-box',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          <img
            src={campaign.banner_url}
            alt={campaign?.title || "Poster Ta'wun"}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              borderRadius: '10px',
              display: 'block',
            }}
          />
        </div>
      )}

      {/* KOLOM KANAN: HEADER CHIP + JUDUL + PROGRESS MENYATU + INFO */}
      <div
        style={{
          minWidth: 0,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: compact ? '9px' : '13px',
          overflow: 'hidden',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              color: t.accent,
              fontSize: compact ? '12px' : '14px',
              fontWeight: '800',
              textTransform: 'uppercase',
              letterSpacing: '0.9px',
            }}
          >
            <HeartHandshake size={16} /> Ta'wun & Penggalangan Dana
          </span>
          {campaign?.deadline && (
            <span
              style={{
                backgroundColor: t.chipBg,
                borderRadius: '999px',
                padding: '3px 10px',
                fontSize: '12px',
                fontWeight: '700',
                color: t.text,
                textShadow: t.textShadow,
              }}
            >
              Batas: {campaign.deadline}
            </span>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '12px',
          }}
        >
          <h3
            style={{
              margin: 0,
              fontSize: compact ? '19px' : '26px',
              fontWeight: '800',
              color: t.text,
              textShadow: t.textShadow,
              lineHeight: 1.2,
            }}
          >
            {campaign?.title}
          </h3>
          <span
            style={{
              fontSize: compact ? '19px' : '26px',
              fontWeight: '800',
              fontFamily: '"JetBrains Mono", monospace',
              color: t.accent,
              textShadow: t.textShadow,
              flexShrink: 0,
            }}
          >
            {pct}%
          </span>
        </div>

        {campaign?.description && (
          <p
            style={{
              margin: 0,
              fontSize: compact ? '12px' : '14px',
              fontWeight: '600',
              color: t.mutedText,
              textShadow: t.textShadow,
              lineHeight: 1.35,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {campaign.description}
          </p>
        )}

        {/* PROGRESS BAR + NOMINAL MENYATU */}
        <div
          style={{
            backgroundColor: 'rgba(0, 0, 0, 0.16)',
            borderRadius: '14px',
            padding: compact ? '9px 12px' : '12px 14px',
          }}
        >
          <div
            style={{
              width: '100%',
              height: compact ? '9px' : '12px',
              borderRadius: '999px',
              backgroundColor: t.tickerBg,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${pct}%`,
                height: '100%',
                borderRadius: '999px',
                backgroundColor: t.accent,
                transition: 'width 0.5s ease',
              }}
            />
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              gap: '6px 12px',
              marginTop: '8px',
              fontSize: compact ? '12px' : '14px',
              fontWeight: '700',
              color: t.mutedText,
              textShadow: t.textShadow,
            }}
          >
            <span>
              Terkumpul:{' '}
              <strong style={{ color: t.inColor, fontFamily: '"JetBrains Mono", monospace' }}>
                {formatRupiah(collected)}
              </strong>
            </span>
            <span>
              Kebutuhan:{' '}
              <strong style={{ color: t.text, fontFamily: '"JetBrains Mono", monospace' }}>
                {target > 0 ? formatRupiah(target) : 'Terbuka'}
              </strong>
            </span>
          </div>
        </div>

        {/* INFO PENYALURAN RAPAT */}
        {(campaign?.recipient ||
          campaign?.payment_info ||
          campaign?.contact ||
          campaign?.note) && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              fontSize: compact ? '12px' : '13px',
              color: t.mutedText,
              textShadow: t.textShadow,
            }}
          >
            {campaign.recipient && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Users size={14} color={t.accent} style={{ flexShrink: 0 }} />
                <span>
                  Penerima: <strong style={{ color: t.text }}>{campaign.recipient}</strong>
                </span>
              </span>
            )}
            {campaign.payment_info && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Landmark size={14} color={t.accent} style={{ flexShrink: 0 }} />
                <span>
                  Rekening/QRIS: <strong style={{ color: t.text }}>{campaign.payment_info}</strong>
                </span>
              </span>
            )}
            {campaign.contact && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <PhoneCall size={14} color={t.accent} style={{ flexShrink: 0 }} />
                <span>
                  Kontak: <strong style={{ color: t.text }}>{campaign.contact}</strong>
                </span>
              </span>
            )}
            {campaign.note && <span>• {campaign.note}</span>}
          </div>
        )}
      </div>
    </div>
  );
}