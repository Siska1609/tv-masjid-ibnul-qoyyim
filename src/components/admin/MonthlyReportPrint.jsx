import { useEffect, useMemo, useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { Printer, Calendar, Save, Check, Download, Copy } from 'lucide-react';
import { formatRupiah } from '../../lib/storage';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

function extractDateKey(tx) {
  const raw = String(tx?.date || tx?.transaction_date || tx?.created_at || '').trim();
  if (!raw) return '';
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) return `${match[1]}-${match[2]}-${match[3]}`;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseTxDate(tx) {
  const key = extractDateKey(tx);
  if (key) {
    const d = new Date(`${key}T12:00:00`);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const raw = tx?.date || tx?.transaction_date || tx?.created_at;
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatIndoDate(dateStr) {
  if (!dateStr) return '-';
  const match = String(dateStr).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  const d = match
    ? new Date(`${match[1]}-${match[2]}-${match[3]}T12:00:00`)
    : new Date(dateStr);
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

export default function MonthlyReportPrint({ transactions = [], settings = {} }) {
  const now = new Date();
  const [period, setPeriod] = useState('monthly'); // 'daily' | 'weekly' | 'monthly'
  const [selectedDate, setSelectedDate] = useState(() => now.toISOString().slice(0, 10));
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [ketuaDkm, setKetuaDkm] = useState(settings.ketua_dkm || '');
  const [bendahara, setBendahara] = useState(settings.bendahara || '');
  const [savingNames, setSavingNames] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const hiddenCaptureRef = useRef(null);

  useEffect(() => {
    setKetuaDkm(settings.ketua_dkm || '');
    setBendahara(settings.bendahara || '');
  }, [settings.ketua_dkm, settings.bendahara]);

  const handleSaveNames = async () => {
    setSavingNames(true);
    setSavedOk(false);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase
          .from('masjid_settings')
          .update({
            ketua_dkm: ketuaDkm.trim(),
            bendahara: bendahara.trim(),
            updated_at: new Date().toISOString(),
          })
          .eq('id', 1);

        if (error) {
          alert(`Gagal menyimpan ke Supabase: ${error.message}`);
          return;
        }
      }
      setSavedOk(true);
      setTimeout(() => setSavedOk(false), 2500);
    } catch {
      alert('Gagal terhubung ke server Supabase.');
    } finally {
      setSavingNames(false);
    }
  };

  const report = useMemo(() => {
    let startDate;
    let endDate;
    let reportTitle = 'Laporan Keuangan Kas Bulanan';
    let periodLabel = '';
    let periodRange = '';

    if (period === 'daily') {
      startDate = new Date(`${selectedDate}T00:00:00`);
      endDate = new Date(`${selectedDate}T23:59:59`);
      reportTitle = 'Laporan Keuangan Kas Harian';
      periodLabel = formatIndoDate(selectedDate);
      periodRange = periodLabel;
    } else if (period === 'weekly') {
      endDate = new Date(`${selectedDate}T23:59:59`);
      startDate = new Date(endDate);
      startDate.setDate(startDate.getDate() - 6);
      startDate.setHours(0, 0, 0, 0);
      const startIso = startDate.toISOString().slice(0, 10);
      reportTitle = 'Laporan Keuangan Kas Mingguan';
      periodLabel = `${formatIndoDate(startIso)} – ${formatIndoDate(selectedDate)}`;
      periodRange = periodLabel;
    } else {
      startDate = new Date(selectedYear, selectedMonth, 1, 0, 0, 0);
      endDate = new Date(selectedYear, selectedMonth + 1, 0, 23, 59, 59);
      reportTitle = 'Laporan Keuangan Kas Bulanan';
      periodLabel = `${MONTH_NAMES[selectedMonth]} ${selectedYear}`;
      periodRange = `1 - ${endDate.getDate()} ${periodLabel}`;
    }

    let openingBalance = 0;
    let totalIn = 0;
    let totalOut = 0;
    const rows = [];

    const withMeta = transactions
      .map((tx, idx) => ({
        tx,
        idx,
        key: extractDateKey(tx),
        dateObj: parseTxDate(tx),
      }))
      .filter((item) => item.dateObj !== null)
      .sort((a, b) => {
        if (a.key !== b.key) return a.key.localeCompare(b.key);
        return a.idx - b.idx;
      });

    withMeta.forEach(({ tx, dateObj }) => {
      const val = Number(tx.amount) || 0;

      if (dateObj < startDate) {
        openingBalance += tx.type === 'in' ? val : -val;
      } else if (dateObj >= startDate && dateObj <= endDate) {
        if (tx.type === 'in') totalIn += val;
        else if (tx.type === 'out') totalOut += val;
        rows.push({ ...tx, _dateObj: dateObj });
      }
    });

    const closingBalance = openingBalance + totalIn - totalOut;

    return {
      reportTitle,
      openingBalance,
      totalIn,
      totalOut,
      closingBalance,
      rows,
      periodLabel,
      periodRange,
    };
  }, [transactions, period, selectedDate, selectedMonth, selectedYear]);

  const mosqueName = settings.name || 'Masjid Ibnul Qoyyim';
  const mosqueAddress = settings.address || 'Timika, Papua Tengah';
  const logoUrl = settings.logo_url || '';
  const printedAt = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const ketuaDisplay = ketuaDkm.trim() || '( ____________________ )';
  const bendaharaDisplay = bendahara.trim() || '( ____________________ )';

  const handleCopyWa = async () => {
    const lines = [
      `*${report.reportTitle.toUpperCase()}*`,
      `*${mosqueName}*`,
      `Periode: ${report.periodRange}`,
      ``,
      `• Saldo Awal: ${formatRupiah(report.openingBalance)}`,
      `• Pemasukan: *${formatRupiah(report.totalIn)}*`,
      `• Pengeluaran: *${formatRupiah(report.totalOut)}*`,
      `• Saldo Akhir: *${formatRupiah(report.closingBalance)}*`,
    ];

    if (report.rows.length > 0) {
      lines.push(``, `*Rincian Transaksi:*`);
      report.rows.slice(0, 15).forEach((tx) => {
        const sign = tx.type === 'in' ? '+' : '-';
        const desc = tx.description || tx.title || tx.note || '-';
        lines.push(`${sign} ${desc} (${formatRupiah(tx.amount)})`);
      });
      if (report.rows.length > 15) {
        lines.push(`...dan ${report.rows.length - 15} transaksi lainnya.`);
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

  const handleDownloadPng = async () => {
    if (!hiddenCaptureRef.current) return;
    setDownloading(true);
    try {
      const canvas = await html2canvas(hiddenCaptureRef.current, {
        scale: 2,
        backgroundColor: '#FFFFFF',
        useCORS: true,
      });
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      const suffix =
        period === 'monthly'
          ? `${MONTH_NAMES[selectedMonth]}-${selectedYear}`
          : selectedDate;
      link.download = `Laporan-Kas-${period}-${suffix}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      alert('Gagal membuat gambar PNG laporan.');
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank', 'width=900,height=700');
    if (!printWindow) {
      alert('Popup diblokir browser. Izinkan popup untuk mencetak laporan.');
      return;
    }

    const tableRowsHtml =
      report.rows.length > 0
        ? report.rows
            .map((tx, idx) => {
              const dateStr = tx._dateObj.toLocaleDateString('id-ID', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              });
              const desc = tx.description || tx.title || tx.note || '-';
              const cat = tx.category || (tx.type === 'in' ? 'Pemasukan' : 'Pengeluaran');
              const inAmount = tx.type === 'in' ? formatRupiah(tx.amount) : '-';
              const outAmount = tx.type === 'out' ? formatRupiah(tx.amount) : '-';

              return `
                <tr>
                  <td style="text-align:center;">${idx + 1}</td>
                  <td style="white-space:nowrap;">${dateStr}</td>
                  <td>${desc}</td>
                  <td>${cat}</td>
                  <td style="text-align:right; white-space:nowrap; color:#047857;">${inAmount}</td>
                  <td style="text-align:right; white-space:nowrap; color:#BE123C;">${outAmount}</td>
                </tr>
              `;
            })
            .join('')
        : `
          <tr>
            <td colspan="6" style="text-align:center; padding:16px; color:#64748B;">
              Tidak ada transaksi pada periode ${report.periodLabel}.
            </td>
          </tr>
        `;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="id">
      <head>
        <meta charset="UTF-8" />
        <title>${report.reportTitle} - ${mosqueName} (${report.periodLabel})</title>
        <style>
          @page { size: A4 portrait; margin: 10mm; }
          * { box-sizing: border-box; }
          body {
            font-family: Arial, Helvetica, sans-serif;
            color: #0F172A;
            margin: 0;
            padding: 6mm 8mm;
            font-size: 11px;
            line-height: 1.25;
            background: #FFFFFF;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .header {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 14px;
            border-bottom: 2.5px double #0F172A;
            padding-bottom: 8px;
            margin-bottom: 10px;
            text-align: center;
          }
          .logo { width: 56px; height: 56px; object-fit: contain; flex-shrink: 0; }
          .header-text { text-align: center; }
          .header-text h1 { margin: 0; font-size: 19px; text-transform: uppercase; letter-spacing: 0.5px; }
          .header-text p { margin: 2px 0 0; font-size: 11px; color: #475569; }
          .title-box { text-align: center; margin-bottom: 10px; }
          .title-box h2 { margin: 0; font-size: 13px; text-transform: uppercase; text-decoration: underline; }
          .title-box p { margin: 2px 0 0; font-size: 11px; color: #334155; }
          .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 10px; }
          .summary-card { border: 1px solid #CBD5E1; border-radius: 5px; padding: 5px 8px; background: #F8FAFC; }
          .summary-card .label { font-size: 9px; font-weight: bold; color: #475569; text-transform: uppercase; }
          .summary-card .value { margin-top: 2px; font-size: 12px; font-weight: bold; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
          th, td { border: 1px solid #94A3B8; padding: 3px 5px; font-size: 10px; line-height: 1.2; vertical-align: middle; }
          th { background-color: #E2E8F0; text-transform: uppercase; font-size: 9px; letter-spacing: 0.2px; padding: 4px 5px; }
          tfoot td { font-weight: bold; background: #F1F5F9; padding: 4px 5px; }
          .signatures { display: flex; justify-content: space-between; margin-top: 24px; page-break-inside: avoid; }
          .sig-box { width: 220px; text-align: center; font-size: 11px; }
          .sig-space { height: 52px; }
          .sig-name { font-weight: bold; border-top: 1px solid #0F172A; padding-top: 3px; display: inline-block; min-width: 170px; }
        </style>
      </head>
      <body>
        <div class="header">
          ${logoUrl ? `<img src="${logoUrl}" class="logo" alt="Logo" />` : ''}
          <div class="header-text">
            <h1>${mosqueName}</h1>
            <p>${mosqueAddress}</p>
          </div>
        </div>

        <div class="title-box">
          <h2>${report.reportTitle}</h2>
          <p>Periode: ${report.periodRange}</p>
        </div>

        <div class="summary-grid">
          <div class="summary-card">
            <div class="label">Saldo Awal</div>
            <div class="value">${formatRupiah(report.openingBalance)}</div>
          </div>
          <div class="summary-card">
            <div class="label">Total Pemasukan</div>
            <div class="value" style="color:#047857;">${formatRupiah(report.totalIn)}</div>
          </div>
          <div class="summary-card">
            <div class="label">Total Pengeluaran</div>
            <div class="value" style="color:#BE123C;">${formatRupiah(report.totalOut)}</div>
          </div>
          <div class="summary-card" style="background:#ECFDF5; border-color:#6EE7B7;">
            <div class="label">Saldo Akhir</div>
            <div class="value" style="color:#065F46;">${formatRupiah(report.closingBalance)}</div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th style="width:28px;">No</th>
              <th style="width:76px;">Tanggal</th>
              <th>Keterangan</th>
              <th style="width:96px;">Kategori</th>
              <th style="width:96px;">Pemasukan</th>
              <th style="width:96px;">Pengeluaran</th>
            </tr>
          </thead>
          <tbody>
            ${tableRowsHtml}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="4" style="text-align:right;">TOTAL PERIODE ${report.periodLabel.toUpperCase()}</td>
              <td style="text-align:right; color:#047857;">${formatRupiah(report.totalIn)}</td>
              <td style="text-align:right; color:#BE123C;">${formatRupiah(report.totalOut)}</td>
            </tr>
          </tfoot>
        </table>

        <div class="signatures">
          <div class="sig-box">
            <p style="margin:0;">Mengetahui,<br/><strong>Ketua DKM</strong></p>
            <div class="sig-space"></div>
            <span class="sig-name">${ketuaDisplay}</span>
          </div>
          <div class="sig-box">
            <p style="margin:0;">Timika, ${printedAt}<br/><strong>Bendahara Masjid</strong></p>
            <div class="sig-space"></div>
            <span class="sig-name">${bendaharaDisplay}</span>
          </div>
        </div>
      </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 300);
  };

  const yearOptions = Array.from({ length: 5 }, (_, i) => now.getFullYear() - 2 + i);

  const inputStyle = {
    padding: '8px 12px',
    borderRadius: '10px',
    border: '1px solid #CBD5E1',
    fontSize: '13px',
    backgroundColor: '#F8FAFC',
    color: '#0F172A',
  };

  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        border: '1px solid #E2E8F0',
        borderRadius: '16px',
        padding: '18px 22px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: '800', color: '#0F172A', marginRight: '4px' }}>
            <Calendar size={18} color="#059669" /> Laporan Kas:
          </div>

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
                padding: '6px 14px',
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

          {period === 'monthly' ? (
            <>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                style={{ ...inputStyle, fontWeight: '600' }}
              >
                {MONTH_NAMES.map((m, idx) => (
                  <option key={m} value={idx}>{m}</option>
                ))}
              </select>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                style={{ ...inputStyle, fontWeight: '600' }}
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </>
          ) : (
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              style={{ ...inputStyle, fontWeight: '600' }}
            />
          )}

          <span style={{ fontSize: '12px', color: '#64748B', fontWeight: '600' }}>
            ({report.rows.length} transaksi)
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <button
            type="button"
            onClick={handleCopyWa}
            style={{
              backgroundColor: copied ? '#059669' : '#0F172A',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '10px',
              padding: '9px 14px',
              fontSize: '13px',
              fontWeight: '700',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
            }}
          >
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? 'Tersalin!' : 'Salin Teks WA'}
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={downloading}
            style={{
              backgroundColor: '#0284C7',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '10px',
              padding: '9px 14px',
              fontSize: '13px',
              fontWeight: '700',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: downloading ? 'wait' : 'pointer',
              opacity: downloading ? 0.7 : 1,
            }}
          >
            <Download size={15} />
            {downloading ? 'Memproses...' : 'Simpan PNG'}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            style={{
              backgroundColor: '#047857',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '10px',
              padding: '9px 16px',
              fontSize: '13px',
              fontWeight: '700',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
              boxShadow: '0 4px 10px rgba(4,120,87,0.2)',
            }}
          >
            <Printer size={15} /> Cetak / PDF
          </button>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '12px',
          paddingTop: '12px',
          borderTop: '1px solid #F1F5F9',
          alignItems: 'end',
        }}
      >
        <div>
          <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
            Nama Ketua DKM (untuk tanda tangan)
          </label>
          <input
            type="text"
            value={ketuaDkm}
            onChange={(e) => setKetuaDkm(e.target.value)}
            placeholder="Kosongkan jika ingin tulis tangan"
            style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }}
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
            Nama Bendahara Masjid (untuk tanda tangan)
          </label>
          <input
            type="text"
            value={bendahara}
            onChange={(e) => setBendahara(e.target.value)}
            placeholder="Kosongkan jika ingin tulis tangan"
            style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }}
          />
        </div>
        <div>
          <button
            type="button"
            onClick={handleSaveNames}
            disabled={savingNames}
            style={{
              backgroundColor: savedOk ? '#059669' : '#0F172A',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '10px',
              padding: '9px 16px',
              fontSize: '13px',
              fontWeight: '700',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: savingNames ? 'not-allowed' : 'pointer',
              opacity: savingNames ? 0.7 : 1,
              width: '100%',
              justifyContent: 'center',
            }}
          >
            {savedOk ? <Check size={15} /> : <Save size={15} />}
            {savingNames ? 'Menyimpan...' : savedOk ? 'Tersimpan!' : 'Simpan Nama ke Database'}
          </button>
        </div>
      </div>

      <div style={{ position: 'fixed', left: '-9999px', top: 0, pointerEvents: 'none' }} aria-hidden="true">
        <div
          ref={hiddenCaptureRef}
          style={{
            width: '794px',
            backgroundColor: '#FFFFFF',
            color: '#0F172A',
            padding: '32px 36px',
            fontFamily: 'Arial, Helvetica, sans-serif',
            fontSize: '11px',
            lineHeight: 1.3,
            boxSizing: 'border-box',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '14px', borderBottom: '3px double #0F172A', paddingBottom: '10px', marginBottom: '12px' }}>
            {logoUrl && <img src={logoUrl} alt="Logo" style={{ width: '56px', height: '56px', objectFit: 'contain' }} crossOrigin="anonymous" />}
            <div style={{ textAlign: 'center' }}>
              <h1 style={{ margin: 0, fontSize: '20px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{mosqueName}</h1>
              <p style={{ margin: '2px 0 0', fontSize: '11px', color: '#475569' }}>{mosqueAddress}</p>
            </div>
          </div>

          <div style={{ textAlign: 'center', marginBottom: '12px' }}>
            <h2 style={{ margin: 0, fontSize: '14px', textTransform: 'uppercase', textDecoration: 'underline' }}>{report.reportTitle}</h2>
            <p style={{ margin: '2px 0 0', fontSize: '11px', color: '#334155' }}>Periode: {report.periodRange}</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', marginBottom: '12px' }}>
            <div style={{ border: '1px solid #CBD5E1', borderRadius: '5px', padding: '6px 10px', backgroundColor: '#F8FAFC' }}>
              <div style={{ fontSize: '9px', fontWeight: 'bold', color: '#475569' }}>SALDO AWAL</div>
              <div style={{ marginTop: '2px', fontSize: '13px', fontWeight: 'bold' }}>{formatRupiah(report.openingBalance)}</div>
            </div>
            <div style={{ border: '1px solid #CBD5E1', borderRadius: '5px', padding: '6px 10px', backgroundColor: '#F8FAFC' }}>
              <div style={{ fontSize: '9px', fontWeight: 'bold', color: '#475569' }}>TOTAL PEMASUKAN</div>
              <div style={{ marginTop: '2px', fontSize: '13px', fontWeight: 'bold', color: '#047857' }}>{formatRupiah(report.totalIn)}</div>
            </div>
            <div style={{ border: '1px solid #CBD5E1', borderRadius: '5px', padding: '6px 10px', backgroundColor: '#F8FAFC' }}>
              <div style={{ fontSize: '9px', fontWeight: 'bold', color: '#475569' }}>TOTAL PENGELUARAN</div>
              <div style={{ marginTop: '2px', fontSize: '13px', fontWeight: 'bold', color: '#BE123C' }}>{formatRupiah(report.totalOut)}</div>
            </div>
            <div style={{ border: '1px solid #6EE7B7', borderRadius: '5px', padding: '6px 10px', backgroundColor: '#ECFDF5' }}>
              <div style={{ fontSize: '9px', fontWeight: 'bold', color: '#475569' }}>SALDO AKHIR</div>
              <div style={{ marginTop: '2px', fontSize: '13px', fontWeight: 'bold', color: '#065F46' }}>{formatRupiah(report.closingBalance)}</div>
            </div>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '12px' }}>
            <thead>
              <tr style={{ backgroundColor: '#E2E8F0' }}>
                <th style={{ border: '1px solid #94A3B8', padding: '5px', width: '30px', fontSize: '9px' }}>NO</th>
                <th style={{ border: '1px solid #94A3B8', padding: '5px', width: '80px', fontSize: '9px' }}>TANGGAL</th>
                <th style={{ border: '1px solid #94A3B8', padding: '5px', fontSize: '9px', textAlign: 'left' }}>KETERANGAN</th>
                <th style={{ border: '1px solid #94A3B8', padding: '5px', width: '96px', fontSize: '9px' }}>KATEGORI</th>
                <th style={{ border: '1px solid #94A3B8', padding: '5px', width: '96px', fontSize: '9px', textAlign: 'right' }}>PEMASUKAN</th>
                <th style={{ border: '1px solid #94A3B8', padding: '5px', width: '96px', fontSize: '9px', textAlign: 'right' }}>PENGELUARAN</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.length > 0 ? (
                report.rows.map((tx, idx) => (
                  <tr key={tx.id || idx}>
                    <td style={{ border: '1px solid #94A3B8', padding: '4px 5px', textAlign: 'center', fontSize: '10px' }}>{idx + 1}</td>
                    <td style={{ border: '1px solid #94A3B8', padding: '4px 5px', whiteSpace: 'nowrap', fontSize: '10px' }}>
                      {tx._dateObj.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td style={{ border: '1px solid #94A3B8', padding: '4px 5px', fontSize: '10px' }}>{tx.description || tx.title || tx.note || '-'}</td>
                    <td style={{ border: '1px solid #94A3B8', padding: '4px 5px', fontSize: '10px' }}>{tx.category || (tx.type === 'in' ? 'Pemasukan' : 'Pengeluaran')}</td>
                    <td style={{ border: '1px solid #94A3B8', padding: '4px 5px', textAlign: 'right', whiteSpace: 'nowrap', color: '#047857', fontSize: '10px' }}>
                      {tx.type === 'in' ? formatRupiah(tx.amount) : '-'}
                    </td>
                    <td style={{ border: '1px solid #94A3B8', padding: '4px 5px', textAlign: 'right', whiteSpace: 'nowrap', color: '#BE123C', fontSize: '10px' }}>
                      {tx.type === 'out' ? formatRupiah(tx.amount) : '-'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} style={{ border: '1px solid #94A3B8', padding: '14px', textAlign: 'center', color: '#64748B' }}>
                    Tidak ada transaksi pada periode {report.periodLabel}.
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr style={{ backgroundColor: '#F1F5F9', fontWeight: 'bold' }}>
                <td colSpan={4} style={{ border: '1px solid #94A3B8', padding: '5px', textAlign: 'right', fontSize: '10px' }}>
                  TOTAL PERIODE {report.periodLabel.toUpperCase()}
                </td>
                <td style={{ border: '1px solid #94A3B8', padding: '5px', textAlign: 'right', color: '#047857', fontSize: '10px' }}>{formatRupiah(report.totalIn)}</td>
                <td style={{ border: '1px solid #94A3B8', padding: '5px', textAlign: 'right', color: '#BE123C', fontSize: '10px' }}>{formatRupiah(report.totalOut)}</td>
              </tr>
            </tfoot>
          </table>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '24px' }}>
            <div style={{ width: '220px', textAlign: 'center', fontSize: '11px' }}>
              <p style={{ margin: 0 }}>Mengetahui,<br /><strong>Ketua DKM</strong></p>
              <div style={{ height: '52px' }} />
              <span style={{ fontWeight: 'bold', borderTop: '1px solid #0F172A', paddingTop: '3px', display: 'inline-block', minWidth: '170px' }}>
                {ketuaDisplay}
              </span>
            </div>
            <div style={{ width: '220px', textAlign: 'center', fontSize: '11px' }}>
              <p style={{ margin: 0 }}>Timika, {printedAt}<br /><strong>Bendahara Masjid</strong></p>
              <div style={{ height: '52px' }} />
              <span style={{ fontWeight: 'bold', borderTop: '1px solid #0F172A', paddingTop: '3px', display: 'inline-block', minWidth: '170px' }}>
                {bendaharaDisplay}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}