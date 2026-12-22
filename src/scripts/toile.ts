// A1 : la Toile se tisse une fois par session. Sur téléphone, elle est sous la présentation :
// le tissage attend qu'elle entre à l'écran, sinon personne ne le verrait.
// A2 : un fil traverse chaque carreau qui entre à l'écran, puis l'étoffe s'ouvre (400 ms).
// A3 : sur écran tactile, le carreau arrivé au centre se soulève et montre son image (200 ms).
import { rideauLeve } from './rideau';

const tactile = matchMedia('(hover: none)');
const racine = document.documentElement;
const metier = document.querySelector<HTMLElement>('.metier');
const tisses = [...document.querySelectorAll<HTMLElement>('.toile .carreau--tisse')];

const a1 = racine.classList.contains('a1') && metier !== null;
if (a1) {
  const jouer = () => {
    racine.classList.remove('a1-attend');
    void rideauLeve().then(() => setTimeout(() => racine.classList.remove('a1'), 1300));
  };
  // La position vient de l'observateur : la demander tout de suite obligerait à recalculer la page.
  const arrivee = new IntersectionObserver(([v]) => {
    if (!v?.isIntersecting) return racine.classList.add('a1-attend');
    arrivee.disconnect();
    jouer();
  }, { root: document, rootMargin: '0px 0px -30% 0px' });
  arrivee.observe(metier);
}

if (!racine.classList.contains('calme') && 'IntersectionObserver' in window) {
  // Premier passage de l'observateur : les carreaux sous l'écran attendent leur tour, les autres sont déjà tissés.
  const attente = tisses.filter((c) => !(a1 && c.matches(':nth-child(-n + 4)'))), neufs = new Set<Element>(attente);
  const entree = new IntersectionObserver((vus) => {
    for (const v of vus) {
      const c = v.target as HTMLElement;
      if (neufs.delete(c)) {
        if (v.boundingClientRect.top > innerHeight) c.classList.add('en-attente'); else entree.unobserve(c);
        continue;
      }
      if (!v.isIntersecting) continue;
      entree.unobserve(c);
      c.classList.replace('en-attente', 'se-tisse');
      c.querySelector('.tissage')?.addEventListener('animationend', () => c.classList.remove('se-tisse'), { once: true });
    }
  }, { root: document, rootMargin: '0px 0px -12% 0px' });
  attente.forEach((c) => entree.observe(c));

  // Une recherche dans la page ou une arrivée par un lien ne doit jamais laisser un carreau caché.
  addEventListener('beforeprint', () => attente.forEach((c) => c.classList.remove('en-attente')));
}

if (tactile.matches) {
  const centre = new IntersectionObserver((vus) => {
    for (const v of vus) v.target.classList.toggle('au-centre', v.isIntersecting);
  }, { root: document, rootMargin: '-46% 0px -46% 0px' });
  document.querySelectorAll('.toile .carreau').forEach((c) => centre.observe(c));
}

// Un carreau à venir : la lumière suit la souris sur l'archive.
for (const p of document.querySelectorAll<HTMLElement>('.penombre')) {
  p.closest('.carreau')!.addEventListener('pointermove', (e) => {
    const r = p.getBoundingClientRect(), m = e as PointerEvent;
    p.style.setProperty('--lx', `${m.clientX - r.left}px`);
    p.style.setProperty('--ly', `${m.clientY - r.top}px`);
  }, { passive: true });
}

// Le choix « Voir en liste » est gardé pendant la visite.
const bascule = document.querySelector<HTMLInputElement>('#vue-liste');
if (bascule) {
  try { bascule.checked = sessionStorage.getItem('vue') === 'liste'; } catch {}
  bascule.addEventListener('change', () => {
    try { sessionStorage.setItem('vue', bascule.checked ? 'liste' : 'toile'); } catch {}
  });
}
export {};
