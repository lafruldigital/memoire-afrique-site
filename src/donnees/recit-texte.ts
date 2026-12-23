// Le texte d'un récit long : chapitres, renvois aux sources, degrés de certitude, images. Aucun appel à Astro ici, pour pouvoir le tester.

export interface SourceRecit { titre: string; auteur: string | null; annee: string | null; url: string | null; appuie: string | null }
export type Morceau = { genre: 'texte'; html: string } | { genre: 'image'; rang: number };
export interface Appel { source: number; id: string; chapitre: number }
export interface TexteChapitre { titre: string; morceaux: Morceau[]; appels: Appel[]; mots: number }
export interface FicheChapitre { titre: string; images: number }

export const DEGRES = {
  debattu: { nom: 'débattu', dit: 'Les historiens ne sont pas d’accord sur ce point.' },
  incertain: { nom: 'incertain', dit: 'Les sources manquent ou se contredisent sur ce point.' },
} as const;
export type Degre = keyof typeof DEGRES;

const RENVOI = /\s*\[(\d{1,3}(?:\s*[,;]\s*\d{1,3})*)\]/g;
/** Le même, avec le mot qui précède et la ponctuation qui suit : un numéro ne passe jamais seul à la ligne. */
const RENVOI_LIE = /([^\s<>\]]*)\s*\[(\d{1,3}(?:\s*[,;]\s*\d{1,3})*)\]([.,;:!?…»)]*)/g;
const DEGRE = /\[\s*(d[ée]battu|incertain)(?:\s*:\s*([^\]]+?))?\s*\]/gi;
const IMAGE = /<p>\s*\[\s*image\s*(\d+)\s*\]\s*<\/p>/gi;
const FACTICE = /texte (?:factice|de démonstration)|\[À COMPLÉTER\]/i;
/** Une année ou un siècle : un fait daté, qui doit renvoyer à sa source. */
const DATE = /\b\d{3,4}\b|\bsiècles?\b/i;

