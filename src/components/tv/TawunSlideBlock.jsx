import { HeartHandshake, Landmark, PhoneCall, Users } from 'lucide-react';
import { formatRupiah } from '../../lib/storage';

export default function TawunSlideBlock({ campaign, theme, compact = false }) {
  const target = Math.max(0, Number(campaign?.target_amount) || 0);
  const collected = Math.max(0, Number(campaign?.collected_amount) || 0);
  const pct = target > 0 ? Math.min(100, Math.round((collected / target) * 100)) : 0;
  const hasBanner = Boolean(campaign?.banner_url);

  const t = {
    surface: theme?.surface || theme?.card || 'rgba(15, 26, 48, 0.72)',
    chipBg: theme?.chipBg || 'rgba(245, 184, 46, 0.18)',
    tickerBg: theme?.tickerBg || 'rgba(255, 255, 255, 0.18)',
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
            ? '42% minmax(0, 1fr)'
            : '46% minmax(0, 1fr)'
          : 'minmax(0, 1fr)',
        gap: compact ? '16px' : '26px',
        alignItems: 'center',
        backgroundColor: t.surface,
        borderRadius: '20px',
        padding: compact ? '16px 20px' : '22px 28px',
        backdropFilter: 'blur(6px)',
        boxSizing: 'border-box',
      }}
    >
      {/* POSTER BESAR DI KIRI */}
      {hasBanner && (
        <div
          style={{
            width: '100%',
            height: '100%',
            minHeight: 0,
            borderRadius: '16px',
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
              borderRadius: '12px',
              display: 'block',
            }}
          />
        </div>
      )}

      {/* KONTEN RINGKAS & TERBACA DI KANAN */}
      <div
        style={{
          minWidth: 0,
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: compact ? '10px' : '15px',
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
              fontSize: compact ? '12px' : '15px',
              fontWeight: '800',
              textTransform: 'uppercase',
              letterSpacing: '0.9px',
            }}
          >
            <HeartHandshake size={17} /> Ta'wun & Penggalangan Dana
          </span>
          {campaign?.deadline && (
            <span
              style={{
                backgroundColor: t.chipBg,
                borderRadius: '999px',
                padding: '3px 11px',
                fontSize: compact ? '11px' : '13px',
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
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) auto',
            alignItems: 'start',
            gap: '12px',
          }}
        >
          <h3
            style={{
              margin: 0,
              minWidth: 0,
              fontSize: compact ? '21px' : '34px',
              fontWeight: '800',
              color: t.text,
              textShadow: t.textShadow,
              lineHeight: 1.18,
            }}
          >
            {campaign?.title}
          </h3>
          <span
            style={{
              fontSize: compact ? '21px' : '34px',
              fontWeight: '800',
              fontFamily: '"JetBrains Mono", monospace',
              color: t.accent,
              textShadow: t.textShadow,
              whiteSpace: 'nowrap',
            }}
          >
            {pct}%
          </span>
        </div>

        {campaign?.description && (
          <p
            style={{
              margin: 0,
              fontSize: compact ? '12px' : '15px',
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
            width: '100%',
            boxSizing: 'border-box',
            backgroundColor: 'rgba(0, 0, 0, 0.16)',
            borderRadius: '14px',
            padding: compact ? '10px 12px' : '12px 16px',
          }}
        >
          <div
            style={{
              width: '100%',
              height: compact ? '10px' : '14px',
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
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '6px 12px',
              marginTop: '8px',
              fontSize: compact ? '12px' : '16px',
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

        {/* INFO PENYALURAN */}
        {(campaign?.recipient ||
          campaign?.payment_info ||
          campaign?.contact ||
          campaign?.note) && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '5px',
              fontSize: compact ? '12px' : '15px',
              color: t.mutedText,
              textShadow: t.textShadow,
            }}
          >
            {campaign.recipient && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                <Users size={15} color={t.accent} style={{ flexShrink: 0 }} />
                <span>
                  Penerima: <strong style={{ color: t.text }}>{campaign.recipient}</strong>
                </span>
              </span>
            )}
            {campaign.payment_info && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                <Landmark size={15} color={t.accent} style={{ flexShrink: 0 }} />
                <span>
                  Rekening/QRIS: <strong style={{ color: t.text }}>{campaign.payment_info}</strong>
                </span>
              </span>
            )}
            {campaign.contact && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                <PhoneCall size={15} color={t.accent} style={{ flexShrink: 0 }} />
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