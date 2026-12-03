import { parsePlayerRankings } from '../lib/parse-player-rankings.mjs';
import { rankingsStore, snapshotKey, sourceUrl } from '../lib/player-rankings-cache.mjs';

export default async () => {
  const response = await fetch(sourceUrl, {
    redirect: 'error',
    signal: AbortSignal.timeout(12_000),
    headers: { accept: 'text/html', 'user-agent': 'Blue42Productions-RankingsSync/1.0' },
  });
  if (!response.ok) throw new Error(`Dandy Don rankings request failed (${response.status}).`);

  const players = parsePlayerRankings(await response.text());
  const store = rankingsStore();
  const previous = await store.get(snapshotKey, { type: 'json' });
  await store.setJSON(snapshotKey, { players, checkedAt: new Date().toISOString() });
  if (JSON.stringify(previous?.players) !== JSON.stringify(players)) {
    console.info('Published the updated Dandy Don player rankings.');
  } else {
    console.info('Dandy Don player rankings are unchanged.');
  }
};

export const config = { schedule: '0 15 * * 1' };
