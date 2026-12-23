import type { APIRoute } from 'astro';
import { getStore } from '@netlify/blobs';
import { getUser } from '@netlify/identity';
import { loadCreatorProfile } from '../../../../lib/creator-records';
import { creatorRoles } from '../../../../lib/creator-editor.js';

export const prerender = false;

export const GET: APIRoute = async ({ params, url }) => {
  const { slug, id } = params;
  const missing = () => new Response(null, { status: 404 });
  if (!slug || !id || !/^[a-f0-9-]{36}$/.test(id)) return missing();
  const profile = await loadCreatorProfile(slug);
  if (!profile) return missing();
  const published = [profile.image, profile.cover, ...(profile.portfolio || [])
    .filter((photo) => photo.permission === true).map((photo) => photo.image)].includes(url.pathname);
  if (!published) {
    const user = await getUser();
    if (!creatorRoles(user).includes(slug) && !user?.roles?.includes('admin')) return missing();
  }
  const image = await getStore('creator-photos').get(`${slug}/${id}`, { type: 'stream' });
  return image ? new Response(image, {
    headers: { 'Content-Type': 'image/jpeg', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' },
  }) : missing();
};
