import { useEffect, useState } from 'react';
import {
  BookOpen,
  Megaphone,
  Quote,
  Plus,
  Trash2,
  Save,
  Upload,
  Moon,
  CalendarDays,
  Sparkles,
  Download,
  FileSpreadsheet,
  HeartHandshake,
  Pencil,
  X,
  Layers,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

// Parser CSV ringan (mendukung pemisah ',' maupun ';' dari Excel Indonesia)
function parseCsvRows(text) {
  const lines = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) return [];

  const firstLine = lines[0];
  const delimiter =
    (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length
      ? ';'
      : ',';

  const splitLine = (line) => {
    const result = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  return lines.map(splitLine);
}

function downloadCsv(filename, content) {
  const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Kompres gambar di sisi klien agar ringan & tidak memicu statement timeout
async function compressImageFile(file, maxWidth = 1280, quality = 0.82) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  if (typeof dataUrl !== 'string') return null;

  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = dataUrl;
  });

  const scale = Math.min(1, maxWidth / (img.width || maxWidth));
  const width = Math.max(1, Math.round((img.width || maxWidth) * scale));
  const height = Math.max(1, Math.round((img.height || maxWidth) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { blob: null, dataUrl };

  ctx.drawImage(img, 0, 0, width, height);

  const blob = await new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/jpeg', quality)
  );
  const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
  return { blob, dataUrl: compressedDataUrl };
}

async function uploadMediaToStorage(file, folder = 'tawun') {
  const compressed = await compressImageFile(file, 1280, 0.82);
  const uploadBody = compressed?.blob || file;

  if (supabase) {
    const bucket = 'tv-media';
    const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(filePath, uploadBody, {
        contentType: 'image/jpeg',
        upsert: true,
      });

    if (!uploadError) {
      const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
      if (data?.publicUrl) {
        return `${data.publicUrl}?v=${Date.now()}`;
      }
    }
  }

  return compressed?.dataUrl || '';
}

export default function ContentTab({
  settings,
  onSave,
  onSaveJumat,
  onSaveRamadhan,
  onSaveTawun,
}) {
  const [activeSection, setActiveSection] = useState('tawun');

  const [kajianList, setKajianList] = useState(
    () => settings?.kajian_schedule || []
  );
  const [announcements, setAnnouncements] = useState(
    () => settings?.announcements || []
  );
  const [quotes, setQuotes] = useState(() => settings?.daily_quotes || []);
  const [ramadhanList, setRamadhanList] = useState(
    () => settings?.ramadhan_schedule || []
  );
  const [jumatList, setJumatList] = useState(
    () => settings?.jumat_schedule || []
  );
  const [tawunList, setTawunList] = useState(
    () => settings?.tawun_campaigns || []
  );

  const [savingJumat, setSavingJumat] = useState(false);
  const [jumatDirty, setJumatDirty] = useState(false);

  const [savingRamadhan, setSavingRamadhan] = useState(false);
  const [ramadhanDirty, setRamadhanDirty] = useState(false);

  const [savingTawun, setSavingTawun] = useState(false);
  const [tawunDirty, setTawunDirty] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  const [editingTawunId, setEditingTawunId] = useState(null);
  const [editTawunForm, setEditTawunForm] = useState(null);

  useEffect(() => {
    if (Array.isArray(settings?.kajian_schedule)) setKajianList(settings.kajian_schedule);
    if (Array.isArray(settings?.announcements)) setAnnouncements(settings.announcements);
    if (Array.isArray(settings?.daily_quotes)) setQuotes(settings.daily_quotes);
    if (Array.isArray(settings?.ramadhan_schedule) && !savingRamadhan) {
      setRamadhanList(settings.ramadhan_schedule);
      setRamadhanDirty(false);
    }
    if (Array.isArray(settings?.jumat_schedule) && !savingJumat) {
      setJumatList(settings.jumat_schedule);
      setJumatDirty(false);
    }
    if (Array.isArray(settings?.tawun_campaigns) && !savingTawun) {
      setTawunList(settings.tawun_campaigns);
      setTawunDirty(false);
    }
  }, [
    settings?.kajian_schedule,
    settings?.announcements,
    settings?.daily_quotes,
    settings?.ramadhan_schedule,
    settings?.jumat_schedule,
    settings?.tawun_campaigns,
    savingRamadhan,
    savingJumat,
    savingTawun,
  ]);

  const [kajianForm, setKajianForm] = useState({
    day: 'Sabtu',
    time: "Ba'da Maghrib",
    ustadz: '',
    topic: '',
    audience: 'Umum',
    poster_url: '',
  });

  const [annForm, setAnnForm] = useState({ title: '', date: '', detail: '' });
  const [quoteForm, setQuoteForm] = useState({ arabic: '', translation: '', source: '' });

  const [ramadhanForm, setRamadhanForm] = useState({
    night: 'Malam ke-1',
    date: '',
    kultum_speaker: '',
    kultum_topic: '',
    imam_tarawih: '',
    muadzin: '',
  });

  const [tawunForm, setTawunForm] = useState({
    title: '',
    description: '',
    recipient: '',
    target_amount: '',
    collected_amount: '',
    deadline: '',
    payment_info: '',
    contact: '',
    note: '',
    banner_url: '',
    active: true,
  });

  const [jumatStartDate, setJumatStartDate] = useState(() => {
    const d = new Date();
    const diff = (5 - d.getDay() + 7) % 7;
    d.setDate(d.getDate() + diff);
    return d.toISOString().slice(0, 10);
  });

  const persist = (
    nextKajian = kajianList,
    nextAnn = announcements,
    nextQuotes = quotes,
    nextRamadhan = ramadhanList,
    nextJumat = jumatList,
    nextTawun = tawunList
  ) => {
    onSave({
      ...settings,
      kajian_schedule: nextKajian,
      announcements: nextAnn,
      daily_quotes: nextQuotes,
      ramadhan_schedule: nextRamadhan,
      jumat_schedule: nextJumat,
      tawun_campaigns: nextTawun,
    });
  };

  const saveRamadhanSchedule = async (nextList = ramadhanList) => {
    if (savingRamadhan) return;
    setSavingRamadhan(true);
    try {
      if (typeof onSaveRamadhan === 'function') {
        await onSaveRamadhan(nextList);
      } else {
        await onSave({
          ...settings,
          ramadhan_schedule: nextList,
        });
      }
      setRamadhanDirty(false);
    } finally {
      setSavingRamadhan(false);
    }
  };

  const saveJumatSchedule = async (nextList = jumatList) => {
    if (savingJumat) return;
    setSavingJumat(true);
    try {
      if (typeof onSaveJumat === 'function') {
        await onSaveJumat(nextList);
      } else {
        await onSave({
          ...settings,
          jumat_schedule: nextList,
        });
      }
      setJumatDirty(false);
    } finally {
      setSavingJumat(false);
    }
  };

  const saveTawunCampaigns = async (nextList = tawunList) => {
    if (savingTawun) return;
    setSavingTawun(true);
    try {
      if (typeof onSaveTawun === 'function') {
        await onSaveTawun(nextList);
      } else {
        await onSave({
          ...settings,
          tawun_campaigns: nextList,
        });
      }
      setTawunDirty(false);
    } finally {
      setSavingTawun(false);
    }
  };

  const handlePosterUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('Ukuran poster terlalu besar. Maksimal 5 MB.');
      return;
    }

    setUploadingMedia(true);
    try {
      const url = await uploadMediaToStorage(file, 'kajian');
      if (url) {
        setKajianForm((prev) => ({ ...prev, poster_url: url }));
      }
    } finally {
      setUploadingMedia(false);
      e.target.value = '';
    }
  };

  const handleTawunBannerUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('Ukuran banner terlalu besar. Maksimal 5 MB.');
      return;
    }

    setUploadingMedia(true);
    try {
      const url = await uploadMediaToStorage(file, 'tawun');
      if (url) {
        setTawunForm((prev) => ({ ...prev, banner_url: url }));
      }
    } finally {
      setUploadingMedia(false);
      e.target.value = '';
    }
  };

  const handleEditTawunBannerUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('Ukuran banner terlalu besar. Maksimal 5 MB.');
      return;
    }

    setUploadingMedia(true);
    try {
      const url = await uploadMediaToStorage(file, 'tawun');
      if (url) {
        setEditTawunForm((prev) => ({ ...prev, banner_url: url }));
      }
    } finally {
      setUploadingMedia(false);
      e.target.value = '';
    }
  };

  const addKajian = (e) => {
    e.preventDefault();
    if (!kajianForm.ustadz.trim() || !kajianForm.topic.trim()) return;
    const next = [...kajianList, { id: `kj-${Date.now()}`, ...kajianForm }];
    setKajianList(next);
    persist(next, announcements, quotes);
    setKajianForm({
      day: 'Sabtu',
      time: "Ba'da Maghrib",
      ustadz: '',
      topic: '',
      audience: 'Umum',
      poster_url: '',
    });
  };

  const deleteKajian = (id) => {
    const next = kajianList.filter((k) => k.id !== id);
    setKajianList(next);
    persist(next, announcements, quotes);
  };

  const addAnnouncement = (e) => {
    e.preventDefault();
    if (!annForm.title.trim()) return;
    const next = [{ id: `an-${Date.now()}`, ...annForm }, ...announcements];
    setAnnouncements(next);
    persist(kajianList, next, quotes);
    setAnnForm({ title: '', date: '', detail: '' });
  };

  const deleteAnnouncement = (id) => {
    const next = announcements.filter((x) => x.id !== id);
    setAnnouncements(next);
    persist(kajianList, next, quotes);
  };

  const addQuote = (e) => {
    e.preventDefault();
    if (!quoteForm.translation.trim()) return;
    const next = [{ id: `qt-${Date.now()}`, ...quoteForm }, ...quotes];
    setQuotes(next);
    persist(kajianList, announcements, next);
    setQuoteForm({ arabic: '', translation: '', source: '' });
  };

  const deleteQuote = (id) => {
    const next = quotes.filter((x) => x.id !== id);
    setQuotes(next);
    persist(kajianList, announcements, next);
  };

  // --- RAMADHAN (KULTUM & IMAM TARAWIH) ---
  const addRamadhan = async (e) => {
    e.preventDefault();
    if (!ramadhanForm.kultum_speaker.trim() && !ramadhanForm.imam_tarawih.trim()) return;
    const next = [...ramadhanList, { id: `rm-${Date.now()}`, ...ramadhanForm }];
    setRamadhanList(next);
    setRamadhanForm({
      night: `Malam ke-${next.length + 1}`,
      date: '',
      kultum_speaker: '',
      kultum_topic: '',
      imam_tarawih: '',
      muadzin: '',
    });
    await saveRamadhanSchedule(next);
  };

  const deleteRamadhan = async (id) => {
    const next = ramadhanList.filter((r) => r.id !== id);
    setRamadhanList(next);
    await saveRamadhanSchedule(next);
  };

  const downloadRamadhanTemplate = () => {
    const header = 'night,date,kultum_speaker,kultum_topic,imam_tarawih,muadzin';
    const sample1 = 'Malam ke-1,2027-02-08,Ustadz Fulan,Menyambut Ramadhan,Ustadz Ahmad,Bapak Hasan';
    const sample2 = 'Malam ke-2,2027-02-09,Ustadz Zaid,Keutamaan Puasa,Ustadz Umar,Bapak Bilal';
    downloadCsv('template_jadwal_ramadhan.csv', [header, sample1, sample2].join('\n'));
  };

  const handleImportRamadhanCsv = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = typeof ev.target?.result === 'string' ? ev.target.result : '';
      const rows = parseCsvRows(text);
      if (rows.length === 0) {
        alert('File CSV kosong.');
        return;
      }

      const firstLower = rows[0].map((c) => c.toLowerCase());
      const hasHeader =
        firstLower.some((c) => c.includes('night') || c.includes('malam') || c.includes('imam') || c.includes('kultum'));
      const dataRows = hasHeader ? rows.slice(1) : rows;

      const imported = dataRows
        .filter((cols) => cols.some((c) => c.length > 0))
        .map((cols, idx) => ({
          id: `rm-imp-${Date.now()}-${idx}`,
          night: cols[0] || `Malam ke-${ramadhanList.length + idx + 1}`,
          date: cols[1] || '',
          kultum_speaker: cols[2] || '',
          kultum_topic: cols[3] || '',
          imam_tarawih: cols[4] || '',
          muadzin: cols[5] || '',
        }));

      if (imported.length === 0) {
        alert('Tidak ada baris data valid di file CSV.');
        return;
      }

      const replace = window.confirm(
        `Ditemukan ${imported.length} jadwal Ramadhan.\nKlik OK untuk MENGGANTI semua data lama, atau Cancel untuk MENAMBAHKAN ke daftar.`
      );
      const next = replace ? imported : [...ramadhanList, ...imported];
      setRamadhanList(next);
      setRamadhanDirty(true);
      alert(`Berhasil mengimport ${imported.length} jadwal Ramadhan. Klik "Simpan Jadwal Ramadhan" untuk menyimpan.`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // --- KHATIB JUM'AT ---
  const generate6MonthsJumat = () => {
    const start = new Date(`${jumatStartDate}T00:00:00`);
    if (isNaN(start)) return;

    const diff = (5 - start.getDay() + 7) % 7;
    start.setDate(start.getDate() + diff);

    const existingDates = new Set(jumatList.map((j) => j.date));
    const generated = [];
    const cursor = new Date(start);

    for (let i = 0; i < 26; i += 1) {
      const iso = cursor.toISOString().slice(0, 10);
      if (!existingDates.has(iso)) {
        generated.push({
          id: `jm-${iso}`,
          date: iso,
          khatib: '',
          imam: '',
          muadzin: '',
        });
      }
      cursor.setDate(cursor.getDate() + 7);
    }

    if (generated.length === 0) {
      alert("Semua tanggal Jum'at untuk 6 bulan ke depan sudah ada di daftar.");
      return;
    }

    const next = [...jumatList, ...generated].sort((a, b) => a.date.localeCompare(b.date));
    setJumatList(next);
    setJumatDirty(true);
  };

  const downloadJumatTemplate = () => {
    const header = 'date,khatib,imam,muadzin';
    const sample1 = '2027-01-01,Ustadz Abu Fulan,Ustadz Ahmad,Bapak Hasan';
    const sample2 = '2027-01-08,Ustadz Zaid,Ustadz Umar,Bapak Bilal';
    downloadCsv('template_jadwal_jumat.csv', [header, sample1, sample2].join('\n'));
  };

  const handleImportJumatCsv = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = typeof ev.target?.result === 'string' ? ev.target.result : '';
      const rows = parseCsvRows(text);
      if (rows.length === 0) {
        alert('File CSV kosong.');
        return;
      }

      const firstLower = rows[0].map((c) => c.toLowerCase());
      const hasHeader =
        firstLower.some((c) => c.includes('date') || c.includes('tanggal') || c.includes('khatib') || c.includes('imam'));
      const dataRows = hasHeader ? rows.slice(1) : rows;

      const imported = dataRows
        .filter((cols) => cols[0] && cols[0].length > 0)
        .map((cols, idx) => ({
          id: `jm-${cols[0]}-${idx}`,
          date: cols[0],
          khatib: cols[1] || '',
          imam: cols[2] || '',
          muadzin: cols[3] || '',
        }));

      if (imported.length === 0) {
        alert('Tidak ada baris data valid di file CSV.');
        return;
      }

      const replace = window.confirm(
        `Ditemukan ${imported.length} jadwal Jum'at.\nKlik OK untuk MENGGANTI semua data lama, atau Cancel untuk MENGGABUNGKAN dengan daftar.`
      );

      let next;
      if (replace) {
        next = imported;
      } else {
        const map = new Map(jumatList.map((row) => [row.date, row]));
        imported.forEach((row) => map.set(row.date, row));
        next = Array.from(map.values());
      }
      next.sort((a, b) => (a.date || '').localeCompare(b.date || ''));

      setJumatList(next);
      setJumatDirty(true);
      alert(`Berhasil mengimport ${imported.length} jadwal Jum'at. Periksa tabel lalu klik "Simpan Jadwal Jum'at".`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const updateJumatRow = (id, field, value) => {
    setJumatList((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
    setJumatDirty(true);
  };

  const deleteJumatRow = async (id) => {
    const next = jumatList.filter((j) => j.id !== id);
    setJumatList(next);
    await saveJumatSchedule(next);
  };

  // --- TA'WUN ---
  const addTawun = async (e) => {
    e.preventDefault();
    if (!tawunForm.title.trim()) return;
    const next = [
      {
        id: `tw-${Date.now()}`,
        title: tawunForm.title.trim(),
        description: tawunForm.description.trim(),
        recipient: tawunForm.recipient.trim(),
        target_amount: Number(tawunForm.target_amount) || 0,
        collected_amount: Number(tawunForm.collected_amount) || 0,
        deadline: tawunForm.deadline.trim(),
        payment_info: tawunForm.payment_info.trim(),
        contact: tawunForm.contact.trim(),
        note: tawunForm.note.trim(),
        banner_url: tawunForm.banner_url,
        updated_at: new Date().toISOString(),
        active: tawunForm.active,
      },
      ...tawunList,
    ];
    setTawunList(next);
    setTawunForm({
      title: '',
      description: '',
      recipient: '',
      target_amount: '',
      collected_amount: '',
      deadline: '',
      payment_info: '',
      contact: '',
      note: '',
      banner_url: '',
      active: true,
    });
    await saveTawunCampaigns(next);
  };

  const startEditTawun = (row) => {
    setEditingTawunId(row.id);
    setEditTawunForm({
      title: row.title || '',
      description: row.description || '',
      recipient: row.recipient || '',
      target_amount: row.target_amount ?? '',
      collected_amount: row.collected_amount ?? '',
      deadline: row.deadline || '',
      payment_info: row.payment_info || '',
      contact: row.contact || '',
      note: row.note || '',
      banner_url: row.banner_url || '',
      active: row.active !== false,
    });
  };

  const cancelEditTawun = () => {
    setEditingTawunId(null);
    setEditTawunForm(null);
  };

  const saveEditedTawun = async (e) => {
    e.preventDefault();
    if (!editingTawunId || !editTawunForm?.title?.trim()) return;
    const next = tawunList.map((row) =>
      row.id === editingTawunId
        ? {
            ...row,
            title: editTawunForm.title.trim(),
            description: (editTawunForm.description || '').trim(),
            recipient: (editTawunForm.recipient || '').trim(),
            target_amount: Math.max(0, Number(editTawunForm.target_amount) || 0),
            collected_amount: Math.max(0, Number(editTawunForm.collected_amount) || 0),
            deadline: (editTawunForm.deadline || '').trim(),
            payment_info: (editTawunForm.payment_info || '').trim(),
            contact: (editTawunForm.contact || '').trim(),
            note: (editTawunForm.note || '').trim(),
            banner_url: editTawunForm.banner_url || '',
            updated_at: new Date().toISOString(),
            active: editTawunForm.active !== false,
          }
        : row
    );
    setTawunList(next);
    setEditingTawunId(null);
    setEditTawunForm(null);
    await saveTawunCampaigns(next);
  };

  const toggleTawunActive = async (id) => {
    const next = tawunList.map((row) =>
      row.id === id ? { ...row, active: row.active === false ? true : false } : row
    );
    setTawunList(next);
    await saveTawunCampaigns(next);
  };

  const deleteTawun = async (id) => {
    if (editingTawunId === id) cancelEditTawun();
    const next = tawunList.filter((row) => row.id !== id);
    setTawunList(next);
    await saveTawunCampaigns(next);
  };

  const navItems = [
    { id: 'tawun', label: "Ta'wun", icon: HeartHandshake, count: tawunList.length, dirty: tawunDirty },
    { id: 'kajian', label: 'Kajian', icon: BookOpen, count: kajianList.length, dirty: false },
    { id: 'ramadhan', label: 'Ramadhan', icon: Moon, count: ramadhanList.length, dirty: ramadhanDirty },
    { id: 'jumat', label: "Jum'at", icon: CalendarDays, count: jumatList.length, dirty: jumatDirty },
    { id: 'announcements', label: 'Pengumuman', icon: Megaphone, count: announcements.length, dirty: false },
    { id: 'quotes', label: 'Ayat/Hadits', icon: Quote, count: quotes.length, dirty: false },
    { id: 'all', label: 'Semua', icon: Layers, count: null, dirty: false },
  ];

  const cardStyle = {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '16px',
    padding: '22px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
  };

  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: '10px',
    border: '1px solid #CBD5E1',
    fontSize: '14px',
    backgroundColor: '#FFFFFF',
    color: '#0F172A',
    boxSizing: 'border-box',
  };

  const labelStyle = {
    display: 'block',
    fontSize: '12px',
    fontWeight: '700',
    color: '#475569',
    marginBottom: '6px',
  };

  const btnAddStyle = {
    backgroundColor: '#047857',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '10px',
    padding: '10px 16px',
    fontSize: '13px',
    fontWeight: '700',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    cursor: 'pointer',
  };

  const uploadBtnStyle = {
    backgroundColor: '#ECFDF5',
    color: '#047857',
    border: '1px solid #A7F3D0',
    borderRadius: '10px',
    padding: '9px 14px',
    fontSize: '13px',
    fontWeight: '700',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    cursor: 'pointer',
  };

  const secondaryBtnStyle = {
    backgroundColor: '#F8FAFC',
    color: '#334155',
    border: '1px solid #CBD5E1',
    borderRadius: '10px',
    padding: '8px 12px',
    fontSize: '12px',
    fontWeight: '700',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    cursor: 'pointer',
  };

  const show = (section) => activeSection === 'all' || activeSection === section;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* SUB-TAB NAVIGATION */}
      <nav
        aria-label="Navigasi Konten Admin"
        style={{
          position: 'sticky',
          top: '8px',
          zIndex: 20,
          display: 'flex',
          gap: '8px',
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch',
          padding: '8px',
          borderRadius: '14px',
          backgroundColor: 'rgba(248, 250, 252, 0.96)',
          backdropFilter: 'blur(8px)',
          border: '1px solid #E2E8F0',
          boxShadow: '0 4px 12px rgba(15, 23, 42, 0.06)',
        }}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id)}
              style={{
                flexShrink: 0,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '8px 13px',
                borderRadius: '10px',
                border: isActive ? '1px solid #047857' : '1px solid #E2E8F0',
                backgroundColor: isActive ? '#047857' : '#FFFFFF',
                color: isActive ? '#FFFFFF' : '#334155',
                fontSize: '13px',
                fontWeight: '700',
                cursor: 'pointer',
              }}
            >
              <Icon size={15} />
              <span>{item.label}</span>
              {typeof item.count === 'number' && (
                <span
                  style={{
                    fontSize: '11px',
                    padding: '1px 6px',
                    borderRadius: '999px',
                    backgroundColor: isActive ? 'rgba(255,255,255,0.22)' : '#F1F5F9',
                    color: isActive ? '#FFFFFF' : '#475569',
                  }}
                >
                  {item.count}
                </span>
              )}
              {item.dirty && (
                <span
                  title="Belum disimpan"
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '999px',
                    backgroundColor: isActive ? '#FDE68A' : '#D97706',
                  }}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* 1. JADWAL KAJIAN + UPLOAD POSTER */}
      {show('kajian') && (
        <section style={cardStyle}>
          <h3 style={{ margin: '0 0 16px', fontSize: '16px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '8px', color: '#0F172A' }}>
            <BookOpen size={19} color="#059669" /> Jadwal Kajian &amp; Poster Ta&apos;lim
          </h3>

          <form onSubmit={addKajian} style={{ marginBottom: '18px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px', marginBottom: '12px' }}>
              <div>
                <label style={labelStyle}>Hari</label>
                <select value={kajianForm.day} onChange={(e) => setKajianForm({ ...kajianForm, day: e.target.value })} style={inputStyle}>
                  {['Senin', 'Selasa', 'Rabu', 'Kamis', "Jum'at", 'Sabtu', 'Ahad'].map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Waktu</label>
                <input type="text" value={kajianForm.time} onChange={(e) => setKajianForm({ ...kajianForm, time: e.target.value })} placeholder="Ba'da Maghrib / 09.00 WIT" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Peserta</label>
                <select value={kajianForm.audience} onChange={(e) => setKajianForm({ ...kajianForm, audience: e.target.value })} style={inputStyle}>
                  <option value="Umum">Umum</option>
                  <option value="Ikhwan">Ikhwan</option>
                  <option value="Akhwat / Ummahat">Akhwat / Ummahat</option>
                  <option value="Pemuda">Pemuda</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', marginBottom: '12px' }}>
              <div>
                <label style={labelStyle}>Pemateri / Ustadz</label>
                <input type="text" required value={kajianForm.ustadz} onChange={(e) => setKajianForm({ ...kajianForm, ustadz: e.target.value })} placeholder="Contoh: Ustadz Abu Fulan" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Tema / Kitab</label>
                <input type="text" required value={kajianForm.topic} onChange={(e) => setKajianForm({ ...kajianForm, topic: e.target.value })} placeholder="Contoh: Kitab Tauhid" style={inputStyle} />
              </div>
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={labelStyle}>Poster Kajian (Opsional — Upload Gambar PNG / JPG)</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' }}>
                {kajianForm.poster_url ? (
                  <img
                    src={kajianForm.poster_url}
                    alt="Preview Poster"
                    style={{ width: '68px', height: '68px', objectFit: 'cover', borderRadius: '10px', border: '1px solid #CBD5E1' }}
                  />
                ) : (
                  <div
                    style={{
                      width: '68px',
                      height: '68px',
                      borderRadius: '10px',
                      border: '1px dashed #CBD5E1',
                      backgroundColor: '#F8FAFC',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#94A3B8',
                      fontSize: '10px',
                      textAlign: 'center',
                      padding: '4px',
                    }}
                  >
                    Belum ada poster
                  </div>
                )}

                <label style={uploadBtnStyle}>
                  <Upload size={15} />
                  {uploadingMedia ? 'Mengompres...' : kajianForm.poster_url ? 'Ganti Poster' : 'Upload Poster Kajian'}
                  <input
                    type="file"
                    accept="image/png, image/jpeg, image/webp"
                    disabled={uploadingMedia}
                    onChange={handlePosterUpload}
                    style={{ display: 'none' }}
                  />
                </label>

                {kajianForm.poster_url && (
                  <button
                    type="button"
                    onClick={() => setKajianForm((prev) => ({ ...prev, poster_url: '' }))}
                    style={{
                      backgroundColor: '#FFF1F2',
                      color: '#E11D48',
                      border: 'none',
                      borderRadius: '10px',
                      padding: '9px 12px',
                      fontSize: '13px',
                      fontWeight: '700',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      cursor: 'pointer',
                    }}
                  >
                    <Trash2 size={14} /> Hapus Poster
                  </button>
                )}
              </div>
            </div>

            <button type="submit" disabled={uploadingMedia} style={btnAddStyle}>
              <Plus size={16} /> Tambah &amp; Simpan Kajian
            </button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {kajianList.length === 0 ? (
              <p style={{ margin: 0, fontSize: '13px', color: '#94A3B8' }}>Belum ada jadwal kajian.</p>
            ) : (
              kajianList.map((item) => (
                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', padding: '12px 14px', borderRadius: '12px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    {item.poster_url && (
                      <img
                        src={item.poster_url}
                        alt={item.topic}
                        style={{ width: '56px', height: '56px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                      />
                    )}
                    <div>
                      <p style={{ margin: 0, fontSize: '14px', fontWeight: '800', color: '#0F172A' }}>
                        {item.day} • {item.time}
                        <span style={{ backgroundColor: '#ECFDF5', color: '#047857', fontSize: '11px', padding: '2px 8px', borderRadius: '999px', marginLeft: '6px' }}>
                          {item.audience}
                        </span>
                      </p>
                      <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#475569' }}>
                        <strong>{item.topic}</strong> — {item.ustadz}
                      </p>
                    </div>
                  </div>
                  <button type="button" onClick={() => deleteKajian(item.id)} style={{ background: '#FFF1F2', color: '#E11D48', border: 'none', borderRadius: '8px', padding: '7px', cursor: 'pointer' }}>
                    <Trash2 size={15} />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* 2. JADWAL RAMADHAN */}
      {show('ramadhan') && (
        <section style={cardStyle}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '8px', color: '#0F172A' }}>
                <Moon size={19} color="#059669" /> Jadwal Ramadhan (Kultum &amp; Imam Tarawih)
              </h3>
              {ramadhanDirty && (
                <span style={{ backgroundColor: '#FEF3C7', color: '#92400E', fontSize: '11px', fontWeight: '800', padding: '3px 9px', borderRadius: '999px' }}>
                  Belum disimpan
                </span>
              )}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
              <button type="button" onClick={downloadRamadhanTemplate} style={secondaryBtnStyle}>
                <Download size={14} /> Template CSV
              </button>
              <label style={{ ...uploadBtnStyle, padding: '8px 12px', fontSize: '12px' }}>
                <FileSpreadsheet size={14} /> Import CSV
                <input type="file" accept=".csv,text/csv" onChange={handleImportRamadhanCsv} style={{ display: 'none' }} />
              </label>
              <button
                type="button"
                disabled={savingRamadhan}
                onClick={() => saveRamadhanSchedule(ramadhanList)}
                style={{
                  ...btnAddStyle,
                  padding: '8px 14px',
                  fontSize: '12px',
                  opacity: savingRamadhan ? 0.65 : 1,
                  cursor: savingRamadhan ? 'not-allowed' : 'pointer',
                }}
              >
                <Save size={14} /> {savingRamadhan ? 'Menyimpan...' : 'Simpan Jadwal Ramadhan'}
              </button>
            </div>
          </div>

          <form onSubmit={addRamadhan} style={{ marginBottom: '18px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px', marginBottom: '12px' }}>
              <div>
                <label style={labelStyle}>Malam Ke-</label>
                <input type="text" value={ramadhanForm.night} onChange={(e) => setRamadhanForm({ ...ramadhanForm, night: e.target.value })} placeholder="Malam ke-1" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Tanggal (Opsional)</label>
                <input type="date" value={ramadhanForm.date} onChange={(e) => setRamadhanForm({ ...ramadhanForm, date: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Penceramah Kultum</label>
                <input type="text" value={ramadhanForm.kultum_speaker} onChange={(e) => setRamadhanForm({ ...ramadhanForm, kultum_speaker: e.target.value })} placeholder="Nama Ustadz" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Tema Kultum (Opsional)</label>
                <input type="text" value={ramadhanForm.kultum_topic} onChange={(e) => setRamadhanForm({ ...ramadhanForm, kultum_topic: e.target.value })} placeholder="Keutamaan Puasa" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Imam Tarawih</label>
                <input type="text" value={ramadhanForm.imam_tarawih} onChange={(e) => setRamadhanForm({ ...ramadhanForm, imam_tarawih: e.target.value })} placeholder="Nama Imam" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Bilal / Muadzin</label>
                <input type="text" value={ramadhanForm.muadzin} onChange={(e) => setRamadhanForm({ ...ramadhanForm, muadzin: e.target.value })} placeholder="Nama Bilal" style={inputStyle} />
              </div>
            </div>

            <button type="submit" disabled={savingRamadhan} style={btnAddStyle}>
              <Plus size={16} /> Tambah Jadwal Tarawih
            </button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {ramadhanList.length === 0 ? (
              <p style={{ margin: 0, fontSize: '13px', color: '#94A3B8' }}>Belum ada jadwal kultum &amp; imam tarawih.</p>
            ) : (
              ramadhanList.map((r) => (
                <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', padding: '12px 14px', borderRadius: '12px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                  <div>
                    <p style={{ margin: 0, fontSize: '14px', fontWeight: '800', color: '#0F172A' }}>
                      {r.night} {r.date ? `• ${r.date}` : ''}
                    </p>
                    <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#475569' }}>
                      <strong>Kultum:</strong> {r.kultum_speaker || '-'} {r.kultum_topic ? `(${r.kultum_topic})` : ''} &nbsp;|&nbsp;
                      <strong>Imam:</strong> {r.imam_tarawih || '-'} &nbsp;|&nbsp;
                      <strong>Bilal:</strong> {r.muadzin || '-'}
                    </p>
                  </div>
                  <button type="button" onClick={() => deleteRamadhan(r.id)} style={{ background: '#FFF1F2', color: '#E11D48', border: 'none', borderRadius: '8px', padding: '7px', cursor: 'pointer' }}>
                    <Trash2 size={15} />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* 3. JADWAL KHATIB JUM'AT */}
      {show('jumat') && (
        <section style={cardStyle}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '8px', color: '#0F172A' }}>
                <CalendarDays size={19} color="#059669" /> Jadwal Khatib &amp; Petugas Jum&apos;at (6 Bulan)
              </h3>
              {jumatDirty && (
                <span style={{ backgroundColor: '#FEF3C7', color: '#92400E', fontSize: '11px', fontWeight: '800', padding: '3px 9px', borderRadius: '999px' }}>
                  Belum disimpan
                </span>
              )}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
              <button type="button" onClick={downloadJumatTemplate} style={secondaryBtnStyle}>
                <Download size={14} /> Template CSV
              </button>
              <label style={{ ...uploadBtnStyle, padding: '8px 12px', fontSize: '12px' }}>
                <FileSpreadsheet size={14} /> Import CSV
                <input type="file" accept=".csv,text/csv" onChange={handleImportJumatCsv} style={{ display: 'none' }} />
              </label>
              <button
                type="button"
                disabled={savingJumat}
                onClick={() => saveJumatSchedule(jumatList)}
                style={{
                  ...btnAddStyle,
                  padding: '8px 14px',
                  fontSize: '12px',
                  opacity: savingJumat ? 0.65 : 1,
                  cursor: savingJumat ? 'not-allowed' : 'pointer',
                }}
              >
                <Save size={14} /> {savingJumat ? 'Menyimpan...' : "Simpan Jadwal Jum'at"}
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <input
              type="date"
              value={jumatStartDate}
              onChange={(e) => setJumatStartDate(e.target.value)}
              style={{ ...inputStyle, width: 'auto', padding: '8px 10px', fontSize: '13px' }}
            />
            <button type="button" onClick={generate6MonthsJumat} style={btnAddStyle}>
              <Sparkles size={15} /> Generate 6 Bulan (26 Jum&apos;at)
            </button>
          </div>

          {jumatList.length === 0 ? (
            <p style={{ margin: 0, fontSize: '13px', color: '#94A3B8' }}>Belum ada jadwal khatib Jum&apos;at.</p>
          ) : (
            <div style={{ overflowX: 'auto', maxHeight: '420px', overflowY: 'auto', border: '1px solid #E2E8F0', borderRadius: '12px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead style={{ position: 'sticky', top: 0, backgroundColor: '#F1F5F9', zIndex: 1 }}>
                  <tr style={{ textAlign: 'left', color: '#475569' }}>
                    <th style={{ padding: '10px 12px', width: '130px' }}>Tanggal</th>
                    <th style={{ padding: '10px 12px' }}>Khatib</th>
                    <th style={{ padding: '10px 12px' }}>Imam</th>
                    <th style={{ padding: '10px 12px' }}>Muadzin</th>
                    <th style={{ padding: '10px 12px', textAlign: 'center', width: '56px' }}>Hapus</th>
                  </tr>
                </thead>
                <tbody>
                  {jumatList.map((row) => (
                    <tr key={row.id} style={{ borderTop: '1px solid #E2E8F0' }}>
                      <td style={{ padding: '8px 12px', fontWeight: '700', whiteSpace: 'nowrap', color: '#0F172A' }}>
                        {row.date}
                      </td>
                      <td style={{ padding: '6px 8px' }}>
                        <input
                          type="text"
                          value={row.khatib || ''}
                          onChange={(e) => updateJumatRow(row.id, 'khatib', e.target.value)}
                          placeholder="Nama Khatib"
                          style={{ ...inputStyle, padding: '6px 10px', fontSize: '13px' }}
                        />
                      </td>
                      <td style={{ padding: '6px 8px' }}>
                        <input
                          type="text"
                          value={row.imam || ''}
                          onChange={(e) => updateJumatRow(row.id, 'imam', e.target.value)}
                          placeholder="Nama Imam"
                          style={{ ...inputStyle, padding: '6px 10px', fontSize: '13px' }}
                        />
                      </td>
                      <td style={{ padding: '6px 8px' }}>
                        <input
                          type="text"
                          value={row.muadzin || ''}
                          onChange={(e) => updateJumatRow(row.id, 'muadzin', e.target.value)}
                          placeholder="Nama Muadzin"
                          style={{ ...inputStyle, padding: '6px 10px', fontSize: '13px' }}
                        />
                      </td>
                      <td style={{ padding: '6px 8px', textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => deleteJumatRow(row.id)}
                          style={{ background: '#FFF1F2', color: '#E11D48', border: 'none', borderRadius: '8px', padding: '6px', cursor: 'pointer' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* 4. TA'WUN */}
      {show('tawun') && (
        <section style={cardStyle}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '8px', color: '#0F172A' }}>
                <HeartHandshake size={19} color="#059669" /> Ta&apos;wun &amp; Penggalangan Dana (Terpisah dari Kas Masjid)
              </h3>
              {tawunDirty && (
                <span style={{ backgroundColor: '#FEF3C7', color: '#92400E', fontSize: '11px', fontWeight: '800', padding: '3px 9px', borderRadius: '999px' }}>
                  Belum disimpan
                </span>
              )}
            </div>
            <button
              type="button"
              disabled={savingTawun || uploadingMedia}
              onClick={() => saveTawunCampaigns(tawunList)}
              style={{
                ...btnAddStyle,
                padding: '8px 14px',
                fontSize: '12px',
                opacity: savingTawun || uploadingMedia ? 0.65 : 1,
                cursor: savingTawun || uploadingMedia ? 'not-allowed' : 'pointer',
              }}
            >
              <Save size={14} /> {savingTawun ? 'Menyimpan...' : "Simpan Ta'wun"}
            </button>
          </div>

          <form onSubmit={addTawun} style={{ marginBottom: '18px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', marginBottom: '12px' }}>
              <div>
                <label style={labelStyle}>Judul Program Ta&apos;wun</label>
                <input type="text" required value={tawunForm.title} onChange={(e) => setTawunForm({ ...tawunForm, title: e.target.value })} placeholder="Contoh: Renovasi Atap & Kanopi" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Penerima Manfaat</label>
                <input type="text" value={tawunForm.recipient} onChange={(e) => setTawunForm({ ...tawunForm, recipient: e.target.value })} placeholder="Contoh: Jamaah / Warga Terdampak" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Target Dana (Rp)</label>
                <input type="number" min="0" value={tawunForm.target_amount} onChange={(e) => setTawunForm({ ...tawunForm, target_amount: e.target.value })} placeholder="50000000" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Terkumpul Saat Ini (Rp)</label>
                <input type="number" min="0" value={tawunForm.collected_amount} onChange={(e) => setTawunForm({ ...tawunForm, collected_amount: e.target.value })} placeholder="12500000" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Batas Waktu</label>
                <input type="text" value={tawunForm.deadline} onChange={(e) => setTawunForm({ ...tawunForm, deadline: e.target.value })} placeholder="31 Jan 2027" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Rekening / QRIS Khusus</label>
                <input type="text" value={tawunForm.payment_info} onChange={(e) => setTawunForm({ ...tawunForm, payment_info: e.target.value })} placeholder="BSI 7xxx a.n. Ta'wun Ibnul Qoyyim" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Kontak Panitia</label>
                <input type="text" value={tawunForm.contact} onChange={(e) => setTawunForm({ ...tawunForm, contact: e.target.value })} placeholder="0812-xxxx-xxxx" style={inputStyle} />
              </div>
            </div>

            <div style={{ marginBottom: '12px' }}>
              <label style={labelStyle}>Keterangan / Rincian Program</label>
              <textarea rows={2} value={tawunForm.description} onChange={(e) => setTawunForm({ ...tawunForm, description: e.target.value })} placeholder="Penjelasan singkat tujuan & penyaluran..." style={{ ...inputStyle, resize: 'vertical' }} />
            </div>

            <div style={{ marginBottom: '12px' }}>
              <label style={labelStyle}>Catatan Tambahan (Opsional)</label>
              <input type="text" value={tawunForm.note} onChange={(e) => setTawunForm({ ...tawunForm, note: e.target.value })} placeholder="Contoh: Konfirmasi transfer ke bendahara panitia" style={inputStyle} />
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={labelStyle}>Banner / Poster Ta&apos;wun (Opsional — PNG / JPG / WebP)</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' }}>
                {tawunForm.banner_url ? (
                  <img
                    src={tawunForm.banner_url}
                    alt="Preview Banner"
                    style={{ width: '68px', height: '68px', objectFit: 'cover', borderRadius: '10px', border: '1px solid #CBD5E1' }}
                  />
                ) : (
                  <div
                    style={{
                      width: '68px',
                      height: '68px',
                      borderRadius: '10px',
                      border: '1px dashed #CBD5E1',
                      backgroundColor: '#F8FAFC',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#94A3B8',
                      fontSize: '10px',
                      textAlign: 'center',
                      padding: '4px',
                    }}
                  >
                    Belum ada banner
                  </div>
                )}
                <label style={uploadBtnStyle}>
                  <Upload size={15} /> {uploadingMedia ? 'Mengupload...' : tawunForm.banner_url ? 'Ganti Banner' : "Upload Banner Ta'wun"}
                  <input type="file" accept="image/png, image/jpeg, image/webp" disabled={uploadingMedia} onChange={handleTawunBannerUpload} style={{ display: 'none' }} />
                </label>
                {tawunForm.banner_url && (
                  <button type="button" onClick={() => setTawunForm((prev) => ({ ...prev, banner_url: '' }))} style={{ backgroundColor: '#FFF1F2', color: '#E11D48', border: 'none', borderRadius: '10px', padding: '9px 12px', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}>
                    Hapus Banner
                  </button>
                )}
              </div>
            </div>

            <button type="submit" disabled={savingTawun || uploadingMedia} style={btnAddStyle}>
              <Plus size={16} /> Tambah &amp; Simpan Ta&apos;wun
            </button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {tawunList.length === 0 ? (
              <p style={{ margin: 0, fontSize: '13px', color: '#94A3B8' }}>Belum ada program Ta&apos;wun.</p>
            ) : (
              tawunList.map((row) => {
                const target = Math.max(0, Number(row.target_amount) || 0);
                const collected = Math.max(0, Number(row.collected_amount) || 0);
                const pct = target > 0 ? Math.min(100, Math.round((collected / target) * 100)) : 0;

                if (editingTawunId === row.id && editTawunForm) {
                  return (
                    <form
                      key={row.id}
                      onSubmit={saveEditedTawun}
                      style={{
                        padding: '14px',
                        borderRadius: '12px',
                        backgroundColor: '#F0FDF4',
                        border: '1px solid #86EFAC',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                      }}
                    >
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px' }}>
                        <div>
                          <label style={labelStyle}>Judul Program</label>
                          <input type="text" required value={editTawunForm.title} onChange={(e) => setEditTawunForm({ ...editTawunForm, title: e.target.value })} style={inputStyle} />
                        </div>
                        <div>
                          <label style={labelStyle}>Penerima Manfaat</label>
                          <input type="text" value={editTawunForm.recipient} onChange={(e) => setEditTawunForm({ ...editTawunForm, recipient: e.target.value })} style={inputStyle} />
                        </div>
                        <div>
                          <label style={labelStyle}>Target Dana (Rp)</label>
                          <input type="number" min="0" value={editTawunForm.target_amount} onChange={(e) => setEditTawunForm({ ...editTawunForm, target_amount: e.target.value })} style={inputStyle} />
                        </div>
                        <div>
                          <label style={labelStyle}>Terkumpul (Rp)</label>
                          <input type="number" min="0" value={editTawunForm.collected_amount} onChange={(e) => setEditTawunForm({ ...editTawunForm, collected_amount: e.target.value })} style={inputStyle} />
                        </div>
                        <div>
                          <label style={labelStyle}>Batas Waktu</label>
                          <input type="text" value={editTawunForm.deadline} onChange={(e) => setEditTawunForm({ ...editTawunForm, deadline: e.target.value })} style={inputStyle} />
                        </div>
                        <div>
                          <label style={labelStyle}>Rekening / QRIS</label>
                          <input type="text" value={editTawunForm.payment_info} onChange={(e) => setEditTawunForm({ ...editTawunForm, payment_info: e.target.value })} style={inputStyle} />
                        </div>
                        <div>
                          <label style={labelStyle}>Kontak Panitia</label>
                          <input type="text" value={editTawunForm.contact} onChange={(e) => setEditTawunForm({ ...editTawunForm, contact: e.target.value })} style={inputStyle} />
                        </div>
                      </div>

                      <div>
                        <label style={labelStyle}>Keterangan / Rincian Program</label>
                        <textarea rows={2} value={editTawunForm.description} onChange={(e) => setEditTawunForm({ ...editTawunForm, description: e.target.value })} style={{ ...inputStyle, resize: 'vertical' }} />
                      </div>

                      <div>
                        <label style={labelStyle}>Catatan Tambahan</label>
                        <input type="text" value={editTawunForm.note} onChange={(e) => setEditTawunForm({ ...editTawunForm, note: e.target.value })} style={inputStyle} />
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
                        {editTawunForm.banner_url && (
                          <img src={editTawunForm.banner_url} alt="Preview Banner" style={{ width: '56px', height: '56px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
                        )}
                        <label style={uploadBtnStyle}>
                          <Upload size={14} /> {uploadingMedia ? 'Mengupload...' : editTawunForm.banner_url ? 'Ganti Banner' : 'Upload Banner'}
                          <input type="file" accept="image/png, image/jpeg, image/webp" disabled={uploadingMedia} onChange={handleEditTawunBannerUpload} style={{ display: 'none' }} />
                        </label>
                        {editTawunForm.banner_url && (
                          <button
                            type="button"
                            onClick={() => setEditTawunForm((prev) => ({ ...prev, banner_url: '' }))}
                            style={{ backgroundColor: '#FFF1F2', color: '#E11D48', border: 'none', borderRadius: '8px', padding: '7px 10px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}
                          >
                            Hapus Banner
                          </button>
                        )}
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        <button type="submit" disabled={savingTawun || uploadingMedia} style={btnAddStyle}>
                          <Save size={14} /> Simpan Perubahan
                        </button>
                        <button type="button" onClick={cancelEditTawun} style={secondaryBtnStyle}>
                          <X size={14} /> Batal
                        </button>
                      </div>
                    </form>
                  );
                }

                return (
                  <div
                    key={row.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '12px 14px',
                      borderRadius: '12px',
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: 1 }}>
                      {row.banner_url && (
                        <img
                          src={row.banner_url}
                          alt={row.title}
                          style={{ width: '56px', height: '56px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #CBD5E1', flexShrink: 0 }}
                        />
                      )}
                      <div style={{ minWidth: 0 }}>
                        <p style={{ margin: 0, fontSize: '14px', fontWeight: '800', color: '#0F172A' }}>
                          {row.title}
                          <span style={{ backgroundColor: '#ECFDF5', color: '#047857', fontSize: '11px', padding: '2px 8px', borderRadius: '999px', marginLeft: '6px' }}>
                            {pct}%
                          </span>
                        </p>
                        <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#475569' }}>
                          <strong>Rp {collected.toLocaleString('id-ID')}</strong> / Rp {target.toLocaleString('id-ID')}
                          {row.payment_info ? ` — ${row.payment_info}` : ''}
                        </p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                      <button
                        type="button"
                        onClick={() => startEditTawun(row)}
                        aria-label="Edit Ta'wun"
                        style={{ ...secondaryBtnStyle, padding: '7px 9px' }}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleTawunActive(row.id)}
                        style={{
                          backgroundColor: row.active === false ? '#E2E8F0' : '#ECFDF5',
                          color: row.active === false ? '#475569' : '#047857',
                          border: 'none',
                          borderRadius: '8px',
                          padding: '7px 10px',
                          fontSize: '12px',
                          fontWeight: '700',
                          cursor: 'pointer',
                        }}
                      >
                        {row.active === false ? 'Off' : 'Aktif'}
                      </button>
                      <button type="button" onClick={() => deleteTawun(row.id)} style={{ background: '#FFF1F2', color: '#E11D48', border: 'none', borderRadius: '8px', padding: '7px', cursor: 'pointer' }}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      {/* 5. PENGUMUMAN */}
      {show('announcements') && (
        <section style={cardStyle}>
          <h3 style={{ margin: '0 0 16px', fontSize: '16px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '8px', color: '#0F172A' }}>
            <Megaphone size={19} color="#059669" /> Pengumuman &amp; Agenda Masjid
          </h3>

          <form onSubmit={addAnnouncement} style={{ marginBottom: '18px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', marginBottom: '12px' }}>
              <div>
                <label style={labelStyle}>Judul Pengumuman</label>
                <input type="text" required value={annForm.title} onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })} placeholder="Contoh: Kerja Bakti Masjid" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Tanggal / Waktu (Opsional)</label>
                <input type="text" value={annForm.date} onChange={(e) => setAnnForm({ ...annForm, date: e.target.value })} placeholder="Contoh: Ahad, 27 Des 2026 - 07.00 WIT" style={inputStyle} />
              </div>
            </div>
            <div style={{ marginBottom: '12px' }}>
              <label style={labelStyle}>Isi Singkat</label>
              <textarea rows={2} value={annForm.detail} onChange={(e) => setAnnForm({ ...annForm, detail: e.target.value })} placeholder="Detail singkat pengumuman..." style={{ ...inputStyle, resize: 'vertical' }} />
            </div>
            <button type="submit" style={btnAddStyle}>
              <Plus size={16} /> Tambah &amp; Simpan Pengumuman
            </button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {announcements.length === 0 ? (
              <p style={{ margin: 0, fontSize: '13px', color: '#94A3B8' }}>Belum ada pengumuman.</p>
            ) : (
              announcements.map((an) => (
                <div key={an.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', padding: '12px 14px', borderRadius: '12px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                  <div>
                    <p style={{ margin: 0, fontSize: '14px', fontWeight: '800', color: '#0F172A' }}>
                      {an.title} {an.date ? `• ${an.date}` : ''}
                    </p>
                    {an.detail && <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#475569' }}>{an.detail}</p>}
                  </div>
                  <button type="button" onClick={() => deleteAnnouncement(an.id)} style={{ background: '#FFF1F2', color: '#E11D48', border: 'none', borderRadius: '8px', padding: '7px', cursor: 'pointer' }}>
                    <Trash2 size={15} />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* 6. AYAT / HADITS */}
      {show('quotes') && (
        <section style={cardStyle}>
          <h3 style={{ margin: '0 0 16px', fontSize: '16px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '8px', color: '#0F172A' }}>
            <Quote size={19} color="#059669" /> Ayat &amp; Hadits Pilihan (Slide TV)
          </h3>

          <form onSubmit={addQuote} style={{ marginBottom: '18px' }}>
            <div style={{ marginBottom: '12px' }}>
              <label style={labelStyle}>Teks Arab (Opsional)</label>
              <input type="text" dir="rtl" value={quoteForm.arabic} onChange={(e) => setQuoteForm({ ...quoteForm, arabic: e.target.value })} placeholder="إِنَّ الصَّلَاةَ تَنْهَىٰ عَنِ الْفَحْشَاءِ وَالْمُنكَرِ" style={inputStyle} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', marginBottom: '12px' }}>
              <div>
                <label style={labelStyle}>Terjemahan / Kutipan</label>
                <input type="text" required value={quoteForm.translation} onChange={(e) => setQuoteForm({ ...quoteForm, translation: e.target.value })} placeholder="Sesungguhnya sholat itu mencegah dari perbuatan keji dan mungkar." style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Sumber</label>
                <input type="text" value={quoteForm.source} onChange={(e) => setQuoteForm({ ...quoteForm, source: e.target.value })} placeholder="QS. Al-Ankabut: 45 / HR. Bukhari" style={inputStyle} />
              </div>
            </div>
            <button type="submit" style={btnAddStyle}>
              <Plus size={16} /> Tambah &amp; Simpan Ayat / Hadits
            </button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {quotes.length === 0 ? (
              <p style={{ margin: 0, fontSize: '13px', color: '#94A3B8' }}>Belum ada ayat atau hadits tersimpan.</p>
            ) : (
              quotes.map((q) => (
                <div key={q.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', padding: '12px 14px', borderRadius: '12px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                  <div>
                    {q.arabic && <p dir="rtl" style={{ margin: '0 0 4px', fontSize: '16px', fontWeight: '700', color: '#065F46' }}>{q.arabic}</p>}
                    <p style={{ margin: 0, fontSize: '13px', color: '#0F172A' }}>&ldquo;{q.translation}&rdquo;</p>
                    {q.source && <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#64748B', fontWeight: '700' }}>{q.source}</p>}
                  </div>
                  <button type="button" onClick={() => deleteQuote(q.id)} style={{ background: '#FFF1F2', color: '#E11D48', border: 'none', borderRadius: '8px', padding: '7px', cursor: 'pointer' }}>
                    <Trash2 size={15} />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="button"
          onClick={() => persist(kajianList, announcements, quotes, ramadhanList, jumatList, tawunList)}
          style={{
            backgroundColor: '#065F46',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '10px',
            padding: '12px 24px',
            fontSize: '14px',
            fontWeight: '700',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
          }}
        >
          <Save size={17} /> Simpan Ulang Semua
        </button>
      </div>
    </div>
  );
}