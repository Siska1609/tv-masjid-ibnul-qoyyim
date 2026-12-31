import { HeartHandshake, Landmark, PhoneCall, Users } from 'lucide-react';
import { formatRupiah } from '../../lib/storage';

export default function TawunSlideBlock({ campaign, theme, compact = false }) {
  const target = Math.max(0, Number(campaign?.target_amount) || 0);
  const collected = Math.max(0, Number(campaign?.collected_amount) || 0);
  const pct = target > 0 ? Math.min(100, Math.round((collected / target) * 100)) : 0;
  const hasBanner = Boolean(campaign?.banner_url);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        minWidth: 0,
        minHeight: 0,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        gap: compact ? '8px' : '10px',
        boxSizing: 'border-box',
      }}
    >
      {/* HEADER ATAS: LABEL + BATAS WAKTU */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            color: theme.accent,
            fontSize: compact ? '17px' : '20px',
            fontWeight: '800',
            textTransform: 'uppercase',
            letterSpacing: '1px',
          }}
        >
          <HeartHandshake size={22} /> Ta'wun & Penggalangan Dana
        </div>
        {campaign?.deadline && (
          <span
            style={{
              backgroundColor: theme.chipBg,
              borderRadius: '999px',
              padding: '5px 16px',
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

      {/* AREA UTAMA ALA KAJIAN: POSTER DI KIRI, PROGRESS & INFO DI KANAN */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          minWidth: 0,
          display: 'grid',
          gridTemplateColumns: hasBanner
            ? compact
              ? 'minmax(180px, 42%) minmax(0, 1fr)'
              : 'minmax(240px, 44%) minmax(0, 1fr)'
            : 'minmax(0, 1fr)',
          gap: compact ? '14px' : '20px',
          alignItems: 'stretch',
          backgroundColor: theme.surface,
          borderRadius: '18px',
          padding: compact ? '14px 18px' : '18px 22px',
          backdropFilter: 'blur(6px)',
          boxSizing: 'border-box',
          overflow: 'hidden',
        }}
      >
        {/* KOLOM KIRI: POSTER / BANNER */}
        {hasBanner && (
          <div
            style={{
              minWidth: 0,
              minHeight: 0,
              height: '100%',
              borderRadius: '14px',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxSizing: 'border-box',
            }}
          >
            <img
              src={campaign.banner_url}
              alt={campaign.title || "Poster Ta'wun"}
              style={{
                maxWidth: '100%',
                maxHeight: '100%',
                width: 'auto',
                height: 'auto',
                objectFit: 'contain',
                borderRadius: '12px',
                display: 'block',
              }}
            />
          </div>
        )}

        {/* KOLOM KANAN: JUDUL, PROGRESS DANA & INFO PENYALURAN */}
        <div
          style={{
            minWidth: 0,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: compact ? '10px' : '14px',
            overflow: 'hidden',
          }}
        >
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                gap: '12px',
              }}
            >
              <h3
                style={{
                  margin: 0,
                  fontSize: compact ? '21px' : '28px',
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
                  fontSize: compact ? '22px' : '30px',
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
                  fontSize: compact ? '13px' : '15px',
                  fontWeight: '600',
                  color: theme.text,
                  textShadow: 'none',
                  lineHeight: 1.4,
                }}
              >
                {campaign.description}
              </p>
            )}

            <div
              style={{
                width: '100%',
                height: compact ? '12px' : '16px',
                borderRadius: '999px',
                backgroundColor: theme.tickerBg,
                overflow: 'hidden',
                marginTop: '12px',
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
                gap: '8px 14px',
                marginTop: '8px',
                fontSize: compact ? '13px' : '16px',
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

          {(campaign?.recipient ||
            campaign?.payment_info ||
            campaign?.contact ||
            campaign?.note) && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                fontSize: compact ? '13px' : '14px',
                color: theme.mutedText,
                textShadow: 'none',
              }}
            >
              {campaign.recipient && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                  <Users size={15} color={theme.accent} /> Penerima:{' '}
                  <strong style={{ color: theme.text }}>{campaign.recipient}</strong>
                </span>
              )}
              {campaign.payment_info && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                  <Landmark size={15} color={theme.accent} /> Rekening/QRIS:{' '}
                  <strong style={{ color: theme.text }}>{campaign.payment_info}</strong>
                </span>
              )}
              {campaign.contact && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                  <PhoneCall size={15} color={theme.accent} /> Kontak:{' '}
                  <strong style={{ color: theme.text }}>{campaign.contact}</strong>
                </span>
              )}
              {campaign.note && <span>• {campaign.note}</span>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}