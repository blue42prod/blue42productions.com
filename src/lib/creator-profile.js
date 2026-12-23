export function creatorAccent(value) {
  return /^#[0-9a-f]{6}$/i.test(value ?? '') ? `--creator-accent:${value}` : undefined;
}

export function creatorUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
  } catch {
    return undefined;
  }
}

export function creatorNumber(value) {
  if (value == null || String(value).trim() === '') return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

export function creatorPhone(value) {
  const phone = String(value ?? '').replace(/[\s().-]/g, '');
  return /^\+?\d{7,15}$/.test(phone) ? phone : undefined;
}

export function milesBetween(origin, target) {
  const radians = (degrees) => degrees * Math.PI / 180;
  const latitude = radians(target.lat - origin.lat);
  const longitude = radians(target.lon - origin.lon);
  const a = Math.sin(latitude / 2) ** 2
    + Math.cos(radians(origin.lat)) * Math.cos(radians(target.lat)) * Math.sin(longitude / 2) ** 2;
  return 3958.76 * 2 * Math.asin(Math.sqrt(Math.min(1, a)));
}
