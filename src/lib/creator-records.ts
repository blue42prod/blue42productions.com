import { eq } from 'drizzle-orm';
import { db } from '../../db/index';
import { creatorProfiles } from '../../db/schema';
import { creators } from './data.js';

export async function listCreatorProfiles() {
  const saved = await db.select({ slug: creatorProfiles.slug, profile: creatorProfiles.profile }).from(creatorProfiles);
  const bySlug = new Map(saved.map(({ slug, profile }) => [slug, profile]));
  return creators.map((person) => ({ ...person, ...bySlug.get(person.slug) }))
    .sort((a, b) => a.title.localeCompare(b.title));
}

export async function loadCreatorProfile(slug: string) {
  const original = creators.find((person) => person.slug === slug);
  if (!original) return undefined;
  const [saved] = await db.select().from(creatorProfiles).where(eq(creatorProfiles.slug, slug));
  return { ...original, ...saved?.profile };
}
