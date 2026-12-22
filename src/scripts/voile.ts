// Le voile se tire une fois, quand le document entre à l'écran.
import { rideauLeve } from './rideau';

const vus = new IntersectionObserver((liste) => {
  for (const v of liste) if (v.isIntersecting) { vus.unobserve(v.target); v.target.classList.add('tire'); }
}, { rootMargin: '0px 0px -14% 0px' });
void rideauLeve().then(() => document.querySelectorAll('[data-voile]').forEach((e) => vus.observe(e)));
