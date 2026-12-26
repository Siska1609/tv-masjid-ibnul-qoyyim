import { useMemo, useState } from 'react';
import html2canvas from 'html2canvas';
import { Calendar, Copy, Check, Printer, X, Download } from 'lucide-react';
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

function formatShortDate(rawDate) {
  if (!rawDate) return '-';
  const d = new Date(rawDate);
  if (Number.isNaN(d.getTime())) return String(rawDate);
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
}

export default function FinancePreviewCard({ transactions = [], settings = {} }) {
  const [isOpen, setIsOpen] = useState(false);
  const [period, setPeriod] = useState('daily'); // 'daily' | 'weekly' | 'monthly'
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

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

    return { label, totalIn, totalOut, allBalance: allIn - allOut, rows };
  }, [transactions, period, selectedDate]);

  const titleText =
    period === 'daily'
      ? 'LAPORAN KAS HARIAN'
      : period === 'weekly'
      ? 'LAPORAN KAS MINGGUAN'
      : 'LAPORAN KAS BULANAN';

  const handleCopyWa = async () => {
    const mosqueName = settings.name || 'Masjid Ibnul Qoyyim';
    const lines = [
      `*${titleText}*`,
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

  const handleDownloadImage = async () => {
    const el = document.getElementById('finance-print-area');
    if (!el) return;

    setDownloading(true);
    try {
      const canvas = await html2canvas(el, {
        scale: 2,
        backgroundColor: '#FFFFFF',
        useCORS: true,
      });

      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `Laporan-Kas-${period}-${selectedDate}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      alert('Gagal membuat gambar laporan.');
    } finally {
      setDownloading(false);
    }
  };

  const handlePrintReport = () => {
    const printEl = document.getElementById('finance-print-area');
    if (!printEl) return;

    const printWindow = window.open('', '_blank', 'width=800,height=900');
    if (!printWindow) {
      alert('Popup diblokir browser. Izinkan popup untuk mencetak laporan.');
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="id">
      <head>
        <meta charset="UTF-8" />
        <title>${titleText} - ${settings.name || 'Masjid Ibnul Qoyyim'}</title>
        <style>
          @page { size: A4 portrait; margin: 0mm; }
          * { box-sizing: border-box; }
          body {
            font-family: system-ui, -apple-system, Arial, sans-serif;
            color: #0F172A;
            margin: 0;
            padding: 12mm 14mm;
            background: #FFFFFF;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          #finance-print-area {
            border: none !important;
            padding: 0 !important;
          }
        </style>
      </head>
      <body>
        ${printEl.outerHTML}
      </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 300);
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

      {/* Modal Preview */}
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
            padding: '12px',
          }}
          onClick={() => setIsOpen(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: '16px',
              padding: '16px',
              width: '100%',
              maxWidth: '520px',
              maxHeight: '92vh',
              overflowY: 'auto',
              boxShadow: '0 20px 50px rgba(0,0,0,0.25)',
              boxSizing: 'border-box',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Baris Header Modal */}
            <div
              className="no-print"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '12px',
                paddingBottom: '10px',
                borderBottom: '1px solid #E2E8F0',
              }}
            >
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '800', color: '#0F172A' }}>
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
                flexDirection: 'column',
                gap: '8px',
                marginBottom: '14px',
              }}
            >
              <div style={{ display: 'flex', gap: '6px' }}>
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
                      flex: 1,
                      padding: '7px 10px',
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

              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  style={{
                    flex: '1 1 130px',
                    padding: '6px 10px',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '12px',
                    color: '#0F172A',
                    backgroundColor: '#F8FAFC',
                    boxSizing: 'border-box',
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
                    gap: '5px',
                    cursor: 'pointer',
                  }}
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? 'Tersalin!' : 'Salin WA'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadImage}
                  disabled={downloading}
                  style={{
                    backgroundColor: '#0284C7',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '7px 12px',
                    fontSize: '12px',
                    fontWeight: '700',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    cursor: downloading ? 'wait' : 'pointer',
                    opacity: downloading ? 0.7 : 1,
                  }}
                >
                  <Download size={14} />
                  {downloading ? 'Memproses...' : 'Simpan PNG'}
                </button>
                <button
                  type="button"
                  onClick={handlePrintReport}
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
                    gap: '5px',
                    cursor: 'pointer',
                  }}
                >
                  <Printer size={14} />
                  Cetak / PDF
                </button>
              </div>
            </div>

            {/* AREA LAPORAN BERSIH SEPERTI DOKUMEN PDF */}
            <div
              id="finance-print-area"
              style={{
                backgroundColor: '#FFFFFF',
                color: '#0F172A',
                border: '1.5px solid #CBD5E1',
                borderRadius: '10px',
                padding: '16px',
                width: '100%',
                boxSizing: 'border-box',
              }}
            >
              {/* Kop Surat */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  borderBottom: '2px double #0F172A',
                  paddingBottom: '10px',
                  marginBottom: '12px',
                }}
              >
                {settings.logo_url && (
                  <img
                    src={settings.logo_url}
                    alt="Logo"
                    style={{
                      width: '40px',
                      height: '40px',
                      objectFit: 'contain',
                      flexShrink: 0,
                    }}
                  />
                )}
                <div style={{ minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: '10px', fontWeight: '800', color: '#047857', letterSpacing: '0.5px' }}>
                    {titleText}
                  </p>
                  <h4 style={{ margin: '1px 0 0', fontSize: '15px', fontWeight: '800', color: '#0F172A', lineHeight: 1.2 }}>
                    {settings.name || 'Masjid Ibnul Qoyyim'}
                  </h4>
                  <p style={{ margin: '2px 0 0', fontSize: '11px', color: '#475569', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Calendar size={11} /> {summary.label}
                  </p>
                </div>
              </div>

              {/* Ringkasan Saldo */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  borderRadius: '8px',
                  padding: '10px 12px',
                  marginBottom: '12px',
                  fontSize: '12px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#475569', fontWeight: '600' }}>Total Pemasukan</span>
                  <span style={{ color: '#047857', fontWeight: '800', fontFamily: '"JetBrains Mono", monospace' }}>
                    +{formatRupiah(summary.totalIn)}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#475569', fontWeight: '600' }}>Total Pengeluaran</span>
                  <span style={{ color: '#BE123C', fontWeight: '800', fontFamily: '"JetBrains Mono", monospace' }}>
                    -{formatRupiah(summary.totalOut)}
                  </span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    borderTop: '1px dashed #CBD5E1',
                    paddingTop: '6px',
                    marginTop: '2px',
                  }}
                >
                  <span style={{ color: '#0F172A', fontWeight: '800' }}>TOTAL SALDO KAS</span>
                  <span style={{ color: '#065F46', fontWeight: '800', fontSize: '14px', fontFamily: '"JetBrains Mono", monospace' }}>
                    {formatRupiah(summary.allBalance)}
                  </span>
                </div>
              </div>

              {/* Tabel Rincian Transaksi */}
              <p style={{ margin: '0 0 6px', fontSize: '11px', fontWeight: '800', color: '#334155', textTransform: 'uppercase' }}>
                Rincian Transaksi ({summary.rows.length})
              </p>

              {summary.rows.length === 0 ? (
                <p style={{ margin: 0, fontSize: '12px', color: '#64748B', textAlign: 'center', padding: '12px 0' }}>
                  Belum ada transaksi pada periode ini.
                </p>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', tableLayout: 'fixed' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#E2E8F0', color: '#0F172A', textAlign: 'left' }}>
                      <th style={{ padding: '6px', border: '1px solid #CBD5E1', width: '48px' }}>Tgl</th>
                      <th style={{ padding: '6px', border: '1px solid #CBD5E1' }}>Keterangan</th>
                      <th style={{ padding: '6px', border: '1px solid #CBD5E1', textAlign: 'right', width: '92px' }}>Nominal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.rows.map((tx, idx) => (
                      <tr key={tx.id || idx}>
                        <td style={{ padding: '6px', border: '1px solid #CBD5E1', color: '#475569', whiteSpace: 'nowrap' }}>
                          {formatShortDate(tx.date || tx.created_at)}
                        </td>
                        <td style={{ padding: '6px', border: '1px solid #CBD5E1', color: '#0F172A', wordBreak: 'break-word' }}>
                          {tx.description}
                        </td>
                        <td
                          style={{
                            padding: '6px',
                            border: '1px solid #CBD5E1',
                            textAlign: 'right',
                            fontWeight: '700',
                            fontFamily: '"JetBrains Mono", monospace',
                            whiteSpace: 'nowrap',
                            color: tx.type === 'in' ? '#047857' : '#BE123C',
                          }}
                        >
                          {tx.type === 'in' ? '+' : '-'}
                          {formatRupiah(tx.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}