// La lecture d'un récit long : le fil avance, la carte et la frise suivent le chapitre, une source s'ouvre sur place.
const recit = document.querySelector<HTMLElement>('[data-recit]')!;
const pages = recit.querySelector<HTMLElement>('.pages')!, barre = recit.querySelector<HTMLElement>('.barre-recit')!;
const chapitres = [...pages.querySelectorAll<HTMLElement>('.chapitre')];
const sommaire = document.getElementById('sommaire-recit')!, compagnon = recit.querySelector<HTMLElement>('.compagnon');
const numero = barre.querySelector('.numero-ici')!, titre = barre.querySelector('.titre-ici')!, reste = barre.querySelector<HTMLElement>('.temps-restant')!;
const noeuds = [...barre.querySelectorAll<HTMLElement>('.noeud')], minutes = Number(recit.dataset.minutes);
const borner = (v: number) => Math.max(0, Math.min(1, v));

/* ---------- Où en est la lecture ---------- */
let hauts: number[] = [], debut = 0, fin = 1, ici = 0, demande = 0, restant = -1;
function mesurer() {
  const y = scrollY;
  hauts = chapitres.map((c) => c.getBoundingClientRect().top + y);
  debut = hauts[0]! - barre.offsetHeight;
  // La lecture est finie quand la dernière ligne arrive aux deux tiers de l'écran.
  fin = Math.max(debut + 1, pages.getBoundingClientRect().bottom + y - innerHeight * 0.68);
  noeuds.forEach((n, i) => { n.style.left = `${borner((hauts[i]! - barre.offsetHeight - debut) / (fin - debut)) * 100}%`; });
  demander();
}
function suivre() {
  demande = 0;
  const p = borner((scrollY - debut) / (fin - debut)), seuil = scrollY + innerHeight * 0.42;
  barre.style.setProperty('--p', p.toFixed(4));
  const m = Math.ceil(minutes * (1 - p));
  if (m !== restant) { restant = m; reste.textContent = m > 0 ? `Encore ${m} min` : 'Récit lu'; }
  let n = 1;
  hauts.forEach((h, i) => { if (h < seuil) n = i + 1; });
  noeuds.forEach((e, i) => e.classList.toggle('passe', i < n && scrollY >= debut - 4));
  if (n !== ici) choisir(n);
}
const demander = () => { demande ||= requestAnimationFrame(suivre); };

function choisir(n: number) {
  ici = n;
  const c = chapitres[n - 1]!;
  numero.textContent = `Chapitre ${n} sur ${chapitres.length}`;
  titre.textContent = c.dataset.titre!;
  for (const a of recit.querySelectorAll('#sommaire-recit a, .compagnon .frise-recit a')) {
    const vu = a.getAttribute('href') === `#chapitre-${n}`;
    if (vu) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
    a.closest('li')!.classList.toggle('ici', vu);
  }
  if (!compagnon) return;
  const atlas = compagnon.querySelector<HTMLElement>('.carte-recit')!;
  for (const e of atlas.querySelectorAll<HTMLElement>('.couche')) {
    const vu = e.dataset.chapitre === String(n);
    e.classList.toggle('ici', vu);
    if (!vu) continue;
    for (const v of e.dataset.vueChapitre!.split(';')) atlas.style.setProperty(...(v.split(':') as [string, string]));
    atlas.querySelector('.carte')!.setAttribute('aria-label', e.dataset.dit!);
  }
  compagnon.querySelector('.quand-ou')!.innerHTML = c.querySelector('.quand-ou')?.innerHTML ?? '';
}
sommaire.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) sommaire.hidePopover(); });
new ResizeObserver(mesurer).observe(pages);
addEventListener('resize', mesurer);
addEventListener('scroll', demander, { passive: true });
mesurer();

/* ---------- Une source, une mention : sur place ---------- */
const bulle = document.getElementById('bulle')!, contenu = bulle.querySelector<HTMLElement>('.contenu')!;
let ouverte: Element | null = null, fermeeA = 0;
bulle.addEventListener('beforetoggle', (e) => { if ((e as ToggleEvent).newState === 'closed') fermeeA = performance.now(); });
bulle.addEventListener('click', (e) => { if ((e.target as Element).closest('a[href^="#"], .fermer-bulle')) bulle.hidePopover(); });

function remplir(e: HTMLElement) {
  contenu.replaceChildren();
  const ajouter = (balise: string, classe: string, texte: string) => { const x = document.createElement(balise); x.className = classe; x.textContent = texte; contenu.append(x); return x; };
  if (e.dataset.source) {
    const s = document.getElementById(`source-${e.dataset.source}`)!;
    ajouter('p', 'bulle-nom', `Source ${e.dataset.source}`);
    for (const m of s.querySelectorAll('.source-titre, .source-auteur, .appuie')) contenu.append(m.cloneNode(true));
    const p = ajouter('p', 'bulle-suite', ''), a = document.createElement('a');
    a.href = '#titre-sources'; a.textContent = 'Voir toutes les sources'; p.append(a);
  } else {
    ajouter('p', 'bulle-nom', e.dataset.degre === 'debattu' ? 'Fait débattu' : 'Fait incertain');
    const dit = e.dataset.dit!;
    ajouter('p', '', dit[0]!.toUpperCase() + dit.slice(1) + (/[.!?…]$/.test(dit) ? '' : '.'));
    const p = ajouter('p', 'bulle-suite', ''), a = document.createElement('a');
    a.href = '/sources/#certitude'; a.textContent = 'Nos degrés de certitude'; p.append(a);
  }
  bulle.setAttribute('aria-label', contenu.firstElementChild!.textContent!);
}
recit.addEventListener('click', (ev) => {
  const e = (ev.target as Element).closest<HTMLElement>('.appel a, button.degre');
  if (!e || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
  ev.preventDefault();
  // Un second toucher sur le même numéro ferme la bulle : le navigateur vient de le faire.
  if (ev.detail > 0 && e === ouverte && performance.now() - fermeeA < 350) { ouverte = null; return; }
  ouverte = e;
  remplir(e);
  bulle.showPopover();
  // Sur ordinateur, sous le numéro ; sur téléphone, le style la pose au-dessus de la barre du bas.
  if (matchMedia('(min-width: 48rem)').matches) {
    const r = e.getBoundingClientRect(), b = bulle.getBoundingClientRect(), l = document.documentElement.clientWidth;
    const bas = r.bottom + 12 + b.height < innerHeight || r.top - 12 - b.height < barre.offsetHeight;
    bulle.style.left = `${Math.max(12, Math.min(l - b.width - 12, r.left + r.width / 2 - b.width / 2))}px`;
    bulle.style.top = `${scrollY + (bas ? r.bottom + 12 : r.top - 12 - b.height)}px`;
  } else { bulle.style.left = ''; bulle.style.top = ''; }
  bulle.focus({ preventScroll: true });
});
export {};
