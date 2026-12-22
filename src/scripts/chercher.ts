// Moteur de recherche du site : aucun service extérieur, tout se passe dans le navigateur.
// Ce fichier ne touche pas à la page, pour pouvoir être testé seul (tests/chercher.test.ts).
import { croise } from '../donnees/periodes.ts';

/** Une ligne de recherche.json. */
export interface Fiche {
  id: string;
  serie: string;
  titre: string;
  nomSerie: string;
  lieux: string[];
  personnes: string[];
  texte: string;
  debut: number;
  fin: number;
  reperes: { annee: number }[];
}

const LETTRES: Record<string, string> = { ɛ: 'e', ɔ: 'o', ɖ: 'd', ŋ: 'n', ɓ: 'b', ɗ: 'd', ƴ: 'y', ƙ: 'k', ɣ: 'g', ə: 'e', œ: 'oe', æ: 'ae', ʼ: ' ', '’': ' ', "'": ' ' };

/** « Méroé » et « meroe », « Mɔmɔlu » et « momolu » se valent. */
export function aplatir(t: string): string {
  return t.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')
    .replace(/[ɛɔɖŋɓɗƴƙɣəœæʼ’']/g, (c) => LETTRES[c]!)
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

const ROMAINS: Record<string, number> = { i: 1, v: 5, x: 10, l: 50 };
const romain = (t: string) => [...t].reduce((s, c, i, a) => s + (ROMAINS[c]! < (ROMAINS[a[i + 1]!] ?? 0) ? -ROMAINS[c]! : ROMAINS[c]!), 0);

export interface Intervalle { debut: number; fin: number; marge: number }

/** Retire de la demande un siècle ou une année, et renvoie l'intervalle et les mots restants. */
export function lireDate(demande: string): { quand: Intervalle | null; reste: string } {
  let t = ` ${aplatir(demande)} `;
  const avant = / (av|avant)( (notre|n|j|jesus)( (ere|e|c|christ))?)? /;
  const siecle = / (?:(?:au|du|le) )?([ivxl]{1,6}|\d{1,2}) ?(?:er|ere|eme|e)? siecles? /;
  let m = t.match(siecle);
  if (m && (/^\d+$/.test(m[1]!) || romain(m[1]!) > 0)) {
    const s = /^\d+$/.test(m[1]!) ? Number(m[1]) : romain(m[1]!);
    t = t.replace(siecle, ' ');
    const av = avant.test(t);
    t = t.replace(avant, ' ');
    return { quand: av ? { debut: -s * 100, fin: -(s - 1) * 100 - 1, marge: 0 } : { debut: (s - 1) * 100 + 1, fin: s * 100, marge: 0 }, reste: t.trim() };
  }
  m = t.match(/ (?:(?:en|vers|l an|an) )*(\d{2,4}) /);
  if (m) {
    t = t.replace(m[0], ' ');
    const av = avant.test(t);
    t = t.replace(avant, ' ');
    const a = av ? -Number(m[1]) : Number(m[1]);
    return { quand: { debut: a, fin: a, marge: 100 }, reste: t.trim() };
  }
  if (/ avant (notre ere|jesus christ|j c) /.test(t)) return { quand: { debut: -Infinity, fin: 0, marge: 0 }, reste: t.replace(avant, ' ').trim() };
  return { quand: null, reste: t.trim() };
}

const VIDES = new Set(['a', 'au', 'aux', 'd', 'de', 'des', 'du', 'en', 'et', 'l', 'la', 'le', 'les', 'n', 'ou', 'un', 'une', 's', 'sur']);

/** Une faute de frappe acceptée dès cinq lettres, deux dès neuf. */
function proche(a: string, b: string): boolean {
  const max = a.length >= 9 ? 2 : a.length >= 5 ? 1 : 0;
  if (!max || Math.abs(a.length - b.length) > max) return false;
  let l = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const n = [i];
    for (let j = 1; j <= b.length; j++) n[j] = Math.min(n[j - 1]! + 1, l[j]! + 1, l[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    l = n;
  }
  return l[b.length]! <= max;
}

interface Pret { fiche: Fiche; champs: [string[], number][] }
export function preparer(fiches: Fiche[]): Pret[] {
  const mots = (...t: string[]) => aplatir(t.join(' ')).split(' ');
  return fiches.map((f) => ({ fiche: f, champs: [[mots(f.titre), 8], [mots(...f.lieux), 6], [mots(...f.personnes), 6], [mots(f.nomSerie), 2], [mots(f.texte), 1]] }));
}

/** Les identifiants trouvés, du plus pertinent au moins pertinent. Tous les mots doivent être présents. */
export function chercher(base: Pret[], demande: string): string[] {
  const { quand, reste } = lireDate(demande);
  const termes = reste.split(' ').filter((m) => m && !VIDES.has(m));
  const noter = (p: Pret, souple: boolean): number => {
    let note = 1;
    for (const t of termes) {
      let mieux = 0;
      for (const [mots, poids] of p.champs) for (const m of mots) {
        if (m === t) mieux = Math.max(mieux, poids * 2);
        else if (t.length > 1 && m.startsWith(t)) mieux = Math.max(mieux, poids);
        else if (souple && poids > 1 && proche(t, m)) mieux = Math.max(mieux, poids / 2);
      }
      if (!mieux) return 0;
      note += mieux;
    }
    return note;
  };
  const candidats = quand ? base.filter((p) => croise(p.fiche, quand.debut, quand.fin, quand.marge)) : base;
  for (const souple of [false, true]) {
    const notes = candidats.map((p) => [p.fiche.id, noter(p, souple)] as const).filter(([, n]) => n > 0);
    if (notes.length) return notes.sort((a, b) => b[1] - a[1]).map(([id]) => id);
  }
  return [];
}
