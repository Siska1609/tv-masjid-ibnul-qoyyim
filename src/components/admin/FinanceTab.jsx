import { useMemo, useState } from 'react';
import {
  Wallet,
  PlusCircle,
  Trash2,
  ArrowDownLeft,
  ArrowUpRight,
  Filter,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { calculateBalances, formatRupiah } from '../../lib/storage';
import MonthlyReportPrint from './MonthlyReportPrint';
import FinancePreviewCard from './FinancePreviewCard';

const DEFAULT_CATEGORIES = [
  { id: 'operasional', label: 'Operasional' },
  { id: 'pembangunan', label: 'Pembangunan' },
  { id: 'yatim', label: 'Yatim & Sosial' },
  { id: 'dakwah', label: 'Dakwah & Kajian' },
  { id: 'ramadhan_qurban', label: 'Ramadhan & Qurban' },
  { id: 'zis', label: 'Zakat, Infaq & Sedekah' },
  { id: 'tpq', label: 'TPQ & Pendidikan' },
  { id: 'inventaris', label: 'Inventaris & Aset' },
];

export default function FinanceTab({ transactions = [], settings = {}, onAdd, onDelete }) {
  const [type, setType] = useState('in');
  const [category, setCategory] = useState('operasional');
  const [customCategory, setCustomCategory] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [showHistory, setShowHistory] = useState(true); // ubah ke false jika ingin default tertutup

  const balances = useMemo(() => calculateBalances(transactions), [transactions]);

  // Gabungkan kategori bawaan dengan kategori baru yang pernah dipakai di transaksi
  const allCategories = useMemo(() => {
    const map = new Map(DEFAULT_CATEGORIES.map((c) => [c.id, c.label]));
    transactions.forEach((tx) => {
      if (tx.category && !map.has(tx.category)) {
        const pretty = tx.category
          .replace(/[_-]+/g, ' ')
          .replace(/\b\w/g, (m) => m.toUpperCase());
        map.set(tx.category, pretty);
      }
    });
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [transactions]);

  // Hitung saldo per kategori secara dinamis
  const categoryBalances = useMemo(() => {
    const result = {};
    allCategories.forEach((c) => {
      result[c.id] = 0;
    });
    transactions.forEach((tx) => {
      const key = tx.category || 'operasional';
      const val = Number(tx.amount) || 0;
      if (result[key] === undefined) result[key] = 0;
      result[key] += tx.type === 'in' ? val : -val;
    });
    return result;
  }, [transactions, allCategories]);

  const filteredTransactions = useMemo(() => {
    if (filterCategory === 'all') return transactions;
    return transactions.filter((tx) => tx.category === filterCategory);
  }, [transactions, filterCategory]);

  const getCategoryLabel = (id) => {
    const found = allCategories.find((c) => c.id === id);
    return found ? found.label : id;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!numeric || numeric <= 0 || !description.trim()) return;

    const finalCategory =
      category === '__custom__'
        ? customCategory
            .trim()
            .toLowerCase()
            .replace(/\s+/g, '_')
        : category;

    if (!finalCategory) return;

    onAdd({
      id: `local-${Date.now()}`,
      type,
      category: finalCategory,
      amount: numeric,
      description: description.trim(),
      date,
    });

    setAmount('');
    setDescription('');
    if (category === '__custom__') {
      setCategory(finalCategory);
      setCustomCategory('');
    }
  };

  const cardStyle = {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '16px',
    padding: '20px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
  };

  const inputStyle = {
    width: '100%',
    padding: '10px 14px',
    borderRadius: '10px',
    border: '1px solid #CBD5E1',
    fontSize: '14px',
    backgroundColor: '#FFFFFF',
    color: '#0F172A',
    boxSizing: 'border-box',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* BARIS AKSI CETAK BULANAN & MODAL PREVIEW LAPORAN */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '12px',
        }}
      >
        <MonthlyReportPrint transactions={transactions} settings={settings} />
        <FinancePreviewCard transactions={transactions} settings={settings} />
      </div>

      {/* RINGKASAN SALDO UTAMA */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '16px',
        }}
      >
        <div
          style={{
            background: 'linear-gradient(135deg, #065F46 0%, #047857 100%)',
            color: '#FFFFFF',
            borderRadius: '16px',
            padding: '20px',
            boxShadow: '0 4px 12px rgba(4,120,87,0.2)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: '700', opacity: 0.9 }}>
            <span>TOTAL SALDO KAS</span>
            <Wallet size={18} />
          </div>
          <p style={{ margin: '10px 0 0', fontSize: '26px', fontWeight: '800', fontFamily: '"JetBrains Mono", monospace' }}>
            {formatRupiah(balances.total)}
          </p>
        </div>

        {allCategories.slice(0, 7).map((cat) => (
          <div key={cat.id} style={cardStyle}>
            <p style={{ margin: 0, fontSize: '12px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>
              {cat.label}
            </p>
            <p
              style={{
                margin: '10px 0 0',
                fontSize: '20px',
                fontWeight: '800',
                color: (categoryBalances[cat.id] || 0) < 0 ? '#E11D48' : '#0F172A',
                fontFamily: '"JetBrains Mono", monospace',
              }}
            >
              {formatRupiah(categoryBalances[cat.id] || 0)}
            </p>
          </div>
        ))}
      </div>

      {/* FORM CATAT TRANSAKSI */}
      <form onSubmit={handleSubmit} style={cardStyle}>
        <h3 style={{ margin: '0 0 16px', fontSize: '16px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '8px', color: '#0F172A' }}>
          <PlusCircle size={20} color="#059669" /> Catat Transaksi Baru
        </h3>

        <div style={{ display: 'flex', gap: '10px', marginBottom: '14px' }}>
          <button
            type="button"
            onClick={() => setType('in')}
            style={{
              flex: 1,
              padding: '10px',
              borderRadius: '10px',
              border: type === 'in' ? '2px solid #059669' : '1px solid #CBD5E1',
              backgroundColor: type === 'in' ? '#ECFDF5' : '#FFFFFF',
              color: type === 'in' ? '#047857' : '#64748B',
              fontWeight: '700',
              fontSize: '14px',
              cursor: 'pointer',
            }}
          >
            + Uang Masuk (Pemasukan)
          </button>
          <button
            type="button"
            onClick={() => setType('out')}
            style={{
              flex: 1,
              padding: '10px',
              borderRadius: '10px',
              border: type === 'out' ? '2px solid #E11D48' : '1px solid #CBD5E1',
              backgroundColor: type === 'out' ? '#FFF1F2' : '#FFFFFF',
              color: type === 'out' ? '#BE123C' : '#64748B',
              fontWeight: '700',
              fontSize: '14px',
              cursor: 'pointer',
            }}
          >
            − Uang Keluar (Pengeluaran)
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '12px',
            marginBottom: '12px',
          }}
        >
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>
              Kategori Kas
            </label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} style={inputStyle}>
              {allCategories.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
              <option value="__custom__">+ Tambah Kategori Baru...</option>
            </select>
          </div>

          {category === '__custom__' && (
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>
                Nama Kategori Baru
              </label>
              <input
                type="text"
                required
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder="Contoh: Renovasi AC"
                style={inputStyle}
              />
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>
              Nominal (Rp)
            </label>
            <input
              type="number"
              required
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Contoh: 500000"
              style={inputStyle}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>
              Tanggal
            </label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={inputStyle} />
          </div>
        </div>

        <div style={{ marginBottom: '14px' }}>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>
            Keterangan
          </label>
          <input
            type="text"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Contoh: Infak kotak amal Jum'at / Bayar listrik masjid"
            style={inputStyle}
          />
        </div>

        <button
          type="submit"
          style={{
            backgroundColor: '#047857',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '10px',
            padding: '12px 24px',
            fontSize: '14px',
            fontWeight: '700',
            cursor: 'pointer',
          }}
        >
          Simpan Transaksi
        </button>
      </form>

      {/* TABEL RIWAYAT (BISA DI-MINIMIZE) */}
      <div style={{ ...cardStyle, padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            padding: '16px 20px',
            borderBottom: showHistory ? '1px solid #E2E8F0' : 'none',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <h3
            onClick={() => setShowHistory((prev) => !prev)}
            style={{
              margin: 0,
              fontSize: '16px',
              fontWeight: '800',
              color: '#0F172A',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            Riwayat Transaksi ({filteredTransactions.length})
          </h3>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {showHistory && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Filter size={15} color="#64748B" />
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  style={{ ...inputStyle, width: 'auto', padding: '7px 12px', fontSize: '13px' }}
                >
                  <option value="all">Semua Kategori</option>
                  {allCategories.map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowHistory((prev) => !prev)}
              style={{
                backgroundColor: '#F1F5F9',
                color: '#334155',
                border: '1px solid #CBD5E1',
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
              {showHistory ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              {showHistory ? 'Minimize' : 'Tampilkan'}
            </button>
          </div>
        </div>

        {showHistory && (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <thead>
                <tr style={{ backgroundColor: '#F8FAFC', textAlign: 'left', color: '#64748B', fontSize: '12px' }}>
                  <th style={{ padding: '12px 20px' }}>Tanggal</th>
                  <th style={{ padding: '12px 20px' }}>Kategori</th>
                  <th style={{ padding: '12px 20px' }}>Keterangan</th>
                  <th style={{ padding: '12px 20px', textAlign: 'right' }}>Nominal</th>
                  <th style={{ padding: '12px 20px', textAlign: 'center' }}>Hapus</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: '32px', textAlign: 'center', color: '#94A3B8' }}>
                      Belum ada transaksi pada kategori ini.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx) => (
                    <tr key={tx.id} style={{ borderTop: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '14px 20px', color: '#475569', whiteSpace: 'nowrap' }}>{tx.date}</td>
                      <td style={{ padding: '14px 20px', whiteSpace: 'nowrap' }}>
                        <span
                          style={{
                            backgroundColor: '#F1F5F9',
                            color: '#334155',
                            padding: '4px 10px',
                            borderRadius: '999px',
                            fontSize: '12px',
                            fontWeight: '700',
                          }}
                        >
                          {getCategoryLabel(tx.category)}
                        </span>
                      </td>
                      <td style={{ padding: '14px 20px', fontWeight: '600', color: '#0F172A' }}>{tx.description}</td>
                      <td
                        style={{
                          padding: '14px 20px',
                          textAlign: 'right',
                          fontWeight: '700',
                          fontFamily: '"JetBrains Mono", monospace',
                          whiteSpace: 'nowrap',
                          color: tx.type === 'in' ? '#059669' : '#E11D48',
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          {tx.type === 'in' ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}
                          {tx.type === 'in' ? '+' : '-'} {formatRupiah(tx.amount)}
                        </span>
                      </td>
                      <td style={{ padding: '14px 20px', textAlign: 'center' }}>
                        <button
                          onClick={() => onDelete(tx.id)}
                          title="Hapus"
                          style={{
                            background: '#FFF1F2',
                            color: '#E11D48',
                            border: 'none',
                            borderRadius: '8px',
                            padding: '7px',
                            cursor: 'pointer',
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}