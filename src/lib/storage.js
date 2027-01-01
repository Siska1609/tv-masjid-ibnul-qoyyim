import { supabase, isSupabaseConfigured } from './supabase';

const STORAGE_KEY = 'masjid_ibnul_qoyyim_cache_v1';

export const DEFAULT_DATA = {
  settings: {
    id: 1,
    name: 'Masjid Ibnul Qoyyim',
    address: 'Timika, Mimika, Papua Tengah',
    latitude: -4.5444,
    longitude: 136.8872,
    timezone: 'Asia/Jayapura',
    hijri_offset: 0,
    prayer_offsets: { subuh: 2, syuruq: 0, dzuhur: 2, ashar: 2, maghrib: 2, isya: 2 },
    iqomah_durations: { subuh: 12, dzuhur: 10, ashar: 10, maghrib: 7, isya: 10 },
    blank_screen_duration: 10,
    active_theme: 'emerald_gold',
    qris_url: '',
    logo_url: '',
  },
  transactions: [
    {
      id: 't1',
      receipt_no: 'IN-202612-001',
      fund_type: 'operasional',
      type: 'in',
      category: 'Infaq Jumat',
      payment_method: 'tunai',
      amount: 4850000,
      person_name: 'Kotak Infaq Jumat',
      is_anonymous: true,
      description: 'Penerimaan kotak infaq sholat Jumat pekan ke-3',
      transaction_date: '2026-12-18',
      date: '2026-12-18',
      status: 'verified',
    },
    {
      id: 't2',
      receipt_no: 'IN-202612-002',
      fund_type: 'pembangunan',
      type: 'in',
      category: 'Infaq QRIS / Transfer',
      payment_method: 'qris',
      amount: 2500000,
      person_name: 'Hamba Allah',
      is_anonymous: true,
      description: 'Donasi renovasi tempat wudhu',
      transaction_date: '2026-12-18',
      date: '2026-12-18',
      status: 'verified',
    },
    {
      id: 't3',
      receipt_no: 'IN-202612-003',
      fund_type: 'yatim',
      type: 'in',
      category: 'Donasi Terikat',
      payment_method: 'transfer',
      amount: 1500000,
      person_name: 'Keluarga Besar Bapak Ahmad',
      is_anonymous: false,
      description: 'Santunan rutin anak yatim bulan Desember',
      transaction_date: '2026-12-15',
      date: '2026-12-15',
      status: 'verified',
    },
    {
      id: 't4',
      receipt_no: 'OUT-202612-001',
      fund_type: 'operasional',
      type: 'out',
      category: 'Utilitas',
      payment_method: 'transfer',
      amount: 1250000,
      person_name: 'PLN Timika',
      is_anonymous: false,
      description: 'Pembayaran tagihan listrik masjid Desember 2026',
      transaction_date: '2026-12-10',
      date: '2026-12-10',
      status: 'verified',
    },
  ],
  slides: [
    {
      id: 's1',
      type: 'donation',
      title: 'Renovasi Tempat Wudhu & Kanopi',
      content: 'Mari beramal jariyah untuk kenyamanan ibadah jamaah Masjid Ibnul Qoyyim Timika.',
      image_url: '',
      target_amount: 50000000,
      current_amount: 18500000,
      is_active: true,
      sort_order: 1,
    },
    {
      id: 's2',
      type: 'announcement',
      title: 'Kajian Spesial Akhir Pekan',
      content: "Terbuka untuk umum (ikhwan & akhwat). Ba'da Maghrib di Ruang Utama Masjid.",
      image_url: '',
      target_amount: 0,
      current_amount: 0,
      is_active: true,
      sort_order: 2,
    },
  ],
  runningTexts: [
    {
      id: 'r1',
      text: 'Mohon luruskan dan rapatkan shaf sebelum sholat dimulai, serta nonaktifkan atau senyapkan nada dering HP Anda.',
      is_urgent: false,
      is_active: true,
    },
    {
      id: 'r2',
      text: "Kajian Rutin Ba'da Maghrib setiap Sabtu: Pembahasan Kitab Riyadhus Shalihin di Ruang Utama Masjid.",
      is_urgent: false,
      is_active: true,
    },
  ],
  fridayOfficers: [
    {
      id: 'f1',
      prayer_date: '2026-12-25',
      khatib: 'Ustadz Abdullah, Lc.',
      imam: 'Ustadz Ahmad Fauzi',
      muadzin: 'Sdr. Muhammad Rizky',
    },
  ],
  assets: [
    { id: 'a1', asset_code: 'AST-001', name: 'AC Split 2 PK', quantity: 4, condition: 'baik', location: 'Ruang Utama' },
    { id: 'a2', asset_code: 'AST-002', name: 'Wireless Microphone Shure', quantity: 2, condition: 'baik', location: 'Mimbar' },
    { id: 'a3', asset_code: 'AST-003', name: 'Smart TV Display 55 Inch', quantity: 1, condition: 'baik', location: 'Dinding Depan' },
  ],
  mustahik: [
    { id: 'm1', name: 'Bapak Hasan', category: 'fakir', address: 'Inauga, Timika', phone: '', notes: 'Penerima rutin' },
  ],
};

export function loadLocalData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DATA;
    return { ...DEFAULT_DATA, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_DATA;
  }
}

export function saveLocalData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.warn('Gagal menyimpan cache lokal:', err);
  }
}

export async function fetchTvData() {
  const local = loadLocalData();
  if (!isSupabaseConfigured || !supabase) return local;

  try {
    const [settingsRes, txRes, slidesRes, rtRes, fridayRes] = await Promise.all([
      supabase.from('masjid_settings').select('*').eq('id', 1).maybeSingle(),
      supabase
        .from('transactions')
        .select(
          'id,receipt_no,fund_type,type,category,payment_method,amount,person_name,is_anonymous,description,transaction_date,created_at,status'
        )
        .order('transaction_date', { ascending: false })
        .limit(300),
      supabase
        .from('slides')
        .select('id,type,title,content,image_url,target_amount,current_amount,is_active,sort_order')
        .eq('is_active', true)
        .order('sort_order', { ascending: true }),
      supabase
        .from('running_texts')
        .select('id,text,is_urgent,is_active')
        .eq('is_active', true)
        .order('created_at', { ascending: false }),
      supabase
        .from('friday_officers')
        .select('id,prayer_date,khatib,imam,muadzin')
        .order('prayer_date', { ascending: false })
        .limit(10),
    ]);

    const normalizedTx = Array.isArray(txRes.data)
      ? txRes.data.map((tx) => ({
          ...tx,
          date: tx.transaction_date || tx.date || (tx.created_at ? String(tx.created_at).slice(0, 10) : ''),
        }))
      : [];

    const merged = {
      ...local,
      settings: settingsRes.data || local.settings,
      transactions: normalizedTx.length ? normalizedTx : local.transactions,
      slides: slidesRes.data?.length ? slidesRes.data : local.slides,
      runningTexts: rtRes.data?.length ? rtRes.data : local.runningTexts,
      fridayOfficers: fridayRes.data?.length ? fridayRes.data : local.fridayOfficers,
    };

    saveLocalData(merged);
    return merged;
  } catch (err) {
    console.warn('Offline mode aktif, memakai cache lokal:', err);
    return local;
  }
}

export async function fetchAdminExtras() {
  const local = loadLocalData();
  if (!isSupabaseConfigured || !supabase) {
    return { assets: local.assets, mustahik: local.mustahik };
  }

  try {
    const [assetsRes, mustahikRes] = await Promise.all([
      supabase.from('assets').select('*').order('asset_code', { ascending: true }).limit(300),
      supabase.from('mustahik').select('*').order('name', { ascending: true }).limit(300),
    ]);

    const merged = {
      ...local,
      assets: assetsRes.data?.length ? assetsRes.data : local.assets,
      mustahik: mustahikRes.data?.length ? mustahikRes.data : local.mustahik,
    };

    saveLocalData(merged);
    return { assets: merged.assets, mustahik: merged.mustahik };
  } catch {
    return { assets: local.assets, mustahik: local.mustahik };
  }
}

export async function fetchAllData() {
  const tvData = await fetchTvData();
  const extras = await fetchAdminExtras();
  const merged = { ...tvData, ...extras };
  saveLocalData(merged);
  return merged;
}

export function calculateBalances(transactions = []) {
  const balances = {
    operasional: 0,
    pembangunan: 0,
    yatim: 0,
    ziswaf: 0,
    kegiatan: 0,
    total: 0,
  };

  for (const tx of transactions) {
    const amount = Number(tx.amount) || 0;
    const delta = tx.type === 'in' ? amount : -amount;
    if (balances[tx.fund_type] !== undefined) {
      balances[tx.fund_type] += delta;
    }
    balances.total += delta;
  }

  return balances;
}

export function formatRupiah(num = 0) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
}