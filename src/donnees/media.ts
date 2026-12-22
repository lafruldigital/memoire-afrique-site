import { getEntry } from 'astro:content';

export const A_COMPLETER = '[À COMPLÉTER]';

export async function lireMedia() {
  const m = await getEntry('media', 'media');
  if (!m) throw new Error('Le fichier src/content/media/media.yaml manque.');
  return m.data;
}

const NOMS = { tiktok: 'TikTok', instagram: 'Instagram', facebook: 'Facebook' } as const;

/** Les comptes du média : ceux qui ont une adresse, et ceux qui attendent la leur. */
export async function lireReseaux() {
  const { reseaux } = await lireMedia();
  const tous = (Object.keys(NOMS) as (keyof typeof NOMS)[]).map((id) => ({ nom: NOMS[id], url: reseaux[id] })).filter((r) => r.url);
  return { prets: tous.filter((r) => r.url !== A_COMPLETER) as { nom: string; url: string }[], attendus: tous.filter((r) => r.url === A_COMPLETER).map((r) => r.nom) };
}
