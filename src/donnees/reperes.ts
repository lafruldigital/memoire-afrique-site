import { titreAffiche, typo, versArchive, type Archive, type Episode, type Serie } from './episodes';
import { placer } from './projection';
import type { Temps } from './periodes';

/** Un épisode vu par la frise et la carte. */
export interface Repere extends Temps {
  id: string;
  serie: string;
  nomSerie: string;
  adresse: string | null;
  titre: string;
  libelle: string;
  reperes: { annee: number; libelle: string; lieu: string | null }[];
  lieux: { nom: string; lat: number; lon: number; conteste: boolean }[];
  image: Archive | null;
  /** Le lieu du document, quand l'épisode en compte plusieurs. */
  lieuImage: string | null;
}

export function versRepere(e: Episode, serie: Serie): Repere {
  const d = e.data;
  return {
    id: e.id,
    serie: serie.id,
    nomSerie: typo(serie.data.nom),
    adresse: d.statut === 'publie' ? `/episodes/${e.id}/` : null,
    titre: titreAffiche(d.titre, serie),
    debut: d.periode.debut,
    fin: d.periode.fin,
    libelle: typo(d.periode.libelle),
    reperes: d.reperes.map((r) => ({ annee: r.annee, libelle: typo(r.libelle), lieu: r.lieu })),
    lieux: d.lieux,
    image: versArchive(e),
    lieuImage: d.image?.repere ?? null,
  };
}

/** « Kerma, Napata et Méroé » */
export const enumerer = (noms: string[]) => new Intl.ListFormat('fr', { type: 'conjunction' }).format(noms);

/* ---------- Carte ---------- */

export interface Point { nom: string; x: number; y: number; conteste: boolean; episodes: string[] }

/** Réunit les lieux de même nom. */
export function placerLieux(episodes: Repere[]): Point[] {
  const parNom = new Map<string, Point>();
  for (const e of episodes) for (const l of e.lieux) {
    const p = parNom.get(l.nom);
    if (p) { if (!p.episodes.includes(e.id)) p.episodes.push(e.id); p.conteste ||= l.conteste; continue; }
    const [x, y] = placer(l.lon, l.lat);
    parNom.set(l.nom, { nom: l.nom, x, y, conteste: l.conteste, episodes: [e.id] });
  }
  return [...parNom.values()];
}

/** Le fil qui relie les lieux d'un épisode : une suite de courbes, comme un fil posé à la main. */
export function tracerFil(lieux: Repere['lieux']): string | null {
  if (lieux.length < 2) return null;
  const p = lieux.map((l) => placer(l.lon, l.lat));
  const n = (v: number) => v.toFixed(1);
  return `M${n(p[0]![0])} ${n(p[0]![1])}` + p.slice(1).map(([x, y], i) => {
    const [a, b] = p[i]!;
    return `Q${n((a + x) / 2 + (y - b) * 0.16)} ${n((b + y) / 2 - (x - a) * 0.16)} ${n(x)} ${n(y)}`;
  }).join('');
}

