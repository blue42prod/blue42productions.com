import { getStore } from '@netlify/blobs';

export const sourceUrl = 'https://www.dandydon.com/prospects/2027/';
export const sourceClass = '2027';
export const topCount = 42;
export const snapshotKey = `class-of-${sourceClass}-top-${topCount}`;

export function rankingsStore() {
  return getStore({ name: 'dandy-don-rankings', consistency: 'strong' });
}
