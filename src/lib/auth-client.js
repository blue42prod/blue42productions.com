// Shared browser auth helper. Imported by the header menu and the account/admin pages,
// so the email-link callback (confirm, password reset) is handled exactly once per page load.
import { getUser, handleAuthCallback, onAuthChange } from '@netlify/identity';

export const ready = (async () => {
  if (location.hash.startsWith('#invite_token=') && !/^\/account\/?$/.test(location.pathname)) {
    location.replace('/account/' + location.hash);
    return { user: null, callback: null };
  }
  let callback = null;
  try { callback = await handleAuthCallback(); } catch (e) { callback = { type: 'error', message: e && e.message }; }
  const user = await getUser();
  return { user, callback };
})();

export async function api(path, opts = {}) {
  await getUser(); // refreshes the session cookie if it's about to expire
  const r = await fetch(path, { credentials: 'same-origin', ...opts, headers: { 'content-type': 'application/json', ...(opts.headers || {}) } });
  let data = {};
  try { data = await r.json(); } catch {}
  if (!r.ok) throw Object.assign(new Error(data.error || 'Something went wrong. Try again.'), { status: r.status });
  return data;
}

export { onAuthChange };
export const TOPICS = [
  ['polls', 'Weekly poll results'],
  ['top5', 'Top 5 player stats'],
  ['photos', 'Photos of the Week'],
  ['news', 'Other news and updates'],
];
