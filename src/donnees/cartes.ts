import { getCollection, type CollectionEntry } from 'astro:content';
import { lireArchive } from './archives';
import { AVEC_DEMONSTRATION, lireEpisodes, typo as typographier, versArchive, type Archive } from './episodes';
import { placer, type Vue } from './projection';

type Carte = CollectionEntry<'cartes'>;
type Fiche = Carte['data']['notices'][number];
export interface Lieu { nom: string; role: string | null; conteste: boolean; x: number; y: number }
export interface Notice {
  id: string; nom: string; court: string; teinte: string; debut: number; fin: number; periode: string; aujourdhui: string | null;
  texte: string; reperes: { quand: string; quoi: string }[]; debattu: string | null; signes: Fiche['signes'];
  lieux: Lieu[]; zone: string | null; etendue: string | null; fil: string | null;
  sources: { titre: string; url: string | null }[]; episode: { adresse: string | null } | null; image: Archive | null; aValider: boolean;
  idEpisode: string | null;
  /** Le cadrage serré : la carte s'en approche au choix. */
  cadre: string;
}
export interface CarteTheme {
  id: string; titre: string; onglet: string; presentation: string; description: string; note: string; moments: boolean;
  objet: { un: string; plusieurs: string; feminin: boolean }; notices: Notice[]; brouillons: number;
}

const n = (v: number) => v.toFixed(1);
/** Les siècles et les rois portent leur exposant : XVIIᵉ, Afonso Iᵉʳ. */
export const typoSiecles = (t: string) => typographier(t).replace(/\b([IVX]+)er\b/g, '$1ᵉʳ').replace(/\b([IVX]+)e\b/g, '$1ᵉ');

/** Une marge autour des points, et jamais plus serré qu'une région : la carte garde ses repères. */
export function cadrer(points: [number, number][], [lMin, hMin, marge]: [number, number, number] = [210, 200, 1.45]): string {
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const l = Math.max(lMin, (x1 - x0) * marge), h = Math.max(hMin, (y1 - y0) * marge);
  const v: Vue = { nom: '', x: (x0 + x1) / 2 - l / 2, y: (y0 + y1) / 2 - h / 2, l, h };
  return [v.x, v.y, v.l, v.h].map((a) => Math.round(a)).join(' ');
}
/** Un fil posé à la main : une suite de courbes. Le même tracé que celui des épisodes. */
const tracer = (p: [number, number][]) => `M${n(p[0]![0])} ${n(p[0]![1])}` + p.slice(1).map(([x, y], i) => {
  const [a, b] = p[i]!;
  return `Q${n((a + x) / 2 + (y - b) * 0.16)} ${n((b + y) / 2 - (x - a) * 0.16)} ${n(x)} ${n(y)}`;
}).join('');

/** Les cartes à montrer : les notices validées. Sur la maquette, les brouillons aussi. */
export async function lireCartes(): Promise<CarteTheme[]> {
  const fichiers = (await getCollection('cartes')).sort((a, b) => a.data.ordre - b.data.ordre);
  const vraies = fichiers.filter((f) => !f.data.demonstration);
  const choisies = vraies.length || !AVEC_DEMONSTRATION ? vraies : fichiers;
  const episodes = new Map((await lireEpisodes()).map((e) => [e.id, e]));
  const cartes: CarteTheme[] = [];
  for (const f of choisies) {
    const d = f.data, notices: Notice[] = [], vus = new Set<string>();
    for (const q of d.notices) {
      if (vus.has(q.id)) throw new Error(`\n\nCarte : la notice « ${q.id} » est écrite deux fois (src/content/cartes/${f.id}.yaml).\n`);
      vus.add(q.id);
      if (!q.valide && !AVEC_DEMONSTRATION) continue;
      const e = q.episode ? episodes.get(q.episode) : undefined;
      const lieux = q.lieux.map((l) => { const [x, y] = placer(l.lon, l.lat); return { nom: l.nom, role: l.role, conteste: l.conteste, x, y }; });
      const zone = q.etendue?.map(([lon, lat]) => placer(lon, lat)) ?? null;
      notices.push({
        id: q.id, nom: typoSiecles(q.nom), court: typoSiecles(q.court ?? q.nom), teinte: q.teinte, debut: q.periode.debut, fin: q.periode.fin, periode: typoSiecles(q.periode.libelle), aujourdhui: q.aujourdhui && typoSiecles(q.aujourdhui),
        texte: typoSiecles(q.texte), reperes: q.reperes.map((r) => ({ quand: typoSiecles(r.quand), quoi: typoSiecles(r.quoi) })), debattu: q.debattu && typoSiecles(q.debattu), signes: q.signes ?? null,
        lieux, zone: zone && zone.map((p) => p.map(n).join(',')).join(' '), etendue: q.etendue_dit && typoSiecles(q.etendue_dit),
        fil: q.route && lieux.length > 1 ? tracer(lieux.map((l) => [l.x, l.y])) : null,
        sources: q.sources.map((s) => ({ titre: typoSiecles(s.titre), url: s.url })),
        episode: e ? { adresse: e.data.statut === 'publie' ? `/episodes/${e.id}/` : null } : null,
        image: q.archive ? await lireArchive(q.archive) : e ? versArchive(e) : null, aValider: !q.valide,
        idEpisode: q.episode,
        cadre: cadrer([...lieux.map((l): [number, number] => [l.x, l.y]), ...(zone ?? [])]),
      });
    }
    if (notices.length) cartes.push({ id: f.id, titre: typoSiecles(d.titre), onglet: typoSiecles(d.onglet), presentation: typoSiecles(d.presentation), description: d.description, note: typoSiecles(d.note), moments: d.moments, objet: d.objet, notices, brouillons: notices.filter((x) => x.aValider).length });
  }
  return cartes;
}
