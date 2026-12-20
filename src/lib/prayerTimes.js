const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;

function fixAngle(a) {
  return a - 360 * Math.floor(a / 360);
}

function fixHour(a) {
  return a - 24 * Math.floor(a / 24);
}

function julianDate(year, month, day) {
  if (month <= 2) {
    year -= 1;
    month += 12;
  }
  const A = Math.floor(year / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + B - 1524.5;
}

function sunPosition(jd) {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * Math.sin(g * D2R) + 0.02 * Math.sin(2 * g * D2R));
  const e = 23.439 - 0.00000036 * D;
  const RA = (Math.atan2(Math.cos(e * D2R) * Math.sin(L * D2R), Math.cos(L * D2R)) * R2D) / 15;
  const d = Math.asin(Math.sin(e * D2R) * Math.sin(L * D2R)) * R2D;
  const EqT = q / 15 - fixHour(RA);
  return { declination: d, equation: EqT };
}

function computeTime(jd, angle, lat, lng, tz, isMorning) {
  const { declination, equation } = sunPosition(jd);
  const noon = fixHour(12 + tz - lng / 15 - equation);
  const cosH =
    (-Math.sin(angle * D2R) - Math.sin(lat * D2R) * Math.sin(declination * D2R)) /
    (Math.cos(lat * D2R) * Math.cos(declination * D2R));

  if (cosH > 1 || cosH < -1) return noon;
  const t = (Math.acos(cosH) * R2D) / 15;
  return isMorning ? noon - t : noon + t;
}

function computeAsr(jd, lat, lng, tz, factor = 1) {
  const { declination, equation } = sunPosition(jd);
  const noon = fixHour(12 + tz - lng / 15 - equation);
  const angle = Math.atan(1 / (factor + Math.tan(Math.abs(lat - declination) * D2R))) * R2D;
  const cosH =
    (Math.sin(angle * D2R) - Math.sin(lat * D2R) * Math.sin(declination * D2R)) /
    (Math.cos(lat * D2R) * Math.cos(declination * D2R));

  if (cosH > 1 || cosH < -1) return noon;
  return noon + (Math.acos(cosH) * R2D) / 15;
}

function hoursToHHMM(hours, offsetMinutes = 0) {
  let totalMinutes = Math.round(hours * 60) + offsetMinutes;
  totalMinutes = ((totalMinutes % 1440) + 1440) % 1440;
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const mm = String(totalMinutes % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function calculatePrayerTimes({
  date = new Date(),
  latitude = -4.5444,
  longitude = 136.8872,
  timezoneOffset = 9, // WIT = UTC+9
  offsets = { imsak: 0, subuh: 2, syuruq: 0, dzuhur: 2, ashar: 2, maghrib: 2, isya: 2 },
}) {
  const jd = julianDate(date.getFullYear(), date.getMonth() + 1, date.getDate()) - longitude / (15 * 24);
  const { equation } = sunPosition(jd);
  const noon = fixHour(12 + timezoneOffset - longitude / 15 - equation);

  const subuh = computeTime(jd, 20, latitude, longitude, timezoneOffset, true);
  const syuruq = computeTime(jd, 0.833, latitude, longitude, timezoneOffset, true);
  const dzuhur = noon;
  const ashar = computeAsr(jd, latitude, longitude, timezoneOffset, 1);
  const maghrib = computeTime(jd, 0.833, latitude, longitude, timezoneOffset, false);
  const isya = computeTime(jd, 18, latitude, longitude, timezoneOffset, false);

  const subuhOffset = offsets.subuh ?? 2;
  const imsakOffset = offsets.imsak ?? 0;

  return [
    { key: 'imsak', label: 'Imsak', time: hoursToHHMM(subuh, subuhOffset - 10 + imsakOffset) },
    { key: 'subuh', label: 'Subuh', time: hoursToHHMM(subuh, subuhOffset) },
    { key: 'syuruq', label: 'Terbit', time: hoursToHHMM(syuruq, offsets.syuruq ?? 0) },
    { key: 'dzuhur', label: date.getDay() === 5 ? "Jum'at" : 'Dzuhur', time: hoursToHHMM(dzuhur, offsets.dzuhur ?? 2) },
    { key: 'ashar', label: 'Ashar', time: hoursToHHMM(ashar, offsets.ashar ?? 2) },
    { key: 'maghrib', label: 'Maghrib', time: hoursToHHMM(maghrib, offsets.maghrib ?? 2) },
    { key: 'isya', label: 'Isya', time: hoursToHHMM(isya, offsets.isya ?? 2) },
  ];
}

export function getPrayerState(now, prayerList, iqomahDurations = {}, blankDurationMin = 10) {
  const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  // Imsak dan Terbit (syuruq) tidak memicu layar adzan/iqomah
  const obligatory = prayerList.filter((p) => p.key !== 'syuruq' && p.key !== 'imsak');

  for (const p of obligatory) {
    const [hh, mm] = p.time.split(':').map(Number);
    const pSec = hh * 3600 + mm * 60;
    const iqomahSec = (iqomahDurations[p.key] ?? 10) * 60;
    const blankSec = blankDurationMin * 60;
    const diff = nowSec - pSec;

    if (diff < 0 && diff >= -300) {
      return { state: 'pra_adzan', prayer: p, remainingSec: Math.abs(diff) };
    }
    if (diff >= 0 && diff < 180) {
      return { state: 'adzan', prayer: p, remainingSec: 180 - diff };
    }
    if (diff >= 180 && diff < 180 + iqomahSec) {
      return { state: 'iqomah', prayer: p, remainingSec: 180 + iqomahSec - diff };
    }
    if (diff >= 180 + iqomahSec && diff < 180 + iqomahSec + blankSec) {
      return { state: 'shalat', prayer: p, remainingSec: 180 + iqomahSec + blankSec - diff };
    }
  }

  const nextPrayer =
    obligatory.find((p) => {
      const [hh, mm] = p.time.split(':').map(Number);
      return hh * 3600 + mm * 60 > nowSec;
    }) || obligatory[0];

  const [nh, nm] = nextPrayer.time.split(':').map(Number);
  let rem = nh * 3600 + nm * 60 - nowSec;
  if (rem < 0) rem += 86400;

  return { state: 'normal', prayer: nextPrayer, remainingSec: rem };
}