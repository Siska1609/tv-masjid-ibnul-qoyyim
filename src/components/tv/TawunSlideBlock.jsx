import { HeartHandshake, Landmark, PhoneCall, Users } from 'lucide-react';
import { formatRupiah } from '../../lib/storage';

export default function TawunSlideBlock({ campaign, theme, compact = false }) {
  const target = Math.max(0, Number(campaign?.target_amount) || 0);
  const collected = Math.max(0, Number(campaign?.collected_amount) || 0);
  const pct = target > 0 ? Math.min(100, Math.round((collected / target) * 100)) : 0;
  const hasBanner = Boolean(campaign?.banner_url);

  return (
    <div style={{ width: '100%', minWidth: 0, overflow: 'hidden' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          marginBottom: compact ? '12px' : '16px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            color: theme.accent,
            fontSize: compact ? '18px' : '21px',
            fontWeight: '800',
            textTransform: 'uppercase',
            letterSpacing: '1px',
          }}
        >
          <HeartHandshake size={24} /> Ta&apos;wun &amp; Penggalangan Dana
        </div>
        {campaign?.deadline && (
          <span
            style={{
              backgroundColor: theme.chipBg,
              border: `1px solid ${theme.border}`,
              borderRadius: '999px',
              padding: '6px 16px',
              fontSize: '14px',
              fontWeight: '700',
              color: theme.text,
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
          gridTemplateColumns: hasBanner ? 'minmax(220px, 340px) minmax(0, 1fr)' : '1fr',
          gap: '22px',
          alignItems: 'stretch',
          backgroundColor: theme.surface,
          border: `1.5px solid ${theme.border}`,
          borderRadius: '18px',
          padding: compact ? '18px 22px' : '24px 28px',
          backdropFilter: 'blur(6px)',
          boxSizing: 'border-box',
        }}
      >
        {hasBanner && (
          <div
            style={{
              borderRadius: '14px',
              overflow: 'hidden',
              border: `1px solid ${theme.border}`,
              backgroundColor: theme.tickerBg,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: '190px',
            }}
          >
            <img
              src={campaign.banner_url}
              alt={campaign.title || "Banner Ta'wun"}
              style={{
                width: '100%',
                height: '100%',
                maxHeight: '300px',
                objectFit: 'cover',
                display: 'block',
              }}
            />
          </div>
        )}

        <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '16px' }}>
              <h3
                style={{
                  margin: 0,
                  fontSize: compact ? '24px' : '32px',
                  fontWeight: '800',
                  color: theme.text,
                  textShadow: 'none',
                  lineHeight: 1.2,
                }}
              >
                {campaign.title}
              </h3>
              <span
                style={{
                  fontSize: compact ? '24px' : '30px',
                  fontWeight: '800',
                  fontFamily: '"JetBrains Mono", monospace',
                  color: theme.accent,
                  textShadow: 'none',
                  flexShrink: 0,
                }}
              >
                {pct}%
              </span>
            </div>

            {campaign?.description && (
              <p
                style={{
                  margin: '8px 0 0',
                  fontSize: compact ? '15px' : '18px',
                  lineHeight: 1.45,
                  color: theme.mutedText,
                  textShadow: 'none',
                }}
              >
                {campaign.description}
              </p>
            )}
          </div>

          <div>
            <div
              style={{
                width: '100%',
                height: compact ? '16px' : '22px',
                borderRadius: '999px',
                backgroundColor: theme.tickerBg,
                border: `1px solid ${theme.border}`,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${pct}%`,
                  height: '100%',
                  borderRadius: '999px',
                  backgroundColor: theme.accent,
                  transition: 'width 0.5s ease',
                }}
              />
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                gap: '10px',
                marginTop: '12px',
                fontSize: compact ? '15px' : '18px',
                fontWeight: '700',
                color: theme.mutedText,
                textShadow: 'none',
              }}
            >
              <span>
                Terkumpul:{' '}
                <strong style={{ color: theme.inColor, fontFamily: '"JetBrains Mono", monospace' }}>
                  {formatRupiah(collected)}
                </strong>
              </span>
              <span>
                Kebutuhan:{' '}
                <strong style={{ color: theme.text, fontFamily: '"JetBrains Mono", monospace' }}>
                  {target > 0 ? formatRupiah(target) : 'Terbuka'}
                </strong>
              </span>
            </div>
          </div>

          {(campaign?.recipient || campaign?.payment_info || campaign?.contact || campaign?.note) && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '10px 20px',
                paddingTop: '10px',
                borderTop: `1px solid ${theme.border}`,
                fontSize: '14px',
                color: theme.mutedText,
                textShadow: 'none',
              }}
            >
              {campaign.recipient && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Users size={15} color={theme.accent} /> Penerima: <strong style={{ color: theme.text }}>{campaign.recipient}</strong>
                </span>
              )}
              {campaign.payment_info && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Landmark size={15} color={theme.accent} /> Rekening/QRIS: <strong style={{ color: theme.text }}>{campaign.payment_info}</strong>
                </span>
              )}
              {campaign.contact && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <PhoneCall size={15} color={theme.accent} /> Kontak: <strong style={{ color: theme.text }}>{campaign.contact}</strong>
                </span>
              )}
              {campaign.note && <span style={{ width: '100%' }}>{campaign.note}</span>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}