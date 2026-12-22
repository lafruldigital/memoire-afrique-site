import { getCollection, getEntry } from 'astro:content';
import { typo, type Archive } from './episodes';

type Fiche = Awaited<ReturnType<typeof getCollection<'archives'>>>[number];
const versArchive = (f: Fiche): Archive => ({ ...f.data, legende: typo(f.data.legende), credit: typo(f.data.credit), licence: typo(f.data.licence), retouche: f.data.retouche ?? null });

/** Une archive par son nom de fiche (src/content/archives/). */
export async function lireArchive(id: string): Promise<Archive> {
  const f = await getEntry('archives', id);
  if (!f) throw new Error(`Archive introuvable : src/content/archives/${id}.yaml`);
  return versArchive(f);
}
export const lireArchives = async () => (await getCollection('archives')).map((f) => ({ ...versArchive(f), titre: f.data.pages }));
