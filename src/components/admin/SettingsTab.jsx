import { useEffect, useRef, useState } from 'react';
import {
  Save,
  Palette,
  MapPin,
  Image as ImageIcon,
  Clock,
  Megaphone,
  CalendarDays,
  MonitorCog,
  Upload,
  Trash2,
  QrCode,
  MoonStar,
  Tv,
  RotateCcw,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

const THEME_OPTIONS = [
  { id: 'midnight_sapphire', name: 'Midnight Sapphire', swatch: ['#1B2A4A', '#F5B82E'] },
  { id: 'emerald_gold', name: 'Emerald Gold', swatch: ['#0B4D3A', '#F3CF7A'] },
  { id: 'classic_ivory', name: 'Classic Ivory', swatch: ['#3A342A', '#FDE68A'] },
  { id: 'warm_sand', name: 'Warm Sand', swatch: ['#4A2D1A', '#FDBA74'] },
  { id: 'minimalist_dark', name: 'Minimalist Dark', swatch: ['#18181B', '#34D399'] },
  { id: 'bright_sky', name: 'Cerah Biru Langit', swatch: ['#E0F2FE', '#0284C7'] },
  { id: 'bright_emerald', name: 'Cerah Emerald', swatch: ['#ECFDF5', '#047857'] },
  { id: 'bright_ivory', name: 'Cerah Krem Emas', swatch: ['#FEF9EB', '#B45309'] },
];

const LAYOUT_OPTIONS = [
  { id: 'classic_bottom', name: 'Klasik Bawah', desc: 'Jadwal 7 kotak sejajar di bawah (Default)' },
  { id: 'clean_slide_left', name: 'Slide Besar Bersih', desc: 'Jadwal & jam di kiri, slide info tampil full besar di kanan' },
  { id: 'sidebar_left', name: 'Jadwal Kiri', desc: 'Jadwal vertikal di kiri, info besar di kanan' },
  { id: 'sidebar_right', name: 'Jadwal Kanan', desc: 'Info besar di kiri, jadwal vertikal di kanan' },
  { id: 'center_focus', name: 'Fokus Jam Besar', desc: 'Jam & countdown di tengah, tampilan lega' },
  { id: 'minimal_split', name: 'Split 50/50', desc: 'Kiri identitas & jam, kanan jadwal & QRIS' },
];

const DEFAULT_IQOMAH = {
  subuh: 12,
  dzuhur: 10,
  ashar: 10,
  maghrib: 7,
  isya: 10,
};

const DEFAULT_SHALAT_MINUTES = {
  subuh: 12,
  dzuhur: 12,
  ashar: 12,
  maghrib: 10,
  isya: 12,
};

const DEFAULT_CALIBRATION = {
  subuh: 0,
  dzuhur: 0,
  ashar: 0,
  maghrib: 0,
  isya: 0,
};

const PRAYER_LIST = [
  { id: 'subuh', label: 'Subuh' },
  { id: 'dzuhur', label: 'Dzuhur' },
  { id: 'ashar', label: 'Ashar' },
  { id: 'maghrib', label: 'Maghrib' },
  { id: 'isya', label: 'Isya' },
];

function buildFormFromSettings(settings) {
  const initialShalatDuration = Number(settings?.shalat_duration) || 15;
  return {
    ...settings,
    active_theme: settings?.active_theme || 'emerald_gold',
    active_layout: settings?.active_layout || 'classic_bottom',
    logo_url: settings?.logo_url || '',
    qris_url: settings?.qris_url || '',
    background_url: settings?.background_url || '',
    background_video_url: settings?.background_video_url || '',
    adzan_minutes: settings?.adzan_minutes ?? 3,
    iqomah_minutes: { ...DEFAULT_IQOMAH, ...(settings?.iqomah_minutes || {}) },
    shalat_minutes: {
      subuh: settings?.shalat_minutes?.subuh ?? initialShalatDuration,
      dzuhur: settings?.shalat_minutes?.dzuhur ?? initialShalatDuration,
      ashar: settings?.shalat_minutes?.ashar ?? initialShalatDuration,
      maghrib: settings?.shalat_minutes?.maghrib ?? Math.min(initialShalatDuration, 10),
      isya: settings?.shalat_minutes?.isya ?? initialShalatDuration,
    },
    prayer_calibration: { ...DEFAULT_CALIBRATION, ...(settings?.prayer_calibration || {}) },
    shalat_duration: initialShalatDuration,
    running_text:
      settings?.running_text ||
      'Luruskan dan rapatkan shaf. Mohon nonaktifkan atau heningkan ponsel selama berada di dalam masjid.',
    jumat_khatib: settings?.jumat_khatib || '',
    jumat_imam: settings?.jumat_imam || '',
    jumat_muadzin: settings?.jumat_muadzin || '',
    show_finance_on_tv: settings?.show_finance_on_tv ?? true,
    slide_interval_seconds: settings?.slide_interval_seconds ?? 8,
    finance_slide_seconds: settings?.finance_slide_seconds ?? 20,
    ramadhan_mode: settings?.ramadhan_mode ?? false,
    ramadhan_start_date: settings?.ramadhan_start_date || '2027-02-08',
    hijri_offset: settings?.hijri_offset ?? 0,
    test_mode: settings?.test_mode || 'none',
    test_mode_at: settings?.test_mode_at || null,
  };
}

export default function SettingsTab({ settings, onSave, onSaveSilent }) {
  const controlChannelRef = useRef(null);
  const appearanceChannelRef = useRef(null);
  const syncTimerRef = useRef(null);

  const [form, setForm] = useState(() => buildFormFromSettings(settings));
  const [syncingAppearance, setSyncingAppearance] = useState(false);

  // Sinkronkan jika settings dari parent berubah (hindari overwrite saat user sedang mengedit)
  useEffect(() => {
    if (!settings) return;
    setForm((prev) => ({
      ...buildFormFromSettings(settings),
      active_theme: prev.active_theme || settings.active_theme || 'emerald_gold',
      active_layout: prev.active_layout || settings.active_layout || 'classic_bottom',
    }));
  }, [settings?.id, settings?.updated_at]);

  // Subscribe BroadcastChannel lokal + WebSocket Supabase sekali saja
  useEffect(() => {
    try {
      const bc = new BroadcastChannel('ibnul-qoyyim-tv-appearance');
      appearanceChannelRef.current = bc;
    } catch {
      appearanceChannelRef.current = null;
    }

    if (supabase) {
      const channel = supabase.channel('masjid-tv-control', {
        config: { broadcast: { self: false, ack: false } },
      });
      channel.subscribe();
      controlChannelRef.current = channel;

      return () => {
        clearTimeout(syncTimerRef.current);
        appearanceChannelRef.current?.close();
        appearanceChannelRef.current = null;
        supabase.removeChannel(channel);
        controlChannelRef.current = null;
      };
    }

    return () => {
      clearTimeout(syncTimerRef.current);
      appearanceChannelRef.current?.close();
      appearanceChannelRef.current = null;
    };
  }, []);

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleNestedChange = (group, key, value) => {
    setForm((prev) => ({
      ...prev,
      [group]: {
        ...(prev[group] || {}),
        [key]: Number(value) || 0,
      },
    }));
  };

  const handleResetShalatMinutes = () => {
    setForm((prev) => ({
      ...prev,
      shalat_minutes: { ...DEFAULT_SHALAT_MINUTES },
      shalat_duration: DEFAULT_SHALAT_MINUTES.dzuhur,
    }));
  };

  const emitAppearanceInstant = (nextPatch) => {
    const payload = {
      active_theme: nextPatch.active_theme ?? form.active_theme,
      active_layout: nextPatch.active_layout ?? form.active_layout ?? 'classic_bottom',
      updated_at: Date.now(),
    };

    try {
      localStorage.setItem('ibnul_qoyyim_tv_theme', payload.active_theme);
      localStorage.setItem('ibnul_qoyyim_tv_layout', payload.active_layout);
      appearanceChannelRef.current?.postMessage(payload);
    } catch {
      // Abaikan jika WebView membatasi storage/channel
    }

    if (controlChannelRef.current) {
      controlChannelRef.current.send({
        type: 'broadcast',
        event: 'appearance',
        payload,
      });
    }
  };

  const normalizePayload = (draft) => {
    const normalizedShalat = {
      ...DEFAULT_SHALAT_MINUTES,
      ...(draft.shalat_minutes || {}),
    };
    return {
      ...draft,
      shalat_minutes: normalizedShalat,
      shalat_duration: Number(normalizedShalat.dzuhur) || Number(draft.shalat_duration) || 12,
      ramadhan_mode: Boolean(draft.ramadhan_mode),
      hijri_offset: Number(draft.hijri_offset) || 0,
    };
  };

  const scheduleSilentAppearanceSync = (nextForm) => {
    const saver = onSaveSilent || onSave;
    if (!saver) return;

    clearTimeout(syncTimerRef.current);
    setSyncingAppearance(true);
    syncTimerRef.current = setTimeout(() => {
      Promise.resolve(saver(normalizePayload(nextForm)))
        .catch(() => {})
        .finally(() => setSyncingAppearance(false));
    }, 180);
  };

  const handleSelectTheme = (themeId) => {
    const nextForm = { ...form, active_theme: themeId };
    setForm(nextForm);
    emitAppearanceInstant({ active_theme: themeId });
    scheduleSilentAppearanceSync(nextForm);
  };

  const handleSelectLayout = (layoutId) => {
    const nextForm = { ...form, active_layout: layoutId };
    setForm(nextForm);
    emitAppearanceInstant({ active_layout: layoutId });
    scheduleSilentAppearanceSync(nextForm);
  };

  const handleTriggerTest = (mode) => {
    const ts = Date.now();
    setForm((prev) => ({
      ...prev,
      test_mode: mode,
      test_mode_at: ts,
    }));

    if (controlChannelRef.current) {
      controlChannelRef.current.send({
        type: 'broadcast',
        event: 'test_mode',
        payload: { mode, at: ts },
      });
    }
  };

  const handleImageUpload = (e, targetKey, maxMb = 2) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > maxMb * 1024 * 1024) {
      alert(`Ukuran gambar terlalu besar. Maksimal ${maxMb} MB agar cepat tampil di TV.`);
      return;
    }

    const isAlphaAsset = targetKey === 'logo_url' || targetKey === 'qris_url';
    const preserveOriginal =
      file.type === 'image/svg+xml' || (isAlphaAsset && file.type === 'image/png');

    if (preserveOriginal) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          handleChange(targetKey, reader.result);
        }
      };
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const maxWidth =
          targetKey === 'logo_url' ? 400 : targetKey === 'qris_url' ? 700 : 1280;
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);

        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const compressedDataUrl = isAlphaAsset
          ? canvas.toDataURL('image/png')
          : canvas.toDataURL('image/jpeg', 0.72);

        handleChange(targetKey, compressedDataUrl);
      };
      img.src = event.target?.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSetTimika = () => {
    setForm((prev) => ({
      ...prev,
      latitude: -4.5446,
      longitude: 136.8872,
      address: prev.address || 'Timika, Papua Tengah',
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    clearTimeout(syncTimerRef.current);
    emitAppearanceInstant({
      active_theme: form.active_theme,
      active_layout: form.active_layout,
    });
    onSave?.(normalizePayload(form));
  };

  const cardStyle = {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '16px',
    padding: '22px',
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

  const labelStyle = {
    display: 'block',
    fontSize: '12px',
    fontWeight: '700',
    color: '#475569',
    marginBottom: '6px',
  };

  const sectionTitleStyle = {
    margin: '0 0 16px',
    fontSize: '16px',
    fontWeight: '800',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    color: '#0F172A',
  };

  const uploadBtnStyle = {
    backgroundColor: '#ECFDF5',
    color: '#047857',
    border: '1px solid #A7F3D0',
    borderRadius: '10px',
    padding: '10px 16px',
    fontSize: '13px',
    fontWeight: '700',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    cursor: 'pointer',
  };

  const deleteBtnStyle = {
    backgroundColor: '#FFF1F2',
    color: '#E11D48',
    border: 'none',
    borderRadius: '10px',
    padding: '10px 14px',
    fontSize: '13px',
    fontWeight: '700',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    cursor: 'pointer',
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 1. IDENTITAS, UPLOAD LOGO & LOKASI MASJID */}
      <section style={cardStyle}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
          <h3 style={{ ...sectionTitleStyle, margin: 0 }}>
            <MapPin size={19} color="#059669" /> Identitas, Logo & Lokasi Masjid
          </h3>
          <button
            type="button"
            onClick={handleSetTimika}
            style={{
              backgroundColor: '#ECFDF5',
              color: '#047857',
              border: '1px solid #A7F3D0',
              borderRadius: '8px',
              padding: '6px 12px',
              fontSize: '12px',
              fontWeight: '700',
              cursor: 'pointer',
            }}
          >
            Gunakan Titik Timika
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
          <div>
            <label style={labelStyle}>Nama Masjid</label>
            <input
              type="text"
              value={form.name || ''}
              onChange={(e) => handleChange('name', e.target.value)}
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>Alamat / Lokasi</label>
            <input
              type="text"
              value={form.address || ''}
              onChange={(e) => handleChange('address', e.target.value)}
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>Latitude</label>
            <input
              type="number"
              step="any"
              value={form.latitude ?? ''}
              onChange={(e) => handleChange('latitude', e.target.value)}
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>Longitude</label>
            <input
              type="number"
              step="any"
              value={form.longitude ?? ''}
              onChange={(e) => handleChange('longitude', e.target.value)}
              style={inputStyle}
            />
          </div>

          <div style={{ gridColumn: '1 / -1' }}>
            <label style={labelStyle}>Logo Masjid (Upload Gambar PNG / JPG)</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '14px' }}>
              {form.logo_url ? (
                <img
                  src={form.logo_url}
                  alt="Preview Logo"
                  style={{
                    width: '64px',
                    height: '64px',
                    objectFit: 'contain',
                    borderRadius: '12px',
                    border: '1px solid #CBD5E1',
                    backgroundColor: '#F8FAFC',
                    padding: '4px',
                  }}
                />
              ) : (
                <div
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '12px',
                    border: '1px dashed #CBD5E1',
                    backgroundColor: '#F8FAFC',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#94A3B8',
                    fontSize: '11px',
                    textAlign: 'center',
                  }}
                >
                  Belum ada logo
                </div>
              )}

              <label style={uploadBtnStyle}>
                <Upload size={16} />
                {form.logo_url ? 'Ganti Logo' : 'Upload Logo Masjid'}
                <input
                  type="file"
                  accept="image/png, image/jpeg, image/webp, image/svg+xml"
                  onChange={(e) => handleImageUpload(e, 'logo_url', 1.5)}
                  style={{ display: 'none' }}
                />
              </label>

              {form.logo_url && (
                <button
                  type="button"
                  onClick={() => handleChange('logo_url', '')}
                  style={deleteBtnStyle}
                >
                  <Trash2 size={15} /> Hapus Logo
                </button>
              )}
            </div>
            <p style={{ margin: '6px 0 0', fontSize: '11px', color: '#64748B' }}>
              Maksimal 1,5 MB. Jangan lupa klik <strong>Simpan Semua Pengaturan</strong> di bawah setelah memilih file.
            </p>
          </div>
        </div>
      </section>

      {/* 2. MODE RAMADHAN & KALENDER HIJRIAH */}
      <section style={cardStyle}>
        <h3 style={sectionTitleStyle}>
          <MoonStar size={19} color="#059669" /> Mode Ramadhan & Kalender Hijriah
        </h3>

        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '14px',
            fontWeight: '700',
            color: '#0F172A',
            cursor: 'pointer',
            marginBottom: '16px',
          }}
        >
          <input
            type="checkbox"
            checked={Boolean(form.ramadhan_mode)}
            onChange={(e) => handleChange('ramadhan_mode', e.target.checked)}
            style={{ width: '18px', height: '18px', accentColor: '#047857' }}
          />
          Aktifkan Tampilan Khusus Ramadhan di Layar TV
        </label>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
          <div>
            <label style={labelStyle}>Tanggal Mulai 1 Ramadhan</label>
            <input
              type="date"
              value={form.ramadhan_start_date || '2027-02-08'}
              onChange={(e) => handleChange('ramadhan_start_date', e.target.value)}
              style={inputStyle}
            />
            <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#64748B' }}>
              Dipakai untuk menampilkan label “Ramadhan Hari ke-X” saat Mode Ramadhan aktif.
            </p>
          </div>

          <div>
            <label style={labelStyle}>Koreksi Kalender Hijriah (± Hari)</label>
            <input
              type="number"
              min="-3"
              max="3"
              value={form.hijri_offset ?? 0}
              onChange={(e) => handleChange('hijri_offset', Number(e.target.value) || 0)}
              style={inputStyle}
            />
            <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#64748B' }}>
              Atur -1 atau +1 jika tanggal Hijriah di TV berbeda dengan hasil sidang isbat/rukyat setempat.
            </p>
          </div>
        </div>
      </section>

      {/* 3. UPLOAD QRIS INFAQ & SEDEKAH */}
      <section style={cardStyle}>
        <h3 style={sectionTitleStyle}>
          <QrCode size={19} color="#059669" /> QRIS Infaq & Sedekah Masjid (Layar TV)
        </h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '16px' }}>
          {form.qris_url ? (
            <img
              src={form.qris_url}
              alt="Preview QRIS"
              style={{
                width: '100px',
                height: '100px',
                objectFit: 'contain',
                borderRadius: '12px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
                padding: '6px',
              }}
            />
          ) : (
            <div
              style={{
                width: '100px',
                height: '100px',
                borderRadius: '12px',
                border: '1px dashed #CBD5E1',
                backgroundColor: '#F8FAFC',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#94A3B8',
                fontSize: '11px',
                textAlign: 'center',
                padding: '8px',
              }}
            >
              Belum ada QRIS
            </div>
          )}

          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '6px' }}>
              <label style={uploadBtnStyle}>
                <Upload size={16} />
                {form.qris_url ? 'Ganti Gambar QRIS' : 'Upload Gambar QRIS'}
                <input
                  type="file"
                  accept="image/png, image/jpeg, image/webp"
                  onChange={(e) => handleImageUpload(e, 'qris_url', 2)}
                  style={{ display: 'none' }}
                />
              </label>

              {form.qris_url && (
                <button
                  type="button"
                  onClick={() => handleChange('qris_url', '')}
                  style={deleteBtnStyle}
                >
                  <Trash2 size={15} /> Hapus QRIS
                </button>
              )}
            </div>
            <p style={{ margin: 0, fontSize: '12px', color: '#64748B' }}>
              Upload gambar QRIS masjid (PNG/JPG, maks 2 MB). Jika diisi, otomatis tampil permanen di sisi kanan TV Display agar mudah di-scan jamaah.
            </p>
          </div>
        </div>
      </section>

      {/* 4. SPARE ADZAN, DURASI IQOMAH, MODE SHOLAT & KALIBRASI WAKTU SHOLAT */}
      <section style={cardStyle}>
        <h3 style={sectionTitleStyle}>
          <Clock size={19} color="#059669" /> Spare Adzan, Durasi Iqomah, Mode Sholat & Kalibrasi Jadwal
        </h3>

        <p style={{ margin: '0 0 10px', fontSize: '12px', fontWeight: '700', color: '#64748B' }}>
          DURASI HITUNG MUNDUR IQOMAH (MENIT)
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '12px', marginBottom: '20px' }}>
          {PRAYER_LIST.map((p) => (
            <div key={`iqomah-${p.id}`}>
              <label style={labelStyle}>{p.label}</label>
              <input
                type="number"
                min="1"
                max="30"
                value={form.iqomah_minutes?.[p.id] ?? 10}
                onChange={(e) => handleNestedChange('iqomah_minutes', p.id, e.target.value)}
                style={inputStyle}
              />
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
          <p style={{ margin: 0, fontSize: '12px', fontWeight: '700', color: '#64748B' }}>
            DURASI LAYAR MODE SHOLAT PER WAKTU (MENIT)
          </p>
          <button
            type="button"
            onClick={handleResetShalatMinutes}
            style={{
              backgroundColor: '#F1F5F9',
              color: '#334155',
              border: '1px solid #CBD5E1',
              borderRadius: '8px',
              padding: '4px 10px',
              fontSize: '11px',
              fontWeight: '700',
              cursor: 'pointer',
            }}
          >
            Reset Durasi Sholat
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '12px', marginBottom: '20px' }}>
          {PRAYER_LIST.map((p) => (
            <div key={`shalat-${p.id}`}>
              <label style={labelStyle}>{p.id === 'dzuhur' ? "Dzuhur / Jum'at" : p.label}</label>
              <input
                type="number"
                min="1"
                max="90"
                value={form.shalat_minutes?.[p.id] ?? DEFAULT_SHALAT_MINUTES[p.id]}
                onChange={(e) => handleNestedChange('shalat_minutes', p.id, Math.max(1, Number(e.target.value) || 1))}
                style={inputStyle}
              />
            </div>
          ))}
        </div>

        <p style={{ margin: '0 0 10px', fontSize: '12px', fontWeight: '700', color: '#64748B' }}>
          KOREKSI / KALIBRASI WAKTU SHOLAT (± MENIT)
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '12px', marginBottom: '20px' }}>
          {PRAYER_LIST.map((p) => (
            <div key={`cal-${p.id}`}>
              <label style={labelStyle}>{p.label}</label>
              <input
                type="number"
                min="-15"
                max="15"
                value={form.prayer_calibration?.[p.id] ?? 0}
                onChange={(e) => handleNestedChange('prayer_calibration', p.id, e.target.value)}
                style={inputStyle}
              />
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
          <div>
            <label style={labelStyle}>Spare Waktu Adzan (Menit)</label>
            <input
              type="number"
              min="1"
              max="15"
              value={form.adzan_minutes ?? 3}
              onChange={(e) => handleChange('adzan_minutes', Math.max(1, Number(e.target.value) || 3))}
              style={inputStyle}
            />
            <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#64748B' }}>
              Durasi layar “Waktu Adzan” sebelum otomatis masuk hitung mundur Iqomah.
            </p>
          </div>
        </div>
      </section>

      {/* 5. INFO PETUGAS SHOLAT JUM'AT */}
      <section style={cardStyle}>
        <h3 style={sectionTitleStyle}>
          <CalendarDays size={19} color="#059669" /> Petugas Sholat Jum'at
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
          <div>
            <label style={labelStyle}>Khatib</label>
            <input
              type="text"
              value={form.jumat_khatib || ''}
              onChange={(e) => handleChange('jumat_khatib', e.target.value)}
              placeholder="Contoh: Ustadz Fulan"
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>Imam</label>
            <input
              type="text"
              value={form.jumat_imam || ''}
              onChange={(e) => handleChange('jumat_imam', e.target.value)}
              placeholder="Contoh: Ustadz Fulan"
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>Muadzin</label>
            <input
              type="text"
              value={form.jumat_muadzin || ''}
              onChange={(e) => handleChange('jumat_muadzin', e.target.value)}
              placeholder="Contoh: Akhi Fulan"
              style={inputStyle}
            />
          </div>
        </div>
      </section>

      {/* 6. RUNNING TEXT */}
      <section style={cardStyle}>
        <h3 style={sectionTitleStyle}>
          <Megaphone size={19} color="#059669" /> Teks Berjalan (Running Text TV)
        </h3>
        <textarea
          rows={3}
          value={form.running_text || ''}
          onChange={(e) => handleChange('running_text', e.target.value)}
          placeholder="Tulis pengumuman, jadwal kajian, atau himbauan shaf..."
          style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.5 }}
        />
      </section>

      {/* 7. TEMA WARNA TV DISPLAY */}
      <section style={cardStyle}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
          <h3 style={{ ...sectionTitleStyle, margin: 0 }}>
            <Palette size={19} color="#059669" /> Pilih Tema Warna TV Display
          </h3>
          {syncingAppearance && (
            <span style={{ fontSize: '12px', fontWeight: '700', color: '#047857' }}>
              Menyinkronkan ke DB...
            </span>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px' }}>
          {THEME_OPTIONS.map((t) => {
            const active = form.active_theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelectTheme(t.id)}
                style={{
                  padding: '14px',
                  borderRadius: '14px',
                  border: active ? '2px solid #047857' : '1px solid #CBD5E1',
                  backgroundColor: active ? '#ECFDF5' : '#FFFFFF',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', marginBottom: '10px' }}>
                  <span
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '999px',
                      backgroundColor: t.swatch[0],
                      border: '2px solid #FFFFFF',
                      boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
                    }}
                  />
                  <span
                    style={{
                      width: '22px',
                      height: '22px',
                      borderRadius: '999px',
                      backgroundColor: t.swatch[1],
                      border: '2px solid #FFFFFF',
                      marginLeft: '-10px',
                      boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
                    }}
                  />
                </div>
                <p style={{ margin: 0, fontSize: '13px', fontWeight: '700', color: '#0F172A' }}>
                  {t.name}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 7B. PILIH TEMPLATE LAYOUT TV DISPLAY */}
      <section style={cardStyle}>
        <h3 style={sectionTitleStyle}>
          <Tv size={19} color="#059669" /> Pilih Template Layout TV Display
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
          {LAYOUT_OPTIONS.map((l) => {
            const active = (form.active_layout || 'classic_bottom') === l.id;
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => handleSelectLayout(l.id)}
                style={{
                  padding: '14px',
                  borderRadius: '14px',
                  border: active ? '2px solid #047857' : '1px solid #CBD5E1',
                  backgroundColor: active ? '#ECFDF5' : '#FFFFFF',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <p style={{ margin: 0, fontSize: '13px', fontWeight: '800', color: '#0F172A' }}>
                  {l.name}
                </p>
                <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#64748B', lineHeight: 1.35 }}>
                  {l.desc}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 8. UPLOAD BACKGROUND FOTO / VIDEO & PENGATURAN LAYAR TV */}
      <section style={cardStyle}>
        <h3 style={sectionTitleStyle}>
          <ImageIcon size={19} color="#059669" /> Background & Pengaturan Layar TV
        </h3>

        <div style={{ marginBottom: '18px' }}>
          <label style={labelStyle}>Foto Background TV Display (Upload Gambar PNG / JPG)</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '14px' }}>
            {form.background_url ? (
              <img
                src={form.background_url}
                alt="Preview Background"
                style={{
                  width: '128px',
                  height: '72px',
                  objectFit: 'cover',
                  borderRadius: '12px',
                  border: '1px solid #CBD5E1',
                }}
              />
            ) : (
              <div
                style={{
                  width: '128px',
                  height: '72px',
                  borderRadius: '12px',
                  border: '1px dashed #CBD5E1',
                  backgroundColor: '#F8FAFC',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#94A3B8',
                  fontSize: '11px',
                  textAlign: 'center',
                }}
              >
                Background default
              </div>
            )}

            <label style={uploadBtnStyle}>
              <Upload size={16} />
              {form.background_url ? 'Ganti Background' : 'Upload Background TV'}
              <input
                type="file"
                accept="image/png, image/jpeg, image/webp"
                onChange={(e) => handleImageUpload(e, 'background_url', 2.5)}
                style={{ display: 'none' }}
              />
            </label>

            {form.background_url && (
              <button
                type="button"
                onClick={() => handleChange('background_url', '')}
                style={deleteBtnStyle}
              >
                <Trash2 size={15} /> Kembali ke Default
              </button>
            )}
          </div>
          <p style={{ margin: '6px 0 0', fontSize: '11px', color: '#64748B' }}>
            Disarankan rasio mendatar (16:9), maksimal 2,5 MB.
          </p>
        </div>

        <div style={{ marginBottom: '18px' }}>
          <label style={labelStyle}>URL Video Background TV (Opsional — .mp4 / .webm)</label>
          <input
            type="url"
            value={form.background_video_url || ''}
            onChange={(e) => handleChange('background_video_url', e.target.value)}
            placeholder="https://.../video-masjid.mp4 (kosongkan jika pakai foto)"
            style={inputStyle}
          />
          <p style={{ margin: '6px 0 0', fontSize: '11px', color: '#64748B' }}>
            Jika diisi, video otomatis diputar berulang (loop, tanpa suara) menggantikan foto background. Disarankan file `.mp4` ringan (1080p, di bawah 15 MB) dari Supabase Storage atau hosting publik.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px', marginBottom: '16px' }}>
          <div>
            <label style={labelStyle}>Kecepatan Pergantian Slide Info (Detik)</label>
            <input
              type="number"
              min="4"
              max="60"
              value={form.slide_interval_seconds ?? 8}
              onChange={(e) => handleChange('slide_interval_seconds', Number(e.target.value) || 8)}
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Durasi Khusus Slide Laporan Kas & Saldo (Detik)</label>
            <input
              type="number"
              min="5"
              max="120"
              value={form.finance_slide_seconds ?? 20}
              onChange={(e) => handleChange('finance_slide_seconds', Number(e.target.value) || 20)}
              style={inputStyle}
            />
            <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#64748B' }}>
              Agar teks berjalan rincian pemasukan & pengeluaran terbaca tuntas.
            </p>
          </div>
        </div>

        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '14px',
            fontWeight: '600',
            color: '#1E293B',
            cursor: 'pointer',
          }}
        >
          <input
            type="checkbox"
            checked={Boolean(form.show_finance_on_tv)}
            onChange={(e) => handleChange('show_finance_on_tv', e.target.checked)}
            style={{ width: '18px', height: '18px', accentColor: '#047857' }}
          />
          <MonitorCog size={17} color="#047857" /> Tampilkan laporan kas & saldo di layar TV
        </label>
      </section>

      {/* 9. SIMULASI & TES LAYAR TV */}
      <section style={cardStyle}>
        <h3 style={sectionTitleStyle}>
          <Tv size={19} color="#059669" /> Simulasi & Tes Layar TV
        </h3>
        <p style={{ margin: '0 0 14px', fontSize: '13px', color: '#64748B' }}>
          Klik salah satu tombol di bawah untuk menguji tampilan langsung di layar TV masjid secara real-time. Klik <strong>Reset / Kembali Normal</strong> setelah selesai.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          <button
            type="button"
            onClick={() => handleTriggerTest('adzan')}
            style={{
              backgroundColor: form.test_mode === 'adzan' ? '#B45309' : '#FEF3C7',
              color: form.test_mode === 'adzan' ? '#FFFFFF' : '#92400E',
              border: '1px solid #F59E0B',
              borderRadius: '10px',
              padding: '10px 16px',
              fontSize: '13px',
              fontWeight: '700',
              cursor: 'pointer',
            }}
          >
            Tes Adzan (10d)
          </button>

          <button
            type="button"
            onClick={() => handleTriggerTest('iqomah')}
            style={{
              backgroundColor: form.test_mode === 'iqomah' ? '#047857' : '#ECFDF5',
              color: form.test_mode === 'iqomah' ? '#FFFFFF' : '#065F46',
              border: '1px solid #10B981',
              borderRadius: '10px',
              padding: '10px 16px',
              fontSize: '13px',
              fontWeight: '700',
              cursor: 'pointer',
            }}
          >
            Tes Iqomah (10d)
          </button>

          <button
            type="button"
            onClick={() => handleTriggerTest('shalat')}
            style={{
              backgroundColor: form.test_mode === 'shalat' ? '#1E293B' : '#F1F5F9',
              color: form.test_mode === 'shalat' ? '#FFFFFF' : '#334155',
              border: '1px solid #94A3B8',
              borderRadius: '10px',
              padding: '10px 16px',
              fontSize: '13px',
              fontWeight: '700',
              cursor: 'pointer',
            }}
          >
            Tes Mode Shalat
          </button>

          <button
            type="button"
            onClick={() => handleTriggerTest('khutbah')}
            style={{
              backgroundColor: form.test_mode === 'khutbah' ? '#064E3B' : '#D1FAE5',
              color: form.test_mode === 'khutbah' ? '#FFFFFF' : '#064E3B',
              border: '1px solid #059669',
              borderRadius: '10px',
              padding: '10px 16px',
              fontSize: '13px',
              fontWeight: '700',
              cursor: 'pointer',
            }}
          >
            Tes Khutbah Jum'at
          </button>

          <button
            type="button"
            onClick={() => handleTriggerTest('none')}
            style={{
              backgroundColor: '#FFF1F2',
              color: '#BE123C',
              border: '1px solid #FDA4AF',
              borderRadius: '10px',
              padding: '10px 16px',
              fontSize: '13px',
              fontWeight: '700',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
            }}
          >
            <RotateCcw size={15} /> Reset / Kembali Normal
          </button>
        </div>

        {form.test_mode && form.test_mode !== 'none' && (
          <p style={{ margin: '10px 0 0', fontSize: '12px', fontWeight: '700', color: '#B45309' }}>
            Mode simulasi aktif: <span style={{ textTransform: 'uppercase' }}>{form.test_mode}</span>
          </p>
        )}
      </section>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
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
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
            boxShadow: '0 4px 10px rgba(4,120,87,0.2)',
          }}
        >
          <Save size={17} /> Simpan Semua Pengaturan
        </button>
      </div>
    </form>
  );
}