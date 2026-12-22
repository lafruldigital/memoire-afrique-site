// Ce que l'accueil, la carte et la frise partagent en 3D : démarrer sans bloquer la page, suivre le doigt et le défilement,
// dessiner image par image, alléger sur un appareil lent, et revenir à la page dessinée si la 3D n'est pas possible.
import { rideauFerme, rideauLeve, sceauPose } from '../rideau';
import { creerMoteur, type Moteur, type Rect, type Sources } from './moteur';

const racine = document.documentElement;
/** Retour à la page ordinaire. */
export const abandonner = () => racine.classList.remove('t3d', 't3d-pret');

export const lineaire = (hex: string): number[] => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
export const ENCRE = lineaire('#241b15'), COTON = lineaire('#e7dac3'), OR = lineaire('#e3a72f');
export const FILS_COTON = ['#e7dac3', '#dccdb2', '#c9b897', '#f1e7d5'].flatMap(lineaire);
export const PLAT = [0, 0, 0] as const;
/** Rend la main au navigateur entre deux étapes : la page répond pendant la préparation. */
export const souffler = () => new Promise<void>((r) => setTimeout(r, 0));

export interface Instant {
  maintenant: number; dt: number; age: number;
  /** Animations arrêtées : une seule image, immobile. */
  fixe: boolean;
  /** Partie de la scène visible à l'écran. */
  haut: number; bas: number;
  vu(r: Rect, marge?: number): boolean;
}
export interface Jeu {
  mesurer(): void;
  /** Dessine une image ; « false » si la scène n'est pas encore prête (la page dessinée reste alors visible). */
  dessiner(i: Instant): void | false;
  /** Retire de la page tout ce que la 3D y a posé. */
  ranger(): void;
  /** Vrai tant qu'une animation est en cours : pas d'économie d'images à ce moment-là. */
  occupe?(): boolean;
  /** Hauteur de l'œil : au milieu de l'écran par défaut, au milieu de la scène pour la carte. */
  oeilFixe?: boolean;
  /** Force du doigt sur l'étoffe, 1 par défaut. */
  force?: number;
}
export interface Theatre {
  ou: HTMLElement; moteur: Moteur; tactile: boolean;
  doigt: { x: number; y: number; vitesse: number; dedans: boolean; bouge: number };
  placer(e: HTMLElement): Rect;
  demander(): void;
  calme(): boolean;
  /** Cadre fin du dessin, réduit sur un appareil lent. */
  vide: WebGLTexture;
}

