export function getHijriDateString(date = new Date(), offsetDays = 0) {
  const adjusted = new Date(date.getTime() + offsetDays * 86400000);
  try {
    return new Intl.DateTimeFormat('id-ID-u-ca-islamic', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(adjusted);
  } catch {
    return '';
  }
}

export function getGregorianDateString(date = new Date()) {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}