import { placerNoms } from '../donnees/etiquettes';
import { VUES } from '../donnees/projection';

// Carte : choisir un épisode dans la liste ou un point sur la carte. A6 au moment du choix.
const atlas = document.querySelector<HTMLElement>('.atlas');

if (atlas) {
  const lignes = [...atlas.querySelectorAll<HTMLElement>('.liste-carte li')];
  const lieux = [...atlas.querySelectorAll<HTMLElement>('.lieu')];
  const fils = [...atlas.querySelectorAll<SVGGElement>('.fil')];
  const fond = atlas.querySelector<HTMLElement>('.fond')!;
  const etat = atlas.querySelector<HTMLElement>('.etat-carte')!;
  const tout = atlas.querySelector<HTMLButtonElement>('.tout')!;
  const vues = [...atlas.querySelectorAll<HTMLButtonElement>('[data-voir]')];
  const deLieu = (l: HTMLElement) => l.dataset.episodes!.split(' ');

  const carte = atlas.querySelector<HTMLElement>('.carte')!;
  /** Replace les noms visibles selon la taille de l'écran, le cadrage et le choix. */
  function nommer() {
    const vue = VUES[atlas!.dataset.vue as keyof typeof VUES];
    const choix = atlas!.classList.contains('choix');
    const vus = lieux.filter((l) => !choix || l.classList.contains('vu'));
    const pixels = Math.min(carte.clientWidth, (carte.clientHeight * vue.l) / vue.h);
    const points = vus.map((l) => ({ nom: l.dataset.lieu!, x: Number(l.style.getPropertyValue('--x')), y: Number(l.style.getPropertyValue('--y')) }));
    placerNoms(points, vue, pixels, choix).forEach((c, i) => (vus[i]!.dataset.cote = c));
  }
  const cadrer = (vue: string) => {
    atlas.dataset.vue = vue;
    dispatchEvent(new Event('carte-cadre'));
    nommer();
    vues.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.voir === vue)));
  };
  const rejouer = () => {
    atlas.classList.remove('trace');
    void atlas.offsetWidth;
    atlas.classList.add('trace');
    dispatchEvent(new Event('carte-trace')); // pour la carte en 3D
  };

  /** Montre les épisodes donnés ; sans épisode, montre tout. Un lieu choisi n'éclaire que lui. */
  function montrer(ids: string[], lieu?: HTMLElement) {
    const choix = new Set(ids);
    atlas!.classList.toggle('choix', choix.size > 0);
    tout.hidden = choix.size === 0;
    for (const l of lignes) {
      const oui = choix.has(l.dataset.id!);
      l.classList.toggle('choisi', oui);
      l.querySelector('button')!.setAttribute('aria-pressed', String(oui));
    }
    fils.forEach((f) => f.classList.toggle('vu', choix.has(f.dataset.episodeId!)));
    lieux.forEach((l) => l.classList.toggle('vu', deLieu(l).some((id) => choix.has(id))));
    etat.textContent = lieu ? `${lieu.dataset.lieu} : ${ids.length} épisode${ids.length > 1 ? 's' : ''}` : '';
    if (choix.size) {
      // Un lieu hors du cadrage actuel : on élargit.
      const boite = carte.getBoundingClientRect();
      const dehors = lieux.some((l) => {
        if (!l.classList.contains('vu')) return false;
        const r = l.getBoundingClientRect();
        return r.left < boite.left || r.left > boite.right || r.top < boite.top || r.top > boite.bottom;
      });
      if (dehors) cadrer('monde');
    }
    nommer();
    rejouer();
  }

  lignes.forEach((l) => l.querySelector('button')!.addEventListener('click', () => {
    montrer(l.classList.contains('choisi') && atlas.querySelectorAll('.choisi').length === 1 ? [] : [l.dataset.id!]);
  }));
  tout.addEventListener('click', () => { montrer([]); lignes[0]?.querySelector('button')?.focus(); });
  vues.forEach((b) => b.addEventListener('click', () => cadrer(b.dataset.voir!)));

  // Toucher près d'un point suffit : on prend le lieu le plus proche, à 28 px au plus.
  fond.addEventListener('click', (e) => {
    let proche: HTMLElement | undefined, min = 28;
    for (const l of lieux) {
      const r = l.getBoundingClientRect(), d = Math.hypot(e.clientX - r.left, e.clientY - r.top);
      if (d < min) { min = d; proche = l; }
    }
    if (!proche) return;
    const ids = deLieu(proche);
    montrer(ids, proche);
    lignes.find((l) => ids.includes(l.dataset.id!))?.scrollIntoView({ block: 'nearest', behavior: document.documentElement.classList.contains('calme') ? 'auto' : 'smooth' });
  });

  const adresse = () => {
    const l = lignes.find((x) => x.id === decodeURIComponent(location.hash.slice(1)));
    if (l) montrer([l.dataset.id!]);
  };
  new ResizeObserver(nommer).observe(carte);
  addEventListener('hashchange', adresse);
  if (location.hash) adresse(); else rejouer();
}