async function ouvrir(ou: HTMLElement, sources: Sources, preparer: (t: Theatre) => Jeu) {
  const toile = ou.querySelector<HTMLCanvasElement>('.etoffe-3d')!;
  const pagePrete = document.readyState === 'complete' ? Promise.resolve() : new Promise((r) => addEventListener('load', r, { once: true }));
  await sceauPose();
  const moteur = await creerMoteur(toile, pagePrete, sources);
  if (!moteur) return abandonner();
  const { m } = moteur;
  await Promise.all([document.fonts.load('700 100px Ojuju'), document.fonts.ready]);
  await souffler();

  const tactile = matchMedia('(hover: none)').matches;
  const calme = () => racine.classList.contains('calme');
  const finesseVoulue = Math.min(devicePixelRatio || 1, innerWidth < 768 ? 1.75 : 1.5);
  let finesse = finesseVoulue, hauteur = 0, debut = performance.now(), lever = 0;

  /** Place d'un élément dans la scène, sans tenir compte des transformations. */
  const placer = (e: HTMLElement): Rect => {
    let x = 0, y = 0;
    for (let n: HTMLElement | null = e; n && n !== ou; n = n.offsetParent as HTMLElement | null) { x += n.offsetLeft; y += n.offsetTop; }
    return { x, y, w: e.offsetWidth, h: e.offsetHeight };
  };

  /* ---------- Le visiteur ---------- */
  const doigt = { x: -9999, y: -9999, vitesse: 0, dedans: false, bouge: 0 };
  const suivre = (e: PointerEvent) => {
    const b = ou.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    if (doigt.dedans) doigt.vitesse = Math.min(60, doigt.vitesse + Math.hypot(x - doigt.x, y - doigt.y));
    doigt.x = x; doigt.y = y; doigt.dedans = true; doigt.bouge = performance.now();
    demander();
  };
  addEventListener('pointermove', suivre, { passive: true });
  addEventListener('pointerdown', (e) => { suivre(e); doigt.vitesse = 60; }, { passive: true });
  for (const f of ['pointerup', 'pointercancel']) addEventListener(f, (e) => { if ((e as PointerEvent).pointerType !== 'mouse') doigt.dedans = false; }, { passive: true });
  document.addEventListener('pointerleave', () => (doigt.dedans = false));

  /* ---------- Une image ---------- */
  let aRefaire = false; // la page a changé de taille pendant l'entrée
  let demande = 0, avant = 0, sauter = false, fini = false, defile = scrollY, elan = 0, penche = 0;
  function demander() { if (!demande && !document.hidden && !fini) demande = requestAnimationFrame(image); }

  function image(maintenant: number) {
    demande = 0;
    // La préparation a trop duré : la page dessinée est déjà revenue, on n'y touche plus.
    if (!racine.classList.contains('t3d')) return arreter();
    const fixe = calme();
    const dt = Math.min(0.05, avant ? (maintenant - avant) / 1000 : 0.016);
    const haut = -ou.getBoundingClientRect().top, bas = haut + innerHeight;
    if (haut > hauteur + 60 || bas < -60) { avant = 0; return; } // hors de l'écran : repos
    // Rien ne se passe : une image sur deux suffit.
    const repos = maintenant - doigt.bouge > 1500 && Math.abs(elan) < 1 && maintenant - debut > 4000 && !jeu.occupe?.();
    if (repos && !fixe && (sauter = !sauter)) { demander(); return; }
    if (!fixe && avant && !repos) { surveiller(maintenant - avant); if (fini) return; }
    avant = maintenant;

    if (m.H < hauteur - 1 && (haut < m.haut + 30 || bas > m.haut + m.H - 30)) {
      moteur!.ancrer(Math.max(0, Math.min(Math.floor((hauteur - m.H) / moteur!.PAS), Math.round((haut - 220) / moteur!.PAS))) * moteur!.PAS);
      toile.style.transform = `translateY(${m.haut}px)`;
    }
    if (fixe) { m.t = 2.4; m.gonfle = 0; m.ampleur = 0.9; penche = 0; }
    else {
      m.t += dt;
      const vd = (scrollY - defile) / dt;
      elan += (Math.max(-1, Math.min(1, vd / 2600)) * 46 - m.gonfle) * 60 * dt; // le défilement gonfle l'étoffe comme une voile
      elan *= Math.exp(-5.5 * dt);
      m.gonfle += elan * dt;
      doigt.vitesse *= Math.exp(-3.2 * dt);
      moteur!.onduler(dt, doigt.dedans ? { x: doigt.x, y: doigt.y, force: (1900 + doigt.vitesse * 120) * (jeu.force ?? 1) } : null);
      penche += ((doigt.dedans && !tactile ? (doigt.x / m.W - 0.5) * -90 : 0) - penche) * Math.min(1, 3 * dt);
    }
    defile = scrollY;
    m.cx = m.W / 2 + penche;
    m.cy = jeu.oeilFixe ? hauteur / 2 : haut + innerHeight * 0.5;

    // Derrière le rideau de l'entrée, l'étoffe est prête mais ne se tisse pas encore.
    if (!rideauFerme()) lever ||= maintenant;
    const faite = jeu.dessiner({ maintenant, dt, age: lever && maintenant - lever, fixe, haut, bas, vu: (r, d = 90) => r.y < bas + d && r.y + r.h > haut - d });
    if (faite !== false && !racine.classList.contains('t3d-pret')) racine.classList.add('t3d-pret');
    // Une seule image derrière le rideau, puis plus rien jusqu'à ce qu'il se lève : l'entrée garde toute la puissance.
    if (rideauFerme()) { fini = true; void rideauLeve().then(() => { fini = false; avant = 0; debut = performance.now(); if (aRefaire) mesurer(); demander(); }); }
    else if (!fixe) demander();
  }

  /* ---------- Appareil lent : alléger, puis figer, puis revenir à la page dessinée. Jamais de saccades. ---------- */
  let releves: number[] = [], precedent = 0, surveille = true, tresLentes = 0;
  function surveiller(ms: number) {
    const depuis = performance.now() - debut;
    if (ms > 220 && depuis > 250 && ++tresLentes >= 2) return arreter();
    if (!surveille || depuis < 500) return;
    releves.push(ms);
    const total = releves.reduce((a, b) => a + b, 0);
    if (releves.length < 40 && (total < 900 || releves.length < 4)) return;
    const milieu = [...releves].sort((a, b) => a - b)[releves.length >> 1]!;
    releves = [];
    if (milieu > 90) return arreter();
    // Certains téléphones limitent les images pour économiser la batterie : alléger n'y change rien, on rend la finesse.
    if (precedent && milieu > precedent * 0.85) { surveille = false; if (milieu < 42) finesse = finesseVoulue; else figer(); return mesurer(); }
    if (milieu < 24) { precedent = 0; return; }
    if (finesse <= 0.8) { surveille = false; if (milieu > 42) figer(); return; }
    precedent = milieu;
    finesse = Math.max(0.75, finesse * 0.7);
    mesurer();
  }
  const figer = () => { racine.classList.add('calme'); dispatchEvent(new CustomEvent('calme')); };
  function arreter() {
    cancelAnimationFrame(demande);
    fini = true;
    jeu.ranger();
    abandonner();
  }

  function mesurer() {
    jeu.mesurer();
    cadrer();
  }
  function cadrer() {
    hauteur = ou.offsetHeight;
    const H = Math.min(Math.ceil(hauteur / moteur!.PAS), Math.ceil((innerHeight + 440) / moteur!.PAS)) * moteur!.PAS;
    moteur!.tailler(ou.offsetWidth, H, finesse);
    toile.style.width = `${ou.offsetWidth}px`;
    toile.style.height = `${H}px`;
  }

  cadrer();
  await souffler();
  const jeu = preparer({ ou, moteur, tactile, doigt, placer, demander, calme, vide: moteur.texture() });
  mesurer();
  await souffler();
  debut = performance.now();
  const refaire = () => { if (fini) { aRefaire = true; return; } mesurer(); demander(); };
  new ResizeObserver(refaire).observe(ou);
  addEventListener('calme', refaire);
  addEventListener('refaire-3d', refaire);
  addEventListener('scroll', demander, { passive: true });
  document.addEventListener('visibilitychange', () => { avant = 0; demander(); });
  addEventListener('pageshow', demander);
  for (const f of ['focusin', 'focusout', 'pointerover']) ou.addEventListener(f, demander, { passive: true });
  toile.addEventListener('webglcontextlost', (e) => { e.preventDefault(); arreter(); });
  demander();
}

/** Tend la scène si l'appareil le permet ; sinon la page reste telle qu'elle est. */
export function tendre(ou: HTMLElement | null, sources: Sources, preparer: (t: Theatre) => Jeu) {
  if (ou && racine.classList.contains('t3d')) ouvrir(ou, sources, preparer).catch((e) => { console.warn('3D :', e); abandonner(); });
  else abandonner();
}
