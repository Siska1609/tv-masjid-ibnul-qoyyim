import { useMemo, useState } from 'react';
import { Calendar, Copy, Check, ArrowDownLeft, ArrowUpRight, Wallet, Printer, X } from 'lucide-react';
import { formatRupiah } from '../../lib/storage';

function formatIndoDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d
    .toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
    .replace(/^Minggu\b/i, 'Ahad');
}

export default function FinancePreviewCard({ transactions = [], settings = {} }) {
  const [isOpen, setIsOpen] = useState(false);
  const [period, setPeriod] = useState('daily'); // 'daily' | 'weekly' | 'monthly'
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [copied, setCopied] = useState(false);

  const summary = useMemo(() => {
    const refDate = new Date(`${selectedDate}T23:59:59`);
    if (Number.isNaN(refDate.getTime())) {
      return { label: '-', totalIn: 0, totalOut: 0, allBalance: 0, rows: [] };
    }

    let startDate = new Date(refDate);
    let label = '';

    if (period === 'daily') {
      startDate = new Date(`${selectedDate}T00:00:00`);
      label = formatIndoDate(selectedDate);
    } else if (period === 'weekly') {
      startDate = new Date(refDate);
      startDate.setDate(startDate.getDate() - 6);
      startDate.setHours(0, 0, 0, 0);
      const startIso = startDate.toISOString().slice(0, 10);
      label = `${formatIndoDate(startIso)} – ${formatIndoDate(selectedDate)}`;
    } else {
      startDate = new Date(refDate.getFullYear(), refDate.getMonth(), 1, 0, 0, 0);
      label = refDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    }

    let allIn = 0;
    let allOut = 0;
    let totalIn = 0;
    let totalOut = 0;
    const rows = [];

    transactions.forEach((tx) => {
      const val = Number(tx.amount) || 0;
      if (tx.type === 'in') allIn += val;
      else if (tx.type === 'out') allOut += val;

      const rawDate = tx.date || tx.created_at;
      if (!rawDate) return;
      const d = new Date(rawDate);
      if (Number.isNaN(d.getTime())) return;

      if (d >= startDate && d <= refDate) {
        if (tx.type === 'in') totalIn += val;
        else if (tx.type === 'out') totalOut += val;
        rows.push(tx);
      }
    });

    rows.sort((a, b) => new Date(b.date || b.created_at || 0) - new Date(a.date || a.created_at || 0));

    return {
      label,
      totalIn,
      totalOut,
      allBalance: allIn - allOut,
      rows,
    };
  }, [transactions, period, selectedDate]);

  const handleCopyWa = async () => {
    const title =
      period === 'daily'
        ? 'LAPORAN KAS HARIAN'
        : period === 'weekly'
        ? 'LAPORAN KAS MINGGUAN'
        : 'LAPORAN KAS BULANAN';

    const mosqueName = settings.name || 'Masjid Ibnul Qoyyim';
    const lines = [
      `*${title}*`,
      `*${mosqueName}*`,
      `Periode: ${summary.label}`,
      ``,
      `• Pemasukan: *${formatRupiah(summary.totalIn)}*`,
      `• Pengeluaran: *${formatRupiah(summary.totalOut)}*`,
      `• Total Saldo Kas: *${formatRupiah(summary.allBalance)}*`,
    ];

    if (summary.rows.length > 0) {
      lines.push(``, `*Rincian Transaksi:*`);
      summary.rows.slice(0, 15).forEach((tx) => {
        const sign = tx.type === 'in' ? '+' : '-';
        lines.push(`${sign} ${tx.description} (${formatRupiah(tx.amount)})`);
      });
      if (summary.rows.length > 15) {
        lines.push(`...dan ${summary.rows.length - 15} transaksi lainnya.`);
      }
    }

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert('Gagal menyalin teks.');
    }
  };

  return (
    <>
      {/* Tombol Pemicu (Yang tampil di halaman FinanceTab) */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        style={{
          backgroundColor: '#047857',
          color: '#FFFFFF',
          border: 'none',
          borderRadius: '10px',
          padding: '10px 16px',
          fontSize: '13px',
          fontWeight: '700',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          cursor: 'pointer',
          boxShadow: '0 2px 6px rgba(4,120,87,0.2)',
        }}
      >
        <Printer size={16} />
        Preview & Cetak Laporan
      </button>

      {/* Modal Preview (Hanya muncul saat tombol diklik) */}
      {isOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            backgroundColor: 'rgba(15, 23, 42, 0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
          onClick={() => setIsOpen(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: '18px',
              padding: '20px',
              width: '100%',
              maxWidth: '640px',
              maxHeight: '92vh',
              overflowY: 'auto',
              boxShadow: '0 20px 50px rgba(0,0,0,0.25)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Baris Header Modal & Aksi */}
            <div
              className="no-print"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '14px',
                paddingBottom: '10px',
                borderBottom: '1px solid #E2E8F0',
              }}
            >
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '800', color: '#0F172A' }}>
                Preview Laporan Kas
              </h3>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                style={{
                  backgroundColor: '#F1F5F9',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '6px',
                  cursor: 'pointer',
                  color: '#475569',
                  display: 'flex',
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Kontrol Periode & Tombol Aksi */}
            <div
              className="no-print"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                marginBottom: '14px',
              }}
            >
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {[
                  { id: 'daily', label: 'Harian' },
                  { id: 'weekly', label: 'Mingguan' },
                  { id: 'monthly', label: 'Bulanan' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPeriod(tab.id)}
                    style={{
                      padding: '7px 14px',
                      borderRadius: '999px',
                      border: period === tab.id ? '1.5px solid #047857' : '1px solid #CBD5E1',
                      backgroundColor: period === tab.id ? '#ECFDF5' : '#FFFFFF',
                      color: period === tab.id ? '#047857' : '#475569',
                      fontSize: '12px',
                      fontWeight: '700',
                      cursor: 'pointer',
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  style={{
                    padding: '6px 10px',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '12px',
                    color: '#0F172A',
                    backgroundColor: '#F8FAFC',
                  }}
                />
                <button
                  type="button"
                  onClick={handleCopyWa}
                  style={{
                    backgroundColor: copied ? '#059669' : '#0F172A',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '7px 12px',
                    fontSize: '12px',
                    fontWeight: '700',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                  }}
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? 'Tersalin!' : 'Salin Teks WA'}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{
                    backgroundColor: '#047857',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '7px 12px',
                    fontSize: '12px',
                    fontWeight: '700',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                  }}
                >
                  <Printer size={14} />
                  Cetak / PDF
                </button>
              </div>
            </div>

            {/* KARTU PREVIEW SIAP SCREENSHOT & PRINT */}
            <div
              id="finance-print-area"
              style={{
                background: 'linear-gradient(155deg, #064E3B 0%, #042F2E 100%)',
                color: '#FFFFFF',
                borderRadius: '18px',
                padding: '20px',
                boxShadow: '0 8px 24px rgba(6,78,59,0.22)',
                WebkitPrintColorAdjust: 'exact',
                printColorAdjust: 'exact',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                {settings.logo_url && (
                  <img
                    src={settings.logo_url}
                    alt="Logo"
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '10px',
                      objectFit: 'contain',
                      backgroundColor: '#FFFFFF',
                      padding: '3px',
                    }}
                  />
                )}
                <div>
                  <p
                    style={{
                      margin: 0,
                      fontSize: '11px',
                      fontWeight: '700',
                      color: '#FDE68A',
                      textTransform: 'uppercase',
                      letterSpacing: '0.8px',
                    }}
                  >
                    Laporan Kas {period === 'daily' ? 'Harian' : period === 'weekly' ? 'Mingguan' : 'Bulanan'}
                  </p>
                  <h4 style={{ margin: '2px 0 0', fontSize: '17px', fontWeight: '800' }}>
                    {settings.name || 'Masjid Ibnul Qoyyim'}
                  </h4>
                  <p
                    style={{
                      margin: '2px 0 0',
                      fontSize: '11px',
                      color: '#CBD5E1',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <Calendar size={12} /> {summary.label}
                  </p>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '14px' }}>
                <div
                  style={{
                    backgroundColor: 'rgba(16,185,129,0.18)',
                    border: '1px solid rgba(110,231,183,0.3)',
                    borderRadius: '12px',
                    padding: '10px',
                  }}
                >
                  <p
                    style={{
                      margin: 0,
                      fontSize: '10px',
                      color: '#6EE7B7',
                      fontWeight: '700',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '3px',
                    }}
                  >
                    <ArrowDownLeft size={12} /> MASUK
                  </p>
                  <p style={{ margin: '4px 0 0', fontSize: '13px', fontWeight: '800', fontFamily: '"JetBrains Mono", monospace' }}>
                    {formatRupiah(summary.totalIn)}
                  </p>
                </div>

                <div
                  style={{
                    backgroundColor: 'rgba(244,63,94,0.18)',
                    border: '1px solid rgba(253,164,175,0.3)',
                    borderRadius: '12px',
                    padding: '10px',
                  }}
                >
                  <p
                    style={{
                      margin: 0,
                      fontSize: '10px',
                      color: '#FDA4AF',
                      fontWeight: '700',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '3px',
                    }}
                  >
                    <ArrowUpRight size={12} /> KELUAR
                  </p>
                  <p style={{ margin: '4px 0 0', fontSize: '13px', fontWeight: '800', fontFamily: '"JetBrains Mono", monospace' }}>
                    {formatRupiah(summary.totalOut)}
                  </p>
                </div>

                <div
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.12)',
                    border: '1px solid rgba(253,230,138,0.4)',
                    borderRadius: '12px',
                    padding: '10px',
                  }}
                >
                  <p
                    style={{
                      margin: 0,
                      fontSize: '10px',
                      color: '#FDE68A',
                      fontWeight: '700',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '3px',
                    }}
                  >
                    <Wallet size={12} /> SALDO
                  </p>
                  <p
                    style={{
                      margin: '4px 0 0',
                      fontSize: '13px',
                      fontWeight: '800',
                      color: '#FDE68A',
                      fontFamily: '"JetBrains Mono", monospace',
                    }}
                  >
                    {formatRupiah(summary.allBalance)}
                  </p>
                </div>
              </div>

              <div style={{ backgroundColor: 'rgba(0,0,0,0.22)', borderRadius: '12px', padding: '10px 12px' }}>
                <p style={{ margin: '0 0 6px', fontSize: '10px', fontWeight: '700', color: '#CBD5E1', textTransform: 'uppercase' }}>
                  Rincian Transaksi ({summary.rows.length})
                </p>
                {summary.rows.length === 0 ? (
                  <p style={{ margin: 0, fontSize: '12px', color: '#94A3B8' }}>Belum ada transaksi pada periode ini.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {summary.rows.slice(0, 8).map((tx, idx) => (
                      <div
                        key={tx.id || idx}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '8px',
                          fontSize: '12px',
                          borderBottom:
                            idx < Math.min(summary.rows.length, 8) - 1 ? '1px solid rgba(255,255,255,0.08)' : 'none',
                          paddingBottom: idx < Math.min(summary.rows.length, 8) - 1 ? '6px' : 0,
                        }}
                      >
                        <span style={{ color: '#F8FAFC', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {tx.description}
                        </span>
                        <span
                          style={{
                            fontWeight: '800',
                            fontFamily: '"JetBrains Mono", monospace',
                            whiteSpace: 'nowrap',
                            color: tx.type === 'in' ? '#6EE7B7' : '#FDA4AF',
                          }}
                        >
                          {tx.type === 'in' ? '+' : '-'}
                          {formatRupiah(tx.amount)}
                        </span>
                      </div>
                    ))}
                    {summary.rows.length > 8 && (
                      <p style={{ margin: '2px 0 0', fontSize: '11px', color: '#CBD5E1', textAlign: 'center' }}>
                        +{summary.rows.length - 8} transaksi lainnya
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}