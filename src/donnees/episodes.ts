import { getCollection, type CollectionEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';

export type Episode = CollectionEntry<'episodes'>;
export type Serie = CollectionEntry<'series'>;

/** Vrai pour « npm run dev » et « npm run maquette » : affiche l'épisode fictif et les pages d'essai. */
export const AVEC_DEMONSTRATION = process.env.DEMONSTRATION === 'oui';

export const VERDICTS = {
  mythe: 'Mythe',
  realite: 'Réalité',
  'plus-complique': 'C’est plus compliqué',
} as const;

/** Apostrophes et espaces insécables françaises. */
export function typo(texte: string): string {
  return texte
    .replace(/'/g, '’')
    .replace(/\s+([?!;»])/g, '\u202f$1')
    .replace(/\s+([:–])/g, '\u00a0$1')
    .replace(/notre ère/g, 'notre\u00a0ère')
    .replace(/([ᵉʳ]) (siècles?)/g, '$1\u00a0$2')
    .replace(/«\s*/g, '«\u202f');
}

export async function lireSeries(): Promise<Serie[]> {
  return (await getCollection('series')).sort((a, b) => a.data.ordre - b.data.ordre);
}

let memoire: Promise<Episode[]> | undefined;

/** Tous les épisodes, du plus récent au plus ancien ; les épisodes à venir d'abord. */
export function lireEpisodes(): Promise<Episode[]> {
  return (memoire ??= charger());
}

async function charger(): Promise<Episode[]> {
  const series = new Map((await lireSeries()).map((s) => [s.id, s]));
  const tous = await getCollection('episodes');
  const erreurs: string[] = [];
  const vus = new Map<string, string>();

  for (const e of tous) {
    const fichier = `src/content/episodes/${e.id}.md`;
    const serie = series.get(e.data.serie);
    if (!serie) {
      erreurs.push(`${fichier} : la série « ${e.data.serie} » n’existe pas. Séries connues : ${[...series.keys()].join(', ')}.`);
      continue;
    }
    const cle = `${e.data.serie} n° ${e.data.numero}`;
    if (vus.has(cle)) erreurs.push(`${fichier} : le numéro ${e.data.numero} est déjà pris dans cette série par ${vus.get(cle)}.`);
    vus.set(cle, fichier);

    if (e.data.statut === 'publie' && !e.data.demonstration) {
      const transcription = (e.body ?? '').trim();
      if (transcription.length < 200) erreurs.push(`${fichier} : la transcription manque ou est trop courte. Collez-la sous la deuxième ligne « --- ».`);
      if (/texte de démonstration|\[À COMPLÉTER\]/i.test(transcription)) erreurs.push(`${fichier} : la transcription contient encore un texte à remplacer.`);
      if (serie.data.idee_recue && !e.data.verdict) erreurs.push(`${fichier} : indiquez le verdict (mythe, realite ou plus-complique).`);
    }
  }
  if (erreurs.length) {
    throw new Error(`\n\nÉpisode à corriger avant de publier :\n${erreurs.map((x) => `  • ${x}`).join('\n')}\n`);
  }

  return tous.filter((e) => AVEC_DEMONSTRATION || !e.data.demonstration).sort(duPlusRecent);
}

function duPlusRecent(a: Episode, b: Episode): number {
  if (a.data.statut !== b.data.statut) return a.data.statut === 'bientot' ? -1 : 1;
  const da = a.data.date_publication?.getTime() ?? 0;
  const db = b.data.date_publication?.getTime() ?? 0;
  return db - da || b.data.numero - a.data.numero;
}

/** Une image d'archive : jamais sans crédit, licence ni source. */
export interface Archive { fichier: ImageMetadata; alt: string; legende: string; credit: string; licence: string; source: string; retouche: string | null; centre: string }
/** Les tailles d'une archive. L'affiche de la vidéo et le document prennent les mêmes : un seul fichier est chargé. */
export const mesuresArchive = (largeur: number) => [480, 800, 1200, 1600, 2034].filter((l) => l <= largeur);
export const TAILLES_EPISODE = '(min-width: 64rem) 72rem, 100vw';
export function versArchive(e: Episode): Archive | null {
  const i = e.data.image;
  if (!i?.fichier) return null;
  return { fichier: i.fichier as ImageMetadata, alt: i.alt!, legende: typo(i.legende!), credit: typo(i.credit!), licence: typo(i.licence!), source: i.source!, retouche: i.retouche ?? null, centre: i.centre };
}

/** Ce qu'il faut pour tisser un carreau, sans le contenu complet de l'épisode. */
export interface DonneesCarreau {
  id: string;
  adresse: string | null;
  titre: string;
  serie: string;
  etiquette: string;
  numero: number;
  motifs: string[];
  periode: string;
  lieux: string[];
  verdict: string | null;
  image: Archive | null;
  /** Épisode fictif de la maquette. */
  demonstration: boolean;
}

export function titreAffiche(titre: string, serie: Serie): string {
  const t = typo(titre);
  return serie.data.idee_recue ? `«\u202f${t}\u202f»` : t;
}

export function versCarreau(e: Episode, serie: Serie): DonneesCarreau {
  return {
    id: e.id,
    adresse: e.data.statut === 'publie' ? `/episodes/${e.id}/` : null,
    titre: titreAffiche(e.data.titre, serie),
    serie: serie.id,
    etiquette: serie.data.idee_recue ? `Idée reçue n°\u00a0${e.data.numero}` : `Épisode ${e.data.numero}`,
    numero: e.data.numero,
    motifs: motifsPour(serie, e.data.numero),
    periode: typo(e.data.periode.libelle),
    lieux: e.data.lieux.map((l) => l.nom),
    verdict: e.data.verdict ? VERDICTS[e.data.verdict] : null,
    image: versArchive(e),
    demonstration: e.data.demonstration,
  };
}

/* Motifs : tous les fichiers du dossier dont le nom commence par l'identifiant de la série. */
const fichiersMotifs = import.meta.glob<string>('../assets/motifs/provisoires/*.svg', { eager: true, query: '?url', import: 'default' });

export function motifPour(serie: string, numero: number): string {
  const choix = Object.keys(fichiersMotifs).filter((c) => c.split('/').pop()!.startsWith(`${serie}-`)).sort();
  if (!choix.length) throw new Error(`Aucun motif pour la série « ${serie} » dans src/assets/motifs/provisoires/.`);
  return fichiersMotifs[choix[(numero + choix.length - 1) % choix.length]!]!;
}

/** Un ou plusieurs motifs superposés, selon la série. */
export function motifsPour(serie: Serie, numero: number): string[] {
  return Array.from({ length: serie.data.motifs }, (_, i) => motifPour(serie.id, numero + i));
}

/** Les motifs, empilés en fond et répétés sur la largeur. */
export function fondMotifs(motifs: string[]): string {
  const part = 100 / motifs.length;
  const y = (i: number) => (motifs.length === 1 ? 50 : (i * 100) / (motifs.length - 1));
  return `background-image:${motifs.map((m) => `url('${m}')`).join(',')};background-position:${motifs.map((_, i) => `50% ${y(i)}%`).join(',')};background-size:auto ${part}%`;
}

export const dateLongue = (d: Date) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d).replace(/^1 /, '1er ');
