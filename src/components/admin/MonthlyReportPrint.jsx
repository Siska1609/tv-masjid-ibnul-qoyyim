import { useEffect, useMemo, useState } from 'react';
import { Printer, Calendar, Save, Check } from 'lucide-react';
import { formatRupiah } from '../../lib/storage';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export default function MonthlyReportPrint({ transactions = [], settings = {} }) {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [ketuaDkm, setKetuaDkm] = useState(settings.ketua_dkm || '');
  const [bendahara, setBendahara] = useState(settings.bendahara || '');
  const [savingNames, setSavingNames] = useState(false);
  const [savedOk, setSavedOk] = useState(false);

  // Sinkronkan otomatis saat data settings dari Supabase selesai dimuat / berubah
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
    const startOfMonth = new Date(selectedYear, selectedMonth, 1, 0, 0, 0);
    const endOfMonth = new Date(selectedYear, selectedMonth + 1, 0, 23, 59, 59);

    let openingBalance = 0;
    let totalIn = 0;
    let totalOut = 0;
    const rows = [];

    const sorted = [...transactions].sort((a, b) => {
      const da = new Date(a.date || a.created_at || 0).getTime();
      const db = new Date(b.date || b.created_at || 0).getTime();
      return da - db;
    });

    sorted.forEach((tx) => {
      const val = Number(tx.amount) || 0;
      const rawDate = tx.date || tx.created_at;
      const d = rawDate ? new Date(rawDate) : null;

      if (!d || isNaN(d)) return;

      if (d < startOfMonth) {
        openingBalance += tx.type === 'in' ? val : -val;
      } else if (d >= startOfMonth && d <= endOfMonth) {
        if (tx.type === 'in') totalIn += val;
        else if (tx.type === 'out') totalOut += val;
        rows.push({ ...tx, _dateObj: d });
      }
    });

    const closingBalance = openingBalance + totalIn - totalOut;
    const periodLabel = `${MONTH_NAMES[selectedMonth]} ${selectedYear}`;
    const lastDay = endOfMonth.getDate();

    return {
      openingBalance,
      totalIn,
      totalOut,
      closingBalance,
      rows,
      periodLabel,
      periodRange: `1 - ${lastDay} ${periodLabel}`,
    };
  }, [transactions, selectedMonth, selectedYear]);

  const handlePrint = () => {
    const printWindow = window.open('', '_blank', 'width=900,height=700');
    if (!printWindow) {
      alert('Popup diblokir browser. Izinkan popup untuk mencetak laporan.');
      return;
    }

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
        <title>Laporan Kas Bulanan - ${mosqueName} (${report.periodLabel})</title>
        <style>
          @page { size: A4 portrait; margin: 10mm; }
          * { box-sizing: border-box; }
          body {
            font-family: Arial, Helvetica, sans-serif;
            color: #0F172A;
            margin: 0;
            padding: 0;
            font-size: 11px;
            line-height: 1.25;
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
          .logo {
            width: 56px;
            height: 56px;
            object-fit: contain;
            flex-shrink: 0;
          }
          .header-text {
            text-align: center;
          }
          .header-text h1 {
            margin: 0;
            font-size: 19px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          .header-text p {
            margin: 2px 0 0;
            font-size: 11px;
            color: #475569;
          }
          .title-box {
            text-align: center;
            margin-bottom: 10px;
          }
          .title-box h2 {
            margin: 0;
            font-size: 13px;
            text-transform: uppercase;
            text-decoration: underline;
          }
          .title-box p {
            margin: 2px 0 0;
            font-size: 11px;
            color: #334155;
          }
          .summary-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 6px;
            margin-bottom: 10px;
          }
          .summary-card {
            border: 1px solid #CBD5E1;
            border-radius: 5px;
            padding: 5px 8px;
            background: #F8FAFC;
          }
          .summary-card .label {
            font-size: 9px;
            font-weight: bold;
            color: #475569;
            text-transform: uppercase;
          }
          .summary-card .value {
            margin-top: 2px;
            font-size: 12px;
            font-weight: bold;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 10px;
          }
          th, td {
            border: 1px solid #94A3B8;
            padding: 3px 5px;
            font-size: 10px;
            line-height: 1.2;
            vertical-align: middle;
          }
          th {
            background-color: #E2E8F0;
            text-transform: uppercase;
            font-size: 9px;
            letter-spacing: 0.2px;
            padding: 4px 5px;
          }
          tfoot td {
            font-weight: bold;
            background: #F1F5F9;
            padding: 4px 5px;
          }
          .signatures {
            display: flex;
            justify-content: space-between;
            margin-top: 24px;
            page-break-inside: avoid;
          }
          .sig-box {
            width: 220px;
            text-align: center;
            font-size: 11px;
          }
          .sig-space {
            height: 52px;
          }
          .sig-name {
            font-weight: bold;
            border-top: 1px solid #0F172A;
            padding-top: 3px;
            display: inline-block;
            min-width: 170px;
          }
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
          <h2>Laporan Keuangan Kas Bulanan</h2>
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
        marginBottom: '18px',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: '800', color: '#0F172A' }}>
            <Calendar size={18} color="#059669" /> Laporan Bulanan:
          </div>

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

          <span style={{ fontSize: '12px', color: '#64748B', fontWeight: '600' }}>
            ({report.rows.length} transaksi)
          </span>
        </div>

        <button
          type="button"
          onClick={handlePrint}
          style={{
            backgroundColor: '#047857',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '10px',
            padding: '10px 18px',
            fontSize: '13px',
            fontWeight: '700',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
            boxShadow: '0 4px 10px rgba(4,120,87,0.2)',
          }}
        >
          <Printer size={16} /> Cetak / Simpan PDF Laporan
        </button>
      </div>

      {/* INPUT NAMA PENANDATANGAN */}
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
    </div>
  );
}