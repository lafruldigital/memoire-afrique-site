// L'archive sans 3D : le défilement découvre le document, une navette suit le bord. Sert aussi en attendant la 3D.
import { etape } from './defilement';

const racine = document.documentElement, figures = [...document.querySelectorAll<HTMLElement>('[data-archive]')];
let demande = 0;
function suivre() {
  demande = 0;
  if (racine.classList.contains('t3d-pret') || racine.classList.contains('calme')) return;
  for (const f of figures) {
    const r = f.getBoundingClientRect();
    if (r.bottom < -50 || r.top > innerHeight + 50) continue;
    const e = etape(f);
    f.style.setProperty('--front', e.front.toFixed(4));
    f.style.setProperty('--net', e.net.toFixed(3));
  }
}
const demander = () => { demande ||= requestAnimationFrame(suivre); };
if (figures.length) {
  addEventListener('scroll', demander, { passive: true });
  addEventListener('resize', demander);
  addEventListener('calme', demander);
  demander();
}
