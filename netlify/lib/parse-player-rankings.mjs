import { parse } from 'parse5';
import { sourceClass, topCount } from './player-rankings-cache.mjs';

function descendants(node, tag) {
  return (node.childNodes ?? []).flatMap((child) => [
    ...(child.tagName === tag ? [child] : []),
    ...descendants(child, tag),
  ]);
}

function text(node) {
  return node.nodeName === '#text' ? node.value : (node.childNodes ?? []).map(text).join('');
}

function cells(row, tag) {
  return row.childNodes.filter((node) => node.tagName === tag).map((node) => text(node).replace(/\s+/g, ' ').trim());
}

export function parsePlayerRankings(html) {
  const [main] = descendants(parse(html), 'main');
  const expectedTitle = new RegExp(`^Top Football Prospects in Louisiana\\s*[-–—]\\s*Class of ${sourceClass}$`, 'i');
  if (!main || !descendants(main, 'h1').some((heading) => expectedTitle.test(text(heading).trim()))) {
    throw new Error('Dandy Don returned an unexpected rankings page.');
  }

  const expectedColumns = ['No.', 'Name', 'Pos.', 'Ht/Wt', 'School/Origin'];
  const tables = descendants(main, 'table').map((table) => descendants(table, 'tr'));
  const matching = tables.filter((rows) => rows.some((row) => {
    const headers = cells(row, 'th');
    return expectedColumns.every((column, index) => headers[index] === column);
  }));
  if (matching.length !== 1) throw new Error('Could not identify a single Dandy Don rankings table.');

  const players = [];
  for (const row of matching[0]) {
    const [rankText, name, position, size, school] = cells(row, 'td');
    if (!/^\d+\.?$/.test(rankText ?? '')) continue;
    const rank = Number.parseInt(rankText, 10);
    if (rank < 1 || rank > topCount) continue;
    const measurements = size?.match(/^(\d+)'(\d+)"\s*,\s*(\d+)$/);
    if (!name || !position || !school || size === undefined || (size && !measurements)) {
      throw new Error(`Dandy Don returned an incomplete or malformed row at rank ${rank}.`);
    }
    const [, feet, inches, weight] = measurements ?? [];
    players.push({ rank, name, school, position: position.toUpperCase(), height: feet ? `${feet}-${inches}` : '', weight: weight ?? '' });
  }

  players.sort((left, right) => left.rank - right.rank);
  const identities = new Set(players.map(({ name, school }) => `${name.toLowerCase()}\n${school.toLowerCase()}`));
  if (players.length !== topCount || players.some(({ rank }, index) => rank !== index + 1) || identities.size !== topCount) {
    throw new Error(`Dandy Don did not return ${topCount} uniquely ranked players.`);
  }
  return players;
}
