import type { APIRoute } from 'astro';
import { getUser } from '@netlify/identity';
import { getStore } from '@netlify/blobs';
import { db } from '../../../db/index';
import { creatorProfiles } from '../../../db/schema';
import { creators, regions } from '../../lib/data.js';
import { loadCreatorProfile } from '../../lib/creator-records';
import { creatorRoles, days, payments, services } from '../../lib/creator-editor.js';
import { creatorNumber, creatorUrl, creatorPhone } from '../../lib/creator-profile.js';

export const prerender = false;
const reply = (data: object, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const text = (value: unknown, limit = 150) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
const number = (value: unknown, min: number, max: number) => {
  const n = creatorNumber(value);
  return n !== undefined && n >= min && n <= max ? n : null;
};
const imagePath = (value: unknown, slug: string) => {
  const path = text(value, 300);
  if (/^\/uploads\/[\w.%-]+$/.test(path) && !path.includes('..')) return path;
  const prefix = `/api/creator-photo/${slug}/`;
  return path.startsWith(prefix) && /^[a-f0-9-]{36}$/.test(path.slice(prefix.length)) ? path : '';
};

export const ALL: APIRoute = async ({ request, url }) => {
  const user = await getUser();
  if (!user) return reply({ error: 'Sign in to edit a creator profile.' }, 401);
  const roles = creatorRoles(user);
  const allowed = creators.filter(({ slug }) => roles.includes(slug) || user.roles?.includes('admin'));
  if (!allowed.length) return reply({ error: 'Your account needs access to a creator profile.' }, 403);
  const slug = url.searchParams.get('slug');
  if (request.method === 'GET' && !slug) return reply({ profiles: allowed.map(({ slug, title }) => ({ slug, title })) });
  if (!slug || !allowed.some((entry) => entry.slug === slug)) return reply({ error: 'You cannot edit this profile.' }, 403);
  if (request.method === 'GET') {
    const { Content, ...profile } = await loadCreatorProfile(slug);
    return reply({ profile });
  }
  if (request.headers.get('origin') !== url.origin) return reply({ error: 'Invalid request origin.' }, 403);
  if (request.method === 'POST') {
    const file = new Uint8Array(await request.arrayBuffer());
    if (file.length < 4 || file.length > 1024 * 1024 || file[0] !== 255 || file[1] !== 216 || file[2] !== 255) {
      return reply({ error: 'Choose a JPEG photo under 1 MB.' }, 400);
    }
    const key = crypto.randomUUID();
    await getStore('creator-photos').set(`${slug}/${key}`, file.buffer);
    return reply({ image: `/api/creator-photo/${slug}/${key}` }, 201);
  }
  if (request.method !== 'PUT') return reply({ error: 'Method not allowed.' }, 405);
  const body = await request.text();
  if (body.length > 32000) return reply({ error: 'Profile is too large.' }, 413);
  let b;
  try { b = JSON.parse(body); } catch { return reply({ error: 'Invalid profile.' }, 400); }
  if (!b || !text(b.title)) return reply({ error: 'Enter your business or profile name.' }, 400);
  const profile: Record<string, unknown> = {};
  for (const field of ['title', 'headline', 'city', 'rates', 'email']) profile[field] = text(b[field]);
  profile.ageGroup = ['adult', 'teen', 'under13'].includes(b.ageGroup) ? b.ageGroup : '';
  profile.bio = text(b.bio, 1800);
  profile.accent = /^#[a-f\d]{6}$/i.test(b.accent) ? b.accent : '';
  for (const field of ['website', 'instagram', 'bookingUrl', 'paymentUrl', 'galleryUrl', 'link']) {
    profile[field] = creatorUrl(text(b[field], 500)) || '';
  }
  for (const field of ['phone', 'textPhone']) profile[field] = creatorPhone(b[field]) || '';
  profile.hideText = b.hideText === true;
  profile.latitude = number(b.latitude, -90, 90);
  profile.longitude = number(b.longitude, -180, 180);
  profile.travelRadius = number(b.travelRadius, 0, 250);
  profile.startingPrice = number(b.startingPrice, 0, 100000);
  profile.regions = regions.map(({ id }) => id).filter((id) => Array.isArray(b.regions) && b.regions.includes(id));
  profile.specialties = Array.isArray(b.specialties) ? b.specialties.slice(0, 12).map((s) => text(s, 60)).filter(Boolean) : [];
  profile.openAvailability = b.openAvailability === true;
  profile.availability = days.filter((day) => Array.isArray(b.availability) && b.availability.includes(day));
  profile.availabilityNote = text(b.availabilityNote, 300);
  profile.links = Array.isArray(b.links) ? b.links.slice(0, 8)
    .map((item) => ({ label: text(item?.label, 40), url: creatorUrl(text(item?.url, 500)) }))
    .filter(({ label, url }) => label && url) : [];
  for (const field of ['image', 'cover']) profile[field] = imagePath(b[field], slug);
  profile.portfolio = Array.isArray(b.portfolio) ? b.portfolio.slice(0, 9)
    .map((p) => ({ image: imagePath(p?.image, slug), alt: text(p?.alt), permission: p?.permission === true }))
    .filter((p) => p.image && p.alt && p.permission) : [];
  profile.paymentMethods = Object.fromEntries(Object.keys(payments).map((key) => [key, text(b.paymentMethods?.[key])]));
  profile.services = Object.fromEntries(Object.keys(services).filter((key) => b.services?.[key]?.enabled === true)
    .map((key) => [key, { enabled: true, price: number(b.services[key].price, 0, 100000) }]));
  profile.playerPricing = b.playerPricing === 'team' ? 'team' : 'flat';
  profile.teamRates = Array.isArray(b.teamRates) ? b.teamRates.slice(0, 8)
    .map((rate) => ({ players: number(rate?.players, 1, 100), price: number(rate?.price, 0, 100000) }))
    .filter((rate) => Number.isInteger(rate.players) && rate.price !== null)
    .sort((a, b) => a.players! - b.players!) : [];
  profile.photosMin = number(b.photosMin, 1, 1000);
  profile.photosMax = number(b.photosMax, Number(profile.photosMin) || 1, 1000);
  await db.insert(creatorProfiles).values({ slug, profile }).onConflictDoUpdate({
    target: creatorProfiles.slug, set: { profile, updatedAt: new Date() },
  });
  return reply({ profile });
};
