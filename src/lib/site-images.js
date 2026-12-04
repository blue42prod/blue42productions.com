const canResize = (source) => typeof source === 'string'
  && /^\/(?![/\\])[^?#]+\.(?:avif|gif|jpe?g|png|webp)(?:[?#]|$)/i.test(source)
  && !source.startsWith('/.netlify/');

export const cardSizes = '(min-width: 1120px) 480px, (min-width: 680px) 44vw, 88vw';
export const pageSizes = '(min-width: 1120px) 1010px, 88vw';

export function imageUrl(source, width) {
  return canResize(source) ? `/.netlify/images?url=${encodeURIComponent(source)}&w=${width}&q=75` : source;
}

export function imageSet(source, widths) {
  if (!canResize(source)) return undefined;
  return widths.map((width) => `${imageUrl(source, width)} ${width}w`).join(', ');
}
