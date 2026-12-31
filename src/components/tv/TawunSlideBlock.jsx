import { HeartHandshake, Landmark, PhoneCall, Users } from 'lucide-react';
import { formatRupiah } from '../../lib/storage';

export default function TawunSlideBlock({ campaign, theme, compact = false }) {
  const target = Math.max(0, Number(campaign?.target_amount) || 0);
  const collected = Math.max(0, Number(campaign?.collected_amount) || 0);
  const pct = target > 0 ? Math.min(100, Math.round((collected / target) * 100)) : 0;
  const hasBanner = Boolean(campaign?.banner_url);

  const t = {
    tickerBg: theme?.tickerBg || 'rgba(255, 255, 255, 0.22)',
    chipBg: theme?.chipBg || 'rgba(245, 184, 46, 0.20)',
    accent: theme?.accent || '#F5B82E',
    inColor: theme?.inColor || '#34D399',
    text: theme?.text || '#FFFFFF',
    mutedText: theme?.mutedText || '#E2E8F0',
    textShadow: theme?.textShadow || '0 2px 10px rgba(0, 0, 0, 0.55)',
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
            ? '40% minmax(0, 1fr)'
            : '45% minmax(0, 1fr)'
          : 'minmax(0, 1fr)',
        gap: compact ? '20px' : '32px',
        alignItems: 'center',
        backgroundColor: 'transparent',
        boxSizing: 'border-box',
      }}
    >
      {/* POSTER SAJA (TANPA KOTAK / BACKGROUND / BLUR) */}
      {hasBanner && (
        <div
          style={{
            width: '100%',
            height: '100%',
            minHeight: 0,
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <img
            src={campaign.banner_url}
            alt={campaign?.title || "Poster Ta'wun"}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              display: 'block',
            }}
          />
        </div>
      )}

      {/* INFORMASI SAJA (TANPA KOTAK / BACKGROUND / BLUR) */}
      <div
        style={{
          minWidth: 0,
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: compact ? '14px' : '18px',
          overflow: 'hidden',
          textShadow: t.textShadow,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              color: t.accent,
              fontSize: compact ? '16px' : '19px',
              fontWeight: '800',
              textTransform: 'uppercase',
              letterSpacing: '1px',
            }}
          >
            <HeartHandshake size={22} /> Ta'wun & Penggalangan Dana
          </span>
          {campaign?.deadline && (
            <span
              style={{
                backgroundColor: t.chipBg,
                borderRadius: '999px',
                padding: '5px 14px',
                fontSize: compact ? '14px' : '16px',
                fontWeight: '700',
                color: t.text,
                textShadow: 'none',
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
            gap: '16px',
          }}
        >
          <h3
            style={{
              margin: 0,
              minWidth: 0,
              fontSize: compact ? '30px' : '42px',
              fontWeight: '800',
              color: t.text,
              lineHeight: 1.15,
            }}
          >
            {campaign?.title}
          </h3>
          <span
            style={{
              fontSize: compact ? '32px' : '44px',
              fontWeight: '800',
              fontFamily: '"JetBrains Mono", monospace',
              color: t.accent,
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
              fontSize: compact ? '16px' : '19px',
              fontWeight: '600',
              color: t.mutedText,
              lineHeight: 1.38,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {campaign.description}
          </p>
        )}

        {/* PROGRESS BAR & NOMINAL */}
        <div style={{ width: '100%' }}>
          <div
            style={{
              width: '100%',
              height: compact ? '14px' : '18px',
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
              gap: '8px 16px',
              marginTop: '12px',
              fontSize: compact ? '16px' : '20px',
              fontWeight: '700',
              color: t.mutedText,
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
              gap: '7px',
              fontSize: compact ? '15px' : '18px',
              color: t.mutedText,
            }}
          >
            {campaign.recipient && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}>
                <Users size={19} color={t.accent} style={{ flexShrink: 0 }} />
                <span>
                  Penerima: <strong style={{ color: t.text }}>{campaign.recipient}</strong>
                </span>
              </span>
            )}
            {campaign.payment_info && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}>
                <Landmark size={19} color={t.accent} style={{ flexShrink: 0 }} />
                <span>
                  Rekening/QRIS: <strong style={{ color: t.text }}>{campaign.payment_info}</strong>
                </span>
              </span>
            )}
            {campaign.contact && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}>
                <PhoneCall size={19} color={t.accent} style={{ flexShrink: 0 }} />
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