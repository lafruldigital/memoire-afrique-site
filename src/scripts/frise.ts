// A5 : le fil d'or se tire avec le défilement et noue un point à chaque épisode.
const frise = document.querySelector<HTMLElement>('.frise');
const racine = document.documentElement;

if (frise) {
  const fil = frise.querySelector<HTMLElement>('.axe i')!;
  const points = [...frise.querySelectorAll<HTMLElement>('.point')];
  let hauteurs: number[] = [];
  let haut = 0, total = 1, prevu = false;

  const mesurer = () => {
    const r = frise.getBoundingClientRect();
    haut = r.top + scrollY;
    total = r.height;
    hauteurs = points.map((p) => p.getBoundingClientRect().top + scrollY - haut + 16);
    tirer();
  };
  const tirer = () => {
    prevu = false;
    const bas = scrollY + innerHeight >= racine.scrollHeight - 4;
    const bout = bas ? total : Math.min(total, Math.max(0, scrollY + innerHeight * 0.66 - haut));
    // Sur le fil seul : une variable posée sur la frise ferait recalculer le style de tous les épisodes.
    fil.style.transform = `translateY(${(bout / total - 1) * 100}%)`;
    frise.classList.toggle('fini', bout >= total);
    // Un nœud fait reste noué : le texte, lui, est toujours lisible.
    points.forEach((p, i) => { if (hauteurs[i]! <= bout) p.classList.add('noue'); });
  };
  const suivre = () => { if (!prevu) { prevu = true; requestAnimationFrame(tirer); } };
  const regler = () => {
    const actif = !racine.classList.contains('calme');
    frise.classList.toggle('suit', actif);
    removeEventListener('scroll', suivre);
    if (!actif) fil.style.transform = '';
    if (actif) { addEventListener('scroll', suivre, { passive: true }); mesurer(); }
  };
  new ResizeObserver(() => { if (frise.classList.contains('suit')) mesurer(); }).observe(frise);
  addEventListener('calme', regler);
  regler();
}
export {};
