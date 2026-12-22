// La loupe suit la main avec un léger retard, comme un objet lourd. La grande image n'est chargée qu'à son arrivée à l'écran.
const ZOOM = 2.7;
for (const f of document.querySelectorAll<HTMLElement>('[data-loupe]')) {
  const cadre = f.querySelector<HTMLElement>('.loupe-cadre')!, verre = f.querySelector<HTMLElement>('.verre')!, s = getComputedStyle(f);
  let x = parseFloat(s.getPropertyValue('--x')), y = parseFloat(s.getPropertyValue('--y')), bx = x, by = y, tourne = false, W = 1, H = 1, D = 1, tenue = false;
  const calme = () => document.documentElement.classList.contains('calme');
  const poser = () => {
    verre.style.left = `${x * 100}%`; verre.style.top = `${y * 100}%`;
    verre.style.setProperty('--px', `${D / 2 - 6 - x * W * ZOOM}px`); verre.style.setProperty('--py', `${D / 2 - 6 - y * H * ZOOM}px`);
  };
  const pas = () => {
    x += (bx - x) * (calme() ? 1 : 0.16); y += (by - y) * (calme() ? 1 : 0.16);
    poser();
    tourne = Math.abs(bx - x) + Math.abs(by - y) > 0.0006;
    if (tourne) requestAnimationFrame(pas);
  };
  const viser = (a: number, b: number) => { bx = Math.min(1, Math.max(0, a)); by = Math.min(1, Math.max(0, b)); if (!tourne) { tourne = true; requestAnimationFrame(pas); } };
  const suivre = (e: PointerEvent) => { const r = cadre.getBoundingClientRect(); viser((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); };
  new ResizeObserver(() => {
    W = cadre.clientWidth; H = cadre.clientHeight; D = verre.offsetWidth;
    verre.style.setProperty('--tx', `${W * ZOOM}px`); verre.style.setProperty('--ty', `${H * ZOOM}px`);
    poser();
  }).observe(cadre);
  cadre.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || tenue) suivre(e); });
  cadre.addEventListener('click', (e) => { if (e.detail) suivre(e as PointerEvent); });
  verre.addEventListener('pointerdown', (e) => { tenue = true; verre.setPointerCapture(e.pointerId); });
  for (const t of ['pointerup', 'pointercancel']) verre.addEventListener(t, () => (tenue = false));
  verre.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, -0.07], ArrowDown: [0, 0.07] }[e.key];
    if (d) { e.preventDefault(); viser(bx + d[0]!, by + d[1]!); }
  });
  const arrivee = new IntersectionObserver(([v]) => {
    if (!v?.isIntersecting) return;
    arrivee.disconnect();
    verre.style.setProperty('--grande', `image-set(url("${W > 700 ? f.dataset.grande : f.dataset.petite}") type("image/avif"), url("${f.dataset.secours}") type("image/webp"))`);
    // Un premier petit voyage montre que la loupe bouge.
    if (!calme()) { const [a, b] = [bx, by]; viser(a - 0.2, b - 0.12); setTimeout(() => { if (bx === Math.max(0, a - 0.2)) viser(a, b); }, 900); }
  }, { threshold: 0.35 });
  arrivee.observe(cadre);
}
export {};
