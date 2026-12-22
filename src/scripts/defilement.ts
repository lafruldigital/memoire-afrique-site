// Où en est le récit : de 0 (la page s'ouvre) à 1 (l'archive est nette). Le même calcul sert à la 3D et à la version dessinée.
export interface Etape { p: number; front: number; net: number; voir: number }
const borne = (x: number) => Math.min(1, Math.max(0, x));
const doux = (x: number) => { const t = borne(x); return t * t * (3 - 2 * t); };
export const DEPART = 0.44; // la part déjà tissée quand on arrive

export function etape(figure: HTMLElement): Etape {
  const plateau = figure.closest<HTMLElement>('[data-plateau]'), piste = plateau?.parentElement;
  let p: number;
  const course = piste && plateau ? piste.offsetHeight - plateau.offsetHeight : 0;
  if (piste && course > 60) p = ((parseFloat(getComputedStyle(plateau!).top) || 0) - piste.getBoundingClientRect().top) / course;
  else {
    // Sans plateau retenu : du moment où la figure entre à l'écran jusqu'à ce qu'elle soit bien en vue.
    const r = figure.getBoundingClientRect(), haut = r.top + scrollY, de = Math.max(0, haut - innerHeight * 0.92);
    p = (scrollY - de) / (Math.max(de + innerHeight * 0.45, haut + r.height * 0.5 - innerHeight * 0.42) - de);
  }
  p = borne(p);
  return { p, front: DEPART + (1 - DEPART) * borne(p / 0.62), net: doux((p - 0.6) / 0.26), voir: doux((p - 0.84) / 0.12) };
}
