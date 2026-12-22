// La lumière suit la souris sur un document dans la pénombre ; au doigt, elle vient quand il est au milieu de l'écran.
const hotes = [...document.querySelectorAll<HTMLElement>('.penombre')].map((p) => ({ p, hote: p.closest<HTMLElement>('li, .carreau, article') ?? p }));
for (const { p, hote } of hotes) {
  hote.addEventListener('pointermove', (e) => {
    const r = p.getBoundingClientRect();
    p.style.setProperty('--lx', `${e.clientX - r.left}px`);
    p.style.setProperty('--ly', `${e.clientY - r.top}px`);
  }, { passive: true });
}
if (matchMedia('(hover: none)').matches) {
  const centre = new IntersectionObserver((vus) => { for (const v of vus) v.target.classList.toggle('au-centre', v.isIntersecting); }, { root: document, rootMargin: '-38% 0px -38% 0px' });
  hotes.forEach(({ hote }) => { if (!hote.closest('.toile')) centre.observe(hote); });
}
export {};
