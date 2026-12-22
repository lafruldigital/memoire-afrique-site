// La barre des pages : l'étiquette d'or s'étire vers la page visée. Et le menu complet, qui s'ouvre depuis son bouton.
const racine = document.documentElement;
const calme = () => racine.classList.contains('calme');

for (const liste of document.querySelectorAll<HTMLElement>('[data-onglets]')) {
  const liens = [...liste.querySelectorAll<HTMLAnchorElement>('a')], nom = `onglet-${liste.dataset.onglets}`;
  // Deux couches : le texte sombre n'apparaît que sous l'étiquette, il reste lisible pendant le trajet.
  const dessus = liste.querySelector<HTMLElement>('.dessus')!;
  const depart = liens.findIndex((l) => l.getAttribute('aria-current'));
  let ici = -1;
  const aller = (j: number, vite = false) => {
    const l = liens[j], W = liste.offsetWidth;
    dessus.classList.toggle('tout-de-suite', vite);
    dessus.classList.toggle('retour', j < ici);
    if (!l?.offsetWidth) { const x = liens[ici]?.offsetWidth ? liens[ici]!.parentElement!.offsetLeft + liens[ici]!.offsetWidth / 2 : 0; dessus.style.setProperty('--onglet-g', `${x}px`); dessus.style.setProperty('--onglet-d', `${W - x}px`); return; }
    if (ici < 0 && !vite) { const x = l.parentElement!.offsetLeft + l.offsetWidth / 2; dessus.classList.add('tout-de-suite'); dessus.style.setProperty('--onglet-g', `${x}px`); dessus.style.setProperty('--onglet-d', `${W - x}px`); void dessus.offsetWidth; dessus.classList.remove('tout-de-suite'); }
    ici = j;
    const g = l.parentElement!.offsetLeft;
    dessus.style.setProperty('--onglet-g', `${g}px`);
    dessus.style.setProperty('--onglet-d', `${W - g - l.offsetWidth}px`);
  };
  // L'étiquette part de la page précédente, même si elle vient d'une autre page du site.
  let avant = -1;
  try { avant = Number(sessionStorage.getItem(nom) ?? -1); sessionStorage.setItem(nom, String(depart)); } catch {}
  if (matchMedia('(hover: hover)').matches) {
    liens.forEach((l, j) => l.addEventListener('pointerenter', () => aller(j)));
    liste.addEventListener('pointerleave', () => aller(depart));
  }
  liens.forEach((l, j) => l.addEventListener('focus', () => { if (l.matches(':focus-visible')) aller(j); }));
  liste.addEventListener('focusout', (e) => { if (!liste.contains(e.relatedTarget as Node)) aller(depart); });
  // La place se lit après la mise en page, sans la forcer. Premier passage : l'étiquette glisse depuis la page précédente.
  let vient = depart >= 0 && avant >= 0 && avant !== depart && !calme();
  new ResizeObserver(() => {
    if (vient && liste.offsetWidth) { vient = false; aller(avant, true); requestAnimationFrame(() => requestAnimationFrame(() => aller(depart))); }
    else aller(depart, true);
  }).observe(liste);
}

const menu = document.querySelector<HTMLDialogElement>('#menu');
if (menu) {
  menu.querySelectorAll<HTMLElement>('.groupe li').forEach((l, i) => l.style.setProperty('--n', String(i)));
  const depuis = (e: Element) => { const r = e.getBoundingClientRect(); menu.style.setProperty('--mx', `${r.left + r.width / 2}px`); menu.style.setProperty('--my', `${r.top + r.height / 2}px`); };
  let bouton: HTMLElement | null = null;
  const fermer = () => {
    if (!menu.open || menu.classList.contains('ferme')) return;
    if (bouton) depuis(bouton);
    menu.classList.replace('ouvre', 'ferme');
    setTimeout(() => { menu.close(); menu.classList.remove('ferme'); }, calme() ? 0 : 210);
  };
  for (const b of document.querySelectorAll<HTMLElement>('[data-menu]')) {
    b.setAttribute('role', 'button');
    b.setAttribute('aria-haspopup', 'dialog');
    const ouvrir = (e: Event) => { e.preventDefault(); bouton = b; depuis(b); menu.classList.add('ouvre'); menu.showModal(); menu.querySelector<HTMLElement>('.fermer')!.focus(); };
    b.addEventListener('click', ouvrir);
    b.addEventListener('keydown', (e) => { if (e.key === ' ') ouvrir(e); });
  }
  menu.querySelector('.fermer')!.addEventListener('click', fermer);
  menu.addEventListener('cancel', (e) => { e.preventDefault(); fermer(); });
  menu.addEventListener('click', (e) => { if ((e.target as Element).closest('a')?.hash) fermer(); });
  addEventListener('pageshow', (e) => { if (e.persisted && menu.open) menu.close(); });
}
export {};
