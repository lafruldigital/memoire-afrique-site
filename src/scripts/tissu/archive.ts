// L'archive se tisse au défilement, puis se tend et devient nette. Sur l'accueil et sur chaque épisode.
// La figure garde sa vraie image en HTML : elle remplace l'étoffe à la fin du geste.
import { etape } from '../defilement';
import type { Rect } from './moteur';
import { FILS_COTON, lineaire, PLAT, type Instant, type Theatre } from './theatre';

interface Piece {
  figure: HTMLElement; boite: HTMLElement; img: HTMLImageElement; cadre: CanvasRenderingContext2D;
  image: WebGLTexture | null; ratio: number; centre: number[]; bande: number[]; W: number; H: number; bx: number; debut: number; front: number; net: number; fini: boolean;
}
const BORD = 30, FRANGE = 46;
const sortie = (t: number) => 1 - (1 - t) ** 2.4;

export function archives({ ou, moteur, demander, calme }: Theatre) {
  let pieces: Piece[] = [], tour = 0;
  const connues = new Map<HTMLElement, Piece>();

  function mesurer() {
    pieces = [...ou.querySelectorAll<HTMLElement>('[data-archive]')].map((figure) => {
      const boite = figure.querySelector<HTMLElement>('.archive-toile')!, img = boite.querySelector('img')!;
      let p = connues.get(figure);
      if (!p) {
        const c = document.createElement('canvas');
        c.className = 'archive-3d';
        c.ariaHidden = 'true';
        boite.prepend(c);
        p = { figure, boite, img, cadre: c.getContext('2d')!, image: null, ratio: 1, centre: [0.5, 0.5], bande: [0.02, 0.03, 0.1], W: 0, H: 0, bx: BORD, debut: 0, front: 0, net: 0, fini: false };
        connues.set(figure, p);
        if (!img.complete) img.addEventListener('load', demander, { once: true });
      }
      const bande = getComputedStyle(figure).getPropertyValue('--bande').trim();
      if (bande) p.bande = lineaire(bande);
      p.W = boite.offsetWidth; p.H = boite.offsetHeight; p.fini = false;
      p.bx = Math.max(0, Math.min(BORD, (ou.offsetWidth - p.W) / 2)); // sur téléphone, l'étoffe touche les bords
      p.centre = getComputedStyle(img).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
      Object.assign(p.cadre.canvas.style, { left: `${-p.bx}px`, top: `${-BORD}px`, width: `${p.W + 2 * p.bx}px`, height: `${p.H + BORD + FRANGE + 16}px` });
      return p;
    });
  }

  /** À appeler avant moteur.commencer : chaque archive a son propre cadre, elle peut donc rester à l'écran sans trembler. */
  function dessiner({ maintenant, age, fixe }: Instant) {
    for (const p of pieces) {
      if (fixe) { p.boite.style.setProperty('--voir', '1'); continue; }
      const b = p.boite.getBoundingClientRect();
      if (b.bottom < -90 || b.top > innerHeight + 90) continue;
      if (!p.image && p.img.complete && p.img.naturalWidth) {
        try { p.image = moteur.texture(p.img, true); p.ratio = p.img.naturalWidth / p.img.naturalHeight; } catch { continue; }
      }
      if (!p.image) continue;
      const e = etape(p.figure);
      // À l'arrivée, la navette tisse le bas du document en 1,1 s ; ensuite, c'est le défilement qui la mène.
      if (!p.debut && age > 0 && b.top < innerHeight * 0.85) p.debut = maintenant;
      const arrive = p.debut ? Math.min(1, (maintenant - p.debut) / 1100) : 0;
      const repos = arrive >= 1 && p.front === e.front && p.net === e.net;
      p.net = e.net;
      p.front += (e.front * sortie(arrive) - p.front) * (arrive < 1 ? 1 : 0.35);
      if (Math.abs(e.front - p.front) < 0.0005) p.front = e.front;
      p.boite.style.setProperty('--voir', e.voir.toFixed(3));
      if (e.voir >= 1 && p.fini) continue; // l'image nette est là : plus rien à calculer
      p.fini = e.voir >= 1;
      if (repos && !p.fini && tour++ & 1) continue; // sans défilement, une image sur deux suffit au vent
      const r: Rect = { x: p.bx, y: BORD, w: p.W, h: p.H }, attache = r.y, souple = 1.25 * (1 - e.net) ** 1.4, passes = Math.max(5, Math.round(p.H / 46));
      moteur.aPart(p.cadre, p.W + 2 * p.bx, p.H + BORD + FRANGE + 16, () => {
        const tension = Math.min(1, age / 380);
        // Les fils ne sont dessinés qu'au-dessus de la partie tissée.
        if (p.front < 0.999) moteur.dessiner('fils', { ...r, h: Math.min(r.h, r.h * (1 - p.front) + r.h / passes + 8) }, attache, souple, PLAT, { uTeintes: FILS_COTON, uFrange: 0, uLisiere: 1, uTension: tension * tension * (3 - 2 * tension), uOmbreHaut: 1 });
        moteur.dessiner('divers', { x: r.x + 4, y: r.y + r.h - 24, w: r.w - 8, h: 44 }, attache, souple, PLAT, { uMode: 0, uOmbre: [16, 0.5, 0, 0] });
        moteur.dessiner('fils', { x: r.x + 3, y: r.y + r.h - 12, w: r.w - 6, h: FRANGE + 12 }, attache, souple, PLAT, { uTeintes: FILS_COTON, uFrange: FRANGE, uLisiere: 0, uTension: 1, uOmbreHaut: 0 });
        if (p.front > 0) moteur.dessiner('archive', r, attache, souple, PLAT, { uImage: p.image!, uCentre: p.centre, uBande: p.bande, uImageRatio: p.ratio, uFront: p.front >= 0.999 ? passes : p.front * passes, uPasses: passes, uNet: e.net });
        moteur.dessiner('divers', { x: r.x - 14, y: r.y - 13, w: r.w + 28, h: 15 }, 1e6, 0, PLAT, { uMode: 1 });
      });
    }
  }
  const ranger = () => { for (const p of connues.values()) { p.cadre.canvas.remove(); p.boite.style.removeProperty('--voir'); } connues.clear(); };
  return { mesurer, dessiner, ranger, occupe: () => pieces.some((p) => p.debut > 0 && performance.now() - p.debut < 1200), calme };
}
