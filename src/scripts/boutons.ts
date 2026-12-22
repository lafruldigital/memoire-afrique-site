// Les boutons. Le style fait l'essentiel (boutons.css) ; ici : la couture au premier regard, l'onde sous le doigt, l'aimant.
import { rideauLeve } from './rideau';

const racine = document.documentElement;
const calme = () => racine.classList.contains('calme');

/** Un bouton qui entre à l'écran se coud. On le voit donc aussi au doigt, sans survol. */
{
  const vus = new IntersectionObserver((liste) => {
    for (const v of liste) if (v.isIntersecting) {
      vus.unobserve(v.target);
      v.target.classList.add('cousue', 'se-coud');
      setTimeout(() => v.target.classList.remove('se-coud'), 1000);
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  void rideauLeve().then(() => document.querySelectorAll('.etiquette-cousue').forEach((b) => vus.observe(b)));
}

document.addEventListener('pointerdown', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('.etiquette-cousue');
  if (!b || calme() || b.hasAttribute('aria-disabled')) return;
  const r = b.getBoundingClientRect(), onde = document.createElement('i');
  onde.className = 'onde';
  onde.style.cssText = `--ox:${e.clientX - r.left}px;--oy:${e.clientY - r.top}px;--or-max:${Math.ceil(r.width / 22)}`;
  onde.addEventListener('animationend', () => onde.remove());
  b.append(onde);
});

/** Bouton principal : il vient à la rencontre de la souris, puis revient d'un ressort. */
if (matchMedia('(hover: hover) and (pointer: fine)').matches) for (const b of document.querySelectorAll<HTMLElement>('[data-aimant]')) {
  let x = 0, y = 0, vx = 0, vy = 0, cx = 0, cy = 0, tourne = false;
  const pas = () => {
    vx = (vx + (cx - x) * 0.14) * 0.78; vy = (vy + (cy - y) * 0.14) * 0.78; x += vx; y += vy;
    b.style.setProperty('--ax', `${x.toFixed(2)}px`); b.style.setProperty('--ay', `${y.toFixed(2)}px`);
    tourne = Math.abs(vx) + Math.abs(vy) + Math.abs(cx - x) + Math.abs(cy - y) > 0.05;
    if (tourne) requestAnimationFrame(pas);
  };
  const viser = (a: number, c: number) => { cx = a; cy = c; if (!tourne) { tourne = true; requestAnimationFrame(pas); } };
  addEventListener('pointermove', (e) => {
    if (calme()) return;
    const r = b.getBoundingClientRect(), dx = e.clientX - (r.left - x + r.width / 2), dy = e.clientY - (r.top - y + r.height / 2);
    const pres = Math.abs(dx) < r.width / 2 + 56 && Math.abs(dy) < r.height / 2 + 56;
    if (pres) viser(dx * 0.22, dy * 0.3); else if (cx || cy) viser(0, 0);
  }, { passive: true });
}

/** Le bouton refuse, puis se calme. */
export function refuser(b: HTMLElement) {
  b.classList.remove('refus');
  void b.offsetWidth;
  b.classList.add('refus');
  b.addEventListener('animationend', () => b.classList.remove('refus'), { once: true });
}
/** Copie faite : le bouton le dit lui-même, puis redevient lui-même. */
export function reussir(b: HTMLElement, texte: string) {
  if (b.dataset.avant) return;
  const largeur = b.offsetWidth;
  b.dataset.avant = b.textContent!.trim();
  b.style.minWidth = `${largeur}px`;
  b.innerHTML = '<svg class="coche" viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="M4 13l5.5 5.5L20 6"></path></svg>';
  b.append(texte);
  setTimeout(() => { b.textContent = b.dataset.avant!; delete b.dataset.avant; b.style.minWidth = ''; }, 2400);
}