const nu = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&nbsp;|[\u00a0\u202f]/g, ' ').replace(/&#39;|&rsquo;/g, '’').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
/** Deux titres sont les mêmes, quelles que soient les apostrophes et les espaces. */
const pareil = (t: string) => nu(t).replace(/['’]/g, '’').replace(/[«»"“”\s]/g, '').toLowerCase();
const echapper = (t: string) => t.replace(/&(?!\w+;|#\d+;)/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const enTexte = (html: string, f: (t: string) => string) => html.replace(/(^|>)([^<]+)/g, (_, a: string, t: string) => a + f(t));
export const compterMots = (html: string) => nu(html.replace(IMAGE, '').replace(RENVOI, '').replace(DEGRE, '')).split(' ').filter((m) => /[\p{L}\p{N}]/u.test(m)).length;

/** Une lecture posée : 200 mots par minute. */
export const minutes = (mots: number) => Math.max(1, Math.round(mots / 200));

/** Un chapitre commence à chaque titre « ## ». */
export function decouper(html: string): { avant: string; chapitres: { titre: string; corps: string }[] } {
  const [avant = '', ...reste] = html.split(/<h2[^>]*>/);
  return { avant: avant.trim(), chapitres: reste.map((r) => { const i = r.indexOf('</h2>'); return { titre: r.slice(0, i).trim(), corps: r.slice(i + 5).trim() }; }) };
}

/** Met en forme un chapitre : [1] devient un renvoi, [débattu] une mention, [image 1] une image. */
export function habiller(corps: string, chapitre: number, sources: SourceRecit[], images: number, typo: (t: string) => string = (t) => t): Omit<TexteChapitre, 'titre'> {
  const appels: Appel[] = [];
  const mettre = (html: string) => enTexte(html, typo)
    .replace(RENVOI_LIE, (_, mot: string, n: string, point: string) => `<span class="insecable">${mot}${n.split(/[,;]/).map((x) => {
      const source = Number(x), s = sources[source - 1];
      if (!s) return `<sup class="appel appel--vide">${source}</sup>`;
      const id = `c${chapitre}-r${appels.length + 1}`;
      appels.push({ source, id, chapitre });
      return `<sup class="appel"><a id="${id}" href="#source-${source}" data-source="${source}" aria-label="Source ${source} : ${echapper(typo(s.titre))}">${source}</a></sup>`;
    }).join('')}${point}</span>`)
    .replace(DEGRE, (_, quoi: string, dit?: string) => {
      const d = DEGRES[quoi.toLowerCase().replace('é', 'e') as Degre], cle = quoi.toLowerCase().replace('é', 'e');
      const texte = dit ? nu(dit) : d.dit;
      return `<button type="button" class="degre avec-js" data-degre="${cle}" data-dit="${echapper(texte)}">${d.nom}</button><span class="degre sans-js" data-degre="${cle}">${d.nom} : ${echapper(texte)}</span>`;
    });
  const morceaux: Morceau[] = [], placees = new Set<number>();
  corps.split(IMAGE).forEach((m, i) => {
    if (i % 2) { const rang = Number(m); if (rang >= 1 && rang <= images && !placees.has(rang)) { placees.add(rang); morceaux.push({ genre: 'image', rang }); } }
    else if (m.trim()) morceaux.push({ genre: 'texte', html: mettre(m.trim()) });
  });
  // Une image sans place dans le texte vient à la fin du chapitre.
  for (let rang = 1; rang <= images; rang++) if (!placees.has(rang)) morceaux.push({ genre: 'image', rang });
  return { morceaux, appels, mots: compterMots(corps) };
}

/** Ce qui manque avant de publier un récit. Une liste vide veut dire : rien à corriger. */
export function controler(html: string, fiches: FicheChapitre[], sources: SourceRecit[], autresTextes: string[] = []): string[] {
  const { avant, chapitres } = decouper(html), m: string[] = [], citees = new Set<number>();
  if (!chapitres.length) return ['le récit n’a pas de chapitre : commencez chaque chapitre par une ligne « ## Titre du chapitre ».'];
  if (nu(avant)) m.push('du texte se trouve avant le premier titre « ## » : placez-le dans un chapitre.');
  const titres = chapitres.map((c) => pareil(c.titre));
  for (const f of fiches) if (!titres.includes(pareil(f.titre))) m.push(`le chapitre « ${f.titre} » est décrit en haut du fichier, mais aucun titre « ## » ne porte ce nom.`);
  if (FACTICE.test(nu(html)) || autresTextes.some((t) => FACTICE.test(t))) m.push('il reste un texte factice ou « [À COMPLÉTER] ».');

  chapitres.forEach((c, i) => {
    const nom = `chapitre ${i + 1}, « ${nu(c.titre)} »`, f = fiches.find((x) => pareil(x.titre) === titres[i]);
    if (!f) m.push(`${nom} : ajoutez sa période et ses lieux en haut du fichier, dans « chapitres », avec le même titre.`);
    let renvois = 0;
    for (const [, bloc] of c.corps.matchAll(/<(?:p|li|blockquote|td)[^>]*>([\s\S]*?)<\/(?:p|li|blockquote|td)>/g)) {
      const texte = nu(bloc!), nombres = [...texte.matchAll(RENVOI)].flatMap((x) => x[1]!.split(/[,;]/).map(Number));
      renvois += nombres.length;
      for (const n of nombres) if (sources[n - 1]) citees.add(n); else m.push(`${nom} : le renvoi [${n}] ne correspond à aucune source.`);
      const reste = texte.replace(RENVOI, '').replace(DEGRE, '');
      if (!nombres.length && DATE.test(reste)) m.push(`${nom} : ce passage donne une date sans renvoi à une source : « ${reste.slice(0, 70).trim()}… ».`);
      for (const [marque, n] of reste.matchAll(/\[([^\]]{1,60})\]/g)) {
        const image = n!.match(/^\s*image\s*(\d+)\s*$/i);
        if (!image) { if (!FACTICE.test(marque)) m.push(`${nom} : « ${marque} » n’est pas une marque connue. Écrivez [1], [débattu], [incertain] ou [image 1].`); }
        else if (texte !== marque) m.push(`${nom} : « ${marque} » doit être seul sur sa ligne.`);
        else if (Number(image[1]) < 1 || Number(image[1]) > (f?.images ?? 0)) m.push(`${nom} : ${marque} n’existe pas dans la liste des images du chapitre.`);
      }
    }
    if (!renvois) m.push(`${nom} : aucun renvoi à une source.`);
  });

  if (!sources.length) m.push('le récit n’a pas de source.');
  sources.forEach((s, i) => {
    if (!s.url) m.push(`la source ${i + 1}, « ${s.titre} », n’a pas de lien.`);
    if (!citees.has(i + 1)) m.push(`la source ${i + 1}, « ${s.titre} », n’est citée nulle part dans le texte.`);
  });
  return m;
}

/** L'échelle de la frise d'un récit : une marge de chaque côté et trois à six dates rondes. */
export function echelle(debut: number, fin: number): { ou: (annee: number) => number; graduations: { annee: number; ou: number; nom: string }[] } {
  const marge = Math.max(5, (fin - debut) * 0.06), d = debut - marge, f = fin + marge;
  const ou = (a: number) => Math.max(0, Math.min(1, (a - d) / (f - d)));
  const pas = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].find((p) => (f - d) / p <= 5.5) ?? 10000;
  const graduations = [];
  for (let a = Math.ceil(d / pas) * pas; a <= f; a += pas) graduations.push({ annee: a, ou: ou(a), nom: a < 0 ? `−${-a}` : a === 0 ? '1' : String(a) }); // il n'y a pas d'an 0
  return { ou, graduations };
}

/** Range les périodes sur le moins de lignes possible, pour qu'elles ne se couvrent pas. */
export function ranger(periodes: { debut: number; fin: number }[], ecart = 0): number[] {
  const fins: number[] = [];
  return periodes.map((p) => {
    let l = fins.findIndex((f) => p.debut >= f + ecart);
    if (l < 0) l = fins.length;
    fins[l] = p.fin;
    return l;
  });
}
