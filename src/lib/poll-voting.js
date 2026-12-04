import { createHash } from 'node:crypto';

export function pollVotingKey(poll) {
  const choices = (poll.options || []).map(({ label, school }) => [
    String(label ?? '').trim().replace(/\s+/g, ' '),
    poll.kind === 'game' ? '' : String(school ?? '').trim().replace(/\s+/g, ' '),
  ]);
  const round = JSON.stringify([poll.slug, poll.kind, poll.week, choices]);
  return `v2-${createHash('sha256').update(round).digest('hex')}`;
}
