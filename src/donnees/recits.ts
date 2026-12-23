import { getCollection, type CollectionEntry } from 'astro:content';
import { cadrer, typoSiecles } from './cartes';
import { AVEC_DEMONSTRATION, lireEpisodes, lireSeries, versArchive, versCarreau, type Archive, type DonneesCarreau, type Episode, type Serie } from './episodes';
import { placer } from './projection';
import { controler, decouper, echelle, habiller, minutes, ranger, type Appel, type Morceau, type SourceRecit } from './recit-texte';
import { tracerFil } from './reperes';

/** Un récit se lit sans connaître la carte : on garde toujours une côte en vue. */
const REGION: [number, number, number] = [430, 330, 1.7];

type Fichier = CollectionEntry<'recits'>;
export interface LieuRecit { nom: string; x: number; y: number; conteste: boolean }
export interface Chapitre {
  n: number; id: string; titre: string; morceaux: Morceau[]; images: Archive[]; mots: number;
  periode: { debut: number; fin: number; libelle: string } | null;
  lieux: LieuRecit[]; fil: string | null; cadre: string;
}
export interface Segment { n: number; titre: string; libelle: string; g: number; d: number; ligne: number }
export interface Frise { segments: Segment[]; lignes: number; graduations: { ou: number; nom: string }[] }
export interface Recit {
  id: string; adresse: string; episode: Episode; serie: Serie; carreau: DonneesCarreau; suivant: DonneesCarreau | null;
  brouillon: boolean; aCorriger: string[];
  titre: string; chapeau: string; region: string; periode: string; minutes: number; image: Archive | null;
  video: { type: 'youtube' | 'fichier'; url: string } | null;
  chapitres: Chapitre[]; frise: Frise | null; appels: Appel[];
  sources: SourceRecit[]; corrections: Fichier['data']['corrections'];
}

let memoire: Promise<Map<string, Recit>> | undefined;
/** Les récits à montrer, par épisode : ceux qui sont validés. Sur votre ordinateur (npm run dev), les brouillons aussi. */
export const lireRecits = () => (memoire ??= charger());

async function charger(): Promise<Map<string, Recit>> {
  const series = new Map((await lireSeries()).map((s) => [s.id, s]));
  const episodes = await getCollection('episodes'), visibles = new Set((await lireEpisodes()).map((e) => e.id));
  const recits = new Map<string, Recit>(), bloque: string[] = [];
  for (const f of await getCollection('recits')) {
    const fichier = `src/content/recits/${f.id}.md`, d = f.data;
    const episode = episodes.find((e) => e.id === f.id), serie = episode && series.get(episode.data.serie);
    if (!episode || !serie) { bloque.push(`${fichier} : aucun épisode ne porte ce nom. Le récit et son épisode ont le même nom de fichier.`); continue; }
    if (!serie.data.recits_longs) { bloque.push(`${fichier} : la série « ${serie.data.nom} » n’a pas de récit long.`); continue; }

    const html = f.rendered?.html ?? '';
    const connus = new Map([...episode.data.lieux, ...d.lieux].map((l) => [l.nom, l]));
    const inconnus = d.chapitres.flatMap((c) => c.lieux.filter((l) => !connus.has(l)).map((l) => `le chapitre « ${c.titre} » cite le lieu « ${l} », absent de la liste « lieux ».`));
    const aCorriger = [...inconnus, ...controler(html, d.chapitres.map((c) => ({ titre: c.titre, images: c.images.length })), d.sources, [d.region, d.chapeau, d.periode?.libelle ?? '', ...d.sources.flatMap((s) => [s.titre, s.appuie ?? ''])])];
    if (d.statut === 'valide' && !d.demonstration) bloque.push(...aCorriger.map((m) => `${fichier} : ${m}`));

    const enLigne = d.statut === 'valide' && !d.demonstration;
    if (!enLigne && !AVEC_DEMONSTRATION) continue;
    if (episode.data.statut !== 'publie' || !visibles.has(episode.id)) {
      if (enLigne) console.log(`Récit « ${f.id} » : validé, il paraîtra avec son épisode (statut : bientot).`);
      continue; // la page de l'épisode n'existe pas encore : le récit n'aurait pas d'entrée
    }
    recits.set(f.id, composer(f, html, episode, serie, connus, aCorriger));
  }
  if (bloque.length) throw new Error(`\n\nRécit long à corriger avant de publier :\n${bloque.map((x) => `  • ${x}`).join('\n')}\n`);

  // L'épisode suivant de la même série ; au dernier, le premier.
  const tous = await lireEpisodes();
  for (const r of recits.values()) {
    const freres = tous.filter((e) => e.data.serie === r.serie.id && e.id !== r.id && (AVEC_DEMONSTRATION || !e.data.demonstration)).sort((a, b) => a.data.numero - b.data.numero);
    const e = freres.find((x) => x.data.numero > r.episode.data.numero) ?? freres[0];
    r.suivant = e ? versCarreau(e, r.serie) : null;
  }
  return recits;
}

