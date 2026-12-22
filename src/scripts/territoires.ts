import { REGLE } from '../donnees/regle';
import { placerNoms } from '../donnees/etiquettes';
import { vueDe } from '../donnees/projection';

// Les cartes à thèmes : choisir un territoire sur la carte, dans la liste ou dans le temps.
const atlas = document.querySelector<HTMLElement>('.territoires');

if (atlas) {
  const tous = <T extends Element>(q: string) => [...atlas.querySelectorAll<T>(q)];
  const un = <T extends Element>(q: string) => atlas.querySelector<T>(q)!;
  const racine = document.documentElement, calme = () => racine.classList.contains('calme'), large = matchMedia('(min-width: 64rem)');
  const notices = tous<HTMLElement>('.notice'), lieux = tous<HTMLElement>('.lieu'), carte = un<HTMLElement>('.carte'), fond = un<HTMLElement>('.fond');
  const zones = tous<SVGPolygonElement>('.zone'), fils = tous<SVGGElement>('.fil'), panneau = un<HTMLElement>('.panneau'), etat = un<HTMLElement>('.etat-carte');
  const annee = un<HTMLInputElement>('#annee'), dit = un<HTMLOutputElement>('.epoque output'), toutes = un<HTMLButtonElement>('.toutes'), recul = un<HTMLButtonElement>('.recul');
  const lien = un<SVGSVGElement>('.lien-fiche'), trait = lien.querySelector('path')!, bout = lien.querySelector('circle')!;
  const { un: mot = '', plusieurs = '', fem = '' } = atlas.dataset, moments = 'moments' in atlas.dataset;
  const tour = new Map(zones.map((z) => [z.dataset.notice!, z.getAttribute('points')!.split(' ').map((p) => p.split(',').map(Number) as [number, number])]));
  let choisi: string | null = null, actifs = new Set(notices.map((x) => x.dataset.notice!)), sommet = 0;

  /* ---------- La carte ---------- */
  function nommer() {
    const vue = vueDe(atlas!), pixels = Math.min(carte.clientWidth - 44, ((carte.clientHeight - 54) * vue.l) / vue.h), corps = parseFloat(getComputedStyle(lieux[0]!.querySelector('b')!).fontSize);
    const vus = lieux.filter((l) => !l.classList.contains('tu'));
    const points = vus.map((l) => ({ nom: (choisi ? l.dataset.lieu : l.dataset.court ?? l.dataset.lieu)!, x: Number(l.style.getPropertyValue('--x')), y: Number(l.style.getPropertyValue('--y')) }));
    placerNoms(points, vue, pixels, !!choisi, corps * (choisi ? 0.54 : 0.6), corps * 1.36).forEach((c, i) => { vus[i]!.dataset.cote = c; vus[i]!.querySelector('b')!.textContent = points[i]!.nom; });
  }
  function cadrer(cadre?: string) {
    if (cadre) {
      atlas!.dataset.cadre = cadre;
      cadre.split(' ').forEach((v, i) => atlas!.style.setProperty(['--vx', '--vy', '--vl', '--vh'][i]!, v));
    } else { delete atlas!.dataset.cadre; for (const v of ['--vx', '--vy', '--vl', '--vh']) atlas!.style.removeProperty(v); }
    recul.hidden = !cadre;
    dispatchEvent(new Event('carte-cadre'));
  }
  /** « rejouer » : les fils se tendent et les points se nouent de nouveau (A6). Dans le temps, seuls les nouveaux venus bougent. */
  function peindre(rejouer = true) {
    const vu = (id: string) => (choisi ? id === choisi : actifs.has(id));
    atlas!.classList.toggle('choix', !!choisi);
    zones.forEach((z) => z.classList.toggle('actif', vu(z.dataset.notice!)));
    fils.forEach((f) => { f.classList.toggle('actif', vu(f.dataset.notice!)); f.classList.toggle('vu', f.dataset.notice === choisi); });
    lieux.forEach((l) => {
      const oui = vu(l.dataset.notice!) && (!!choisi || l.classList.contains('centre'));
      l.classList.toggle('tu', !oui);
      l.classList.toggle('vu', oui && !!choisi);
    });
    nommer();
    if (!rejouer) { atlas!.classList.remove('trace'); dispatchEvent(new Event('carte-zones')); return; }
    atlas!.classList.remove('trace'); void atlas!.offsetWidth; atlas!.classList.add('trace');
    dispatchEvent(new Event('carte-trace'));
  }

  /* ---------- Le fil d'or, du territoire à la feuille ---------- */
  function relier() {
    const l = choisi && lieux.find((x) => x.dataset.notice === choisi && x.classList.contains('centre')), h = panneau.querySelector('.choisi');
    if (!l || !h || !large.matches) { lien.classList.remove('tendu'); return; }
    const a = atlas!.getBoundingClientRect(), p = l.getBoundingClientRect(), c = carte.getBoundingClientRect(), f = h.getBoundingClientRect();
    const x = p.left - a.left, y = p.top - a.top, X = f.left - a.left - 2, Y = Math.max(f.top + 62, c.top + 40) - a.top;
    const dedans = p.left > c.left && p.left < c.right && p.top > c.top && p.top < c.bottom && f.bottom > c.top + 90;
    lien.style.visibility = dedans ? '' : 'hidden';
    // Le fil part vers le haut, au-dessus des noms, puis descend vers la feuille.
    const haut = Math.max(c.top - a.top + 14, Math.min(y - 110, Y + (y - Y) * 0.25));
    trait.setAttribute('d', `M${x.toFixed(1)} ${y.toFixed(1)}C${(x + (X - x) * 0.04).toFixed(1)} ${haut.toFixed(1)} ${(x + (X - x) * 0.45).toFixed(1)} ${(Y - 6).toFixed(1)} ${X.toFixed(1)} ${Y.toFixed(1)}`);
    bout.setAttribute('cx', X.toFixed(1)); bout.setAttribute('cy', Y.toFixed(1));
  }
  let suivi = 0, fin = 0;
  /** La carte voyage : le fil la suit jusqu'à son arrivée. */
  function suivre(ms = 0) {
    fin = Math.max(fin, performance.now() + ms);
    if (suivi) return;
    const pas = () => { suivi = 0; relier(); if (performance.now() < fin) suivi = requestAnimationFrame(pas); };
    suivi = requestAnimationFrame(pas);
  }

  /* ---------- Choisir, revenir ---------- */
  function choisir(id: string | null, { adresse = true, focus = false } = {}) {
    if (id === choisi) return;
    const avant = choisi;
    if (!avant) sommet = scrollY;
    choisi = id;
    for (const x of notices) {
      const oui = x.dataset.notice === id;
      x.classList.toggle('choisi', oui);
      x.querySelector('h2 button')!.setAttribute('aria-expanded', String(oui));
    }
    panneau.classList.toggle('ouvert', !!id);
    const n = notices.find((x) => x.dataset.notice === id);
    etat.textContent = '';
    cadrer(n?.dataset.cadre);
    peindre();
    if (adresse) {
      // Ouvrir une notice ajoute une étape : le bouton « retour » du téléphone la referme.
      if (id && !avant) history.pushState({ notice: true }, '', `#${id}`);
      else if (id) history.replaceState(history.state, '', `#${id}`);
      else if (history.state?.notice) history.back();
      else history.replaceState(null, '', location.pathname + location.search);
    }
    if (n) {
      // Le haut de la feuille doit être à l'écran ; sur téléphone, juste sous la carte.
      const b = n.getBoundingClientRect(), seuil = large.matches ? 72 : carte.getBoundingClientRect().height + 70;
      if (b.top < seuil || b.top > innerHeight * 0.72) n.scrollIntoView({ block: 'start', behavior: calme() || avant ? 'auto' : 'smooth' });
    } else if (avant) scrollTo({ top: sommet, behavior: 'auto' });
    if (focus) (n ?? notices.find((x) => x.dataset.notice === avant))?.querySelector<HTMLElement>('h2 button')?.focus({ preventScroll: true });
    // Le fil se tend une fois la feuille posée.
    lien.classList.remove('tendu'); trait.style.setProperty('--reste', '1');
    if (id) requestAnimationFrame(() => { relier(); lien.classList.add('tendu'); void lien.getBoundingClientRect(); trait.style.setProperty('--reste', '0'); suivre(1500); });
  }

  notices.forEach((x) => x.querySelector('h2 button')!.addEventListener('click', () => choisir(x.dataset.notice!)));
  tous<HTMLButtonElement>('[data-aller]').forEach((b) => b.addEventListener('click', () => choisir(b.dataset.aller!, { focus: true })));
  recul.addEventListener('click', () => choisir(null, { focus: true }));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && choisi && !document.querySelector('dialog[open]')) choisir(null, { focus: true }); });

  /** Sous le doigt : le lieu le plus proche, sinon le territoire. Le plus petit l'emporte : il est souvent posé sur un plus grand. */
  function sous(e: MouseEvent): string | null {
    let proche: string | null = null, min = 26;
    for (const l of lieux) {
      if (l.classList.contains('tu')) continue;
      const r = l.getBoundingClientRect(), d = Math.hypot(e.clientX - r.left, e.clientY - r.top);
      if (d < min) { min = d; proche = l.dataset.notice!; }
    }
    if (proche) return proche;
    const nom = (e.target as Element).closest<HTMLElement>('.lieu');
    if (nom) return nom.dataset.notice!;
    const f = fond.getBoundingClientRect(), x = ((e.clientX - f.left) / f.width) * 2000, y = ((e.clientY - f.top) / f.height) * 2000;
    let aire = Infinity, bord = (14 / f.width) * 2000, voisin: string | null = null; // un territoire étroit se touche aussi juste à côté
    for (const [id, p] of tour) {
      if (choisi ? id !== choisi : !actifs.has(id)) continue;
      let dans = false, s = 0;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const [xi, yi] = p[i]!, [xj, yj] = p[j]!;
        s += xj * yi - xi * yj;
        const ex = xj - xi, ey = yj - yi, t = Math.max(0, Math.min(1, ((x - xi) * ex + (y - yi) * ey) / (ex * ex + ey * ey || 1))), d = Math.hypot(x - xi - ex * t, y - yi - ey * t);
        if (d < bord) { bord = d; voisin = id; }
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dans = !dans;
      }
      if (dans && Math.abs(s) < aire) { aire = Math.abs(s); proche = id; }
    }
    return proche ?? voisin;
  }
  carte.addEventListener('click', (e) => { const id = sous(e); if (id) choisir(id); else if (choisi) choisir(null); });
  let survol = 0;
  carte.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || survol) return;
    survol = requestAnimationFrame(() => {
      survol = 0;
      const id = choisi ? null : sous(e);
      carte.style.cursor = id ? 'pointer' : '';
      etat.textContent = id ? notices.find((x) => x.dataset.notice === id)!.querySelector('h2')!.textContent : '';
    });
  });
  carte.addEventListener('pointerleave', () => { if (!choisi) etat.textContent = ''; });

  /* ---------- Remonter le temps ---------- */
  const enAnnee = (p: number) => { const i = Math.max(1, REGLE.findIndex(([, q]) => q >= p)), [[a0, p0], [a1, p1]] = [REGLE[i - 1]!, REGLE[i]!]; return a0 + ((p - p0) / (p1 - p0)) * (a1 - a0); };
  function remonter() {
    const v = Number(annee.value) / 1000, sansFiltre = v >= 1;
    let a = enAnnee(v); a = Math.round(a / (a < 1000 ? 50 : 10)) * (a < 1000 ? 50 : 10) || 1;
    const ici = notices.filter((x) => sansFiltre || (Number(x.dataset.debut) <= a && (moments || Number(x.dataset.fin) >= a)));
    const quand = sansFiltre ? 'Toutes les époques' : a < 0 ? `Vers ${-a} avant notre ère` : `Vers ${a}`;
    dit.textContent = sansFiltre ? quand : `${quand} : ${ici.length ? `${ici.length} ${ici.length > 1 ? plusieurs : mot}${moments ? ` déjà apparue${ici.length > 1 ? 's' : ''}` : ''}` : `aucun${fem} ${mot} sur cette carte`}`;
    annee.setAttribute('aria-valuetext', dit.textContent);
    toutes.hidden = sansFiltre;
    const cle = ici.map((x) => x.dataset.notice).join();
    if (cle === [...actifs].join()) return;
    actifs = new Set(ici.map((x) => x.dataset.notice!));
    notices.forEach((x) => x.classList.toggle('hors', !actifs.has(x.dataset.notice!)));
    peindre(false);
  }
  annee.addEventListener('input', remonter);
  toutes.addEventListener('click', () => { annee.value = '1000'; remonter(); annee.focus(); });

  /* ---------- Départ ---------- */
  const lire = () => { const id = decodeURIComponent(location.hash.slice(1)); return notices.some((x) => x.dataset.notice === id) ? id : null; };
  new ResizeObserver(() => { nommer(); suivre(); }).observe(carte);
  addEventListener('scroll', () => { if (choisi) suivre(); }, { passive: true });
  addEventListener('resize', () => suivre());
  for (const f of ['popstate', 'hashchange']) addEventListener(f, () => choisir(lire(), { adresse: false }));
  if (Number(annee.value) < 1000) remonter();
  peindre();
  const id = lire();
  if (id) choisir(id, { adresse: false });
}
