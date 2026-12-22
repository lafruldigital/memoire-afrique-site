import type { Vue } from './projection';

/** Où écrire le nom d'un lieu : droite, gauche, haut, bas, ou en diagonale. « discret » : pas de place. */
export type Cote = 'd' | 'g' | 'h' | 'b' | 'hd' | 'bd' | 'hg' | 'bg' | 'discret';
type Boite = [number, number, number, number];

const commun = (a: Boite, b: Boite) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));

/**
 * Choisit la place de chaque nom pour qu'aucun ne se chevauche ni ne sorte du cadre.
 * pixels : largeur affichée de la vue. force : un nom sans place libre prend la moins mauvaise.
 * lettre et haut : la taille moyenne d'une lettre et la hauteur d'une étiquette, en pixels.
 */
export function placerNoms(points: { nom: string; x: number; y: number }[], vue: Vue, pixels: number, force = false, lettre = 8.4, haut = 20): Cote[] {
  const u = vue.l / pixels; // unités de carte par pixel
  const prises: Boite[] = points.map((p) => [p.x - 7 * u, p.y - 7 * u, p.x + 7 * u, p.y + 7 * u]);
  return points.map((p, i) => {
    const l = (p.nom.length * lettre + 8) * u, h = haut * u, e = 10 * u, k = 5 * u;
    const essais: [Cote, Boite][] = [
      ['d', [p.x + e, p.y - h / 2, p.x + e + l, p.y + h / 2]],
      ['g', [p.x - e - l, p.y - h / 2, p.x - e, p.y + h / 2]],
      ['h', [p.x - l / 2, p.y - e - h, p.x + l / 2, p.y - e]],
      ['b', [p.x - l / 2, p.y + e, p.x + l / 2, p.y + e + h]],
      ['hd', [p.x + k, p.y - k - h, p.x + k + l, p.y - k]],
      ['bd', [p.x + k, p.y + k, p.x + k + l, p.y + k + h]],
      ['hg', [p.x - k - l, p.y - k - h, p.x - k, p.y - k]],
      ['bg', [p.x - k - l, p.y + k, p.x - k, p.y + k + h]],
    ];
    let mieux: [Cote, Boite] | undefined, cout = Infinity;
    for (const [cote, b] of essais) {
      const dehors = Math.max(0, vue.x - b[0]) + Math.max(0, b[2] - vue.x - vue.l);
      const c = dehors * h + prises.reduce((s, q, j) => s + (j === i ? 0 : commun(b, q)), 0);
      if (c < cout - 1e-6) { cout = c; mieux = [cote, b]; }
      if (c === 0) break;
    }
    if (cout > 0 && !force) return 'discret';
    prises.push(mieux![1]);
    return mieux![0];
  });
}
