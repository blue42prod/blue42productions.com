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
