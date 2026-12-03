import { rankingsStore, snapshotKey, sourceClass, sourceUrl, topCount } from '../../netlify/lib/player-rankings-cache.mjs';

const nameKey = (name) => String(name ?? '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const schoolAliases = new Map([
  ['catholicbr', 'catholicbatonrouge'], ['centralbr', 'batonrougecentral'], ['northwest', 'northwestopelousas'],
  ['evangelchristian', 'evangelchristianacademy'], ['calvarybaptist', 'calvarybaptistacademy'],
]);
const schoolKey = (school) => {
  const key = nameKey(String(school ?? '').replace(/\s+high school$/i, ''));
  return schoolAliases.get(key) ?? key;
};

const playerKey = (player) => `${nameKey(player.name)}:${player.classYear ?? ''}`;

export function addRankingMetadata(players, editorial, schools) {
  const editorialPlayers = new Map((editorial?.players ?? []).map((player) => [playerKey(player), player]));
  const metadataBySchool = new Map(schools.map((school) => [schoolKey(school.title), {
    region: school.region, division: school.lhsaaDivision, selectStatus: school.selectStatus, color: school.color,
  }]));
  for (const player of editorial?.players ?? []) {
    const key = schoolKey(player.school);
    const metadata = metadataBySchool.get(key) ?? {};
    metadataBySchool.set(key, {
      ...metadata,
      region: player.region || metadata.region,
      division: player.division || metadata.division,
      selectStatus: player.selectStatus ?? metadata.selectStatus,
    });
  }

  return players.map((player) => {
    const existing = editorialPlayers.get(playerKey(player));
    const key = schoolKey(player.school);
    const presentation = existing && schoolKey(existing.school) === key ? existing : {};
    return { ...metadataBySchool.get(key), ...presentation, ...player };
  });
}

export async function loadSyncedRankings(editorial, schools, waitForSyncAfter) {
  let snapshot;
  try {
    snapshot = await rankingsStore().get(snapshotKey, { type: 'json' });
  } catch {
    console.warn('Could not read the synced player rankings; using the published site fallback.');
    return null;
  }
  if (!Array.isArray(snapshot?.players) || snapshot.players.length !== topCount) return null;
  if (waitForSyncAfter && !(Date.parse(snapshot.checkedAt) > Date.parse(waitForSyncAfter))) return null;

  return {
    title: `Louisiana Class of ${sourceClass} Player Rankings`,
    playerSourceName: 'Dandy Don’s LSU Sporting News',
    playerSourceUrl: sourceUrl,
    players: addRankingMetadata(snapshot.players.map((player) => ({ ...player, classYear: sourceClass })), editorial, schools),
  };
}