function composer(f: Fichier, html: string, episode: Episode, serie: Serie, connus: Map<string, { nom: string; lat: number; lon: number; conteste: boolean }>, aCorriger: string[]): Recit {
  const d = f.data, carreau = versCarreau(episode, serie), cle = (t: string) => t.replace(/<[^>]+>/g, '').replace(/['’«»"“”\s\u00a0\u202f]/g, '').toLowerCase();
  const sources = d.sources.map((s) => ({ ...s, titre: typoSiecles(s.titre), auteur: s.auteur && typoSiecles(s.auteur), appuie: s.appuie && typoSiecles(s.appuie) }));
  const fiches = new Map(d.chapitres.map((c) => [cle(c.titre), c]));
  const situer = (noms: string[]): LieuRecit[] => noms.flatMap((nom) => { const l = connus.get(nom); if (!l) return []; const [x, y] = placer(l.lon, l.lat); return [{ nom: typoSiecles(nom), x, y, conteste: l.conteste }]; });
  const partout = situer([...new Set(d.chapitres.flatMap((c) => c.lieux))]);

  const appels: Appel[] = [];
  const chapitres = decouper(html).chapitres.map((c, i): Chapitre => {
    const q = fiches.get(cle(c.titre)), h = habiller(c.corps, i + 1, sources, q?.images.length ?? 0, typoSiecles);
    appels.push(...h.appels);
    const lieux = situer(q?.lieux ?? []), geo = (q?.lieux ?? []).flatMap((n) => connus.get(n) ?? []);
    // Un chapitre sans lieu garde la vue de tout le récit.
    const vue = lieux.length ? lieux : partout;
    return {
      n: i + 1, id: `chapitre-${i + 1}`, titre: typoSiecles(c.titre.replace(/<[^>]+>/g, '')), morceaux: h.morceaux, mots: h.mots,
      images: (q?.images ?? []).map((m) => ({ ...m, legende: typoSiecles(m.legende), credit: typoSiecles(m.credit), licence: typoSiecles(m.licence), retouche: m.retouche ?? null }) as Archive),
      periode: q ? { ...q.periode, libelle: typoSiecles(q.periode.libelle) } : null,
      lieux, fil: tracerFil(geo), cadre: cadrer(vue.length ? vue.map((l): [number, number] => [l.x, l.y]) : [[930, 960]], REGION),
    };
  });

  const dates = chapitres.filter((c) => c.periode);
  let frise: Frise | null = null;
  if (dates.length) {
    const e = echelle(Math.min(...dates.map((c) => c.periode!.debut)), Math.max(...dates.map((c) => c.periode!.fin)));
    // La largeur minimale d'une pièce compte aussi : deux dates très proches ne se couvrent pas.
    const l = dates.map((c) => ({ debut: e.ou(c.periode!.debut), fin: Math.max(e.ou(c.periode!.fin), e.ou(c.periode!.debut) + 0.09) })), lignes = ranger(l, 0.004);
    frise = {
      segments: dates.map((c, i) => ({ n: c.n, titre: c.titre, libelle: c.periode!.libelle, g: l[i]!.debut, d: Math.min(1, l[i]!.fin), ligne: lignes[i]! })),
      lignes: Math.max(...lignes) + 1, graduations: e.graduations.map(({ ou, nom }) => ({ ou, nom })),
    };
  }
  return {
    id: f.id, adresse: `/episodes/${f.id}/recit/`, episode, serie, carreau, suivant: null, brouillon: d.statut !== 'valide' || d.demonstration, aCorriger,
    titre: carreau.titre, chapeau: typoSiecles(d.chapeau), region: typoSiecles(d.region), periode: d.periode ? typoSiecles(d.periode.libelle) : carreau.periode,
    minutes: minutes(chapitres.reduce((s, c) => s + c.mots, 0)), image: versArchive(episode),
    video: d.video_longue && d.video_longue.type !== 'aucune' ? { type: d.video_longue.type, url: d.video_longue.url! } : null,
    chapitres, frise, appels, sources, corrections: d.corrections,
  };
}
