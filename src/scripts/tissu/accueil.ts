// L'accueil en 3D : mesure la page, tend les étoffes derrière les textes et les anime.
// La page reste du HTML ordinaire : sans carte graphique, elle s'affiche comme avant.
import { DIVERS, ETOFFE, FILS } from './dessins';
import type { Rect } from './moteur';
import { lecteurDeMotifs } from './motifs';
import { COTON, ENCRE, lineaire, PLAT, tendre, type Instant, type Jeu, type Theatre } from './theatre';

const racine = document.documentElement;
const ENCRE_TEXTE = '#1a1410';
const FILS_COTON = ['#e7dac3', '#dccdb2', '#c9b897', '#f1e7d5'].flatMap(lineaire);

interface Piece {
  genre: 'titre' | 'carreau' | 'attente' | 'une';
  hote: HTMLElement; // l'élément qui suit l'étoffe
  zone: HTMLElement;
  r: Rect; attache: number; souplesse: number;
  base: number[]; texte: number; motif: WebGLTexture | null; motifN: [number, number]; zoneMotif: number[]; maille: [number, number];
  img: HTMLImageElement | null; image: WebGLTexture | null; zoneImage: number[]; ratio: number; voir: number;
  avance: number; passes: number; duree: number; depart: number;
  leve: number; elan: number; plan: [number, number, number];
  teintes: number[];
}

function preparer({ ou, moteur, tactile, doigt, placer, demander, calme, vide }: Theatre): Jeu {
  const liste = ou.querySelector<HTMLInputElement>('#vue-liste');
  const premiere = 'tisser' in racine.dataset; // A1 : une fois par session

  /* ---------- Ce qui devient du fil ---------- */
  const lireMotif = lecteurDeMotifs(moteur);
  /** Le nom du média, tissé : chaque ligne du dessin est un passage de navette. */
  let titreTisse: { cle: string; t: WebGLTexture; n: [number, number]; maille: [number, number] } | null = null;
  const tisserTitre = (panneau: HTMLElement, r: Rect) => {
    const cle = `${r.w}x${r.h}`;
    if (titreTisse?.cle === cle) return titreTisse;
    if (titreTisse) moteur.gl.deleteTexture(titreTisse.t);
    const maille: [number, number] = r.w < 700 ? [2.2, 3.1] : [2.8, 4];
    const c = document.createElement('canvas'), n: [number, number] = [Math.round(r.w / maille[0]), Math.round(r.h / maille[1])];
    [c.width, c.height] = n;
    const x = c.getContext('2d')!;
    const raies: [number, number, string][] = [[2, 2, '#a4472a'], [5, 1, '#e3a72f'], [7, 3, '#23305c'], [11, 1, '#e3a72f']];
    for (const [y, h, teinte] of raies) { x.fillStyle = teinte; x.fillRect(0, y, n[0], h); x.fillRect(0, n[1] - y - h, n[0], h); }
    x.scale(n[0] / r.w, n[1] / r.h);
    x.fillStyle = ENCRE_TEXTE;
    x.textBaseline = 'alphabetic';
    for (const mot of panneau.querySelectorAll<HTMLElement>('.mot')) {
      const s = getComputedStyle(mot), b = placer(mot);
      x.font = `${s.fontWeight} ${s.fontSize} Ojuju`;
      const t = x.measureText(mot.textContent!), haut = t.fontBoundingBoxAscent, bas = t.fontBoundingBoxDescent;
      x.fillText(mot.textContent!, b.x - r.x, b.y - r.y + (b.h - haut - bas) / 2 + haut);
    }
    return (titreTisse = { cle, t: moteur.texture(c), n, maille: [r.w / n[0], r.h / n[1]] });
  };

  /* ---------- Mesurer la page ---------- */
  let une: { p: Piece; cadre: CanvasRenderingContext2D } | null = null;
  const BORD = 44; // place laissée autour du dernier épisode quand il se soulève
  let pieces: Piece[] = [], bandes: { r: Rect; teintes: number[] }[] = [], barres: Rect[] = [], points: Rect[] = [];
  const anciennes = new Map<HTMLElement, Piece>();

  function piece(hote: HTMLElement, zone: HTMLElement, r: Rect, plus: Partial<Piece>): Piece {
    const a = anciennes.get(zone);
    // A1 : autant de passages que nécessaire ; A2 : quatre au plus, en 400 ms.
    const titre = plus.genre === 'titre', passes = titre ? Math.max(4, Math.ceil(r.h / 52)) : Math.min(4, Math.ceil(r.h / 70));
    const p: Piece = {
      genre: 'carreau', hote, zone, r, attache: 0, souplesse: 1, base: ENCRE, texte: 9999, motif: null, motifN: [1, 1], zoneMotif: [0, 0, 0, 0], maille: [4, 5],
      img: null, image: null, zoneImage: [0, 0, 1, 1], ratio: 1, voir: 0, avance: 0, duree: 400, depart: 0, leve: 0, elan: 0, plan: [0, 0, 0], teintes: FILS_COTON, ...plus, passes,
    };
    if (a) { p.avance = a.avance; p.depart = a.depart; p.leve = a.leve; p.image = a.image; p.ratio = a.ratio; if (!p.motif) { p.motif = a.motif; p.motifN = a.motifN; } }
    if (calme() || (titre && !premiere)) p.avance = 1;
    anciennes.set(zone, p);
    return p;
  }
  function brancherImage(p: Piece, img: HTMLImageElement | null) {
    p.img = img;
    if (img && !img.complete) img.addEventListener('load', demander, { once: true });
  }
  /** Les images entrent dans la carte graphique à l'approche de l'écran, une par une, et en sortent quand on s'éloigne. */
  function gererImages(vu: (r: Rect, d?: number) => boolean) {
    let prise = false;
    for (const p of une ? [une.p, ...pieces] : pieces) {
      const pres = p.genre === 'une' || vu(p.r, 1200);
      if (p.image && !pres) { moteur.gl.deleteTexture(p.image); p.image = null; }
      if (p.image || !pres || prise || !p.img?.complete || !p.img.naturalWidth) continue;
      prise = true;
      try { p.image = moteur.texture(p.img, true); p.ratio = p.img.naturalWidth / p.img.naturalHeight; } catch { p.img = null; /* image refusée : le motif reste */ }
      if (calme()) demander();
    }
  }

  function mesurer() {
    pieces = []; bandes = []; barres = []; points = []; une = null;
    const enListe = !!liste?.checked;
    ou.classList.toggle('scene--liste', enListe);

    const pagne = ou.querySelector<HTMLElement>('.pagne')!, rt = placer(pagne), titre = tisserTitre(pagne, rt);
    barres.push({ x: rt.x - 14, y: rt.y - 13, w: rt.w + 28, h: 15 });
    pieces.push(piece(pagne, pagne, rt, { genre: 'titre', attache: rt.y, souplesse: 1.15, base: COTON, motif: titre.t, motifN: titre.n, zoneMotif: [0, 0, rt.w, rt.h], maille: titre.maille, duree: 1100 }));

    const carte = ou.querySelector<HTMLElement>('.dernier .etoffe');
    if (carte) {
      const place = placer(carte), v0 = placer(carte.querySelector<HTMLElement>('.visuel')!), s = getComputedStyle(carte);
      const r = { ...place, x: BORD, y: BORD }, v = { ...v0, x: v0.x - place.x + BORD, y: v0.y - place.y + BORD };
      const p = piece(carte, carte, r, { genre: 'une', attache: r.y - 90, souplesse: 0.55, base: lineaire(s.getPropertyValue('--bande').trim()), texte: v.w < r.w - 4 ? -99 : v.h, zoneImage: [v.x - r.x, v.y - r.y, v.w, v.h], voir: 1, teintes: s.getPropertyValue('--fils').trim().split(/\s+/).flatMap(lineaire) });
      brancherImage(p, carte.querySelector('.visuel img'));
      let c = carte.parentElement!.querySelector<HTMLCanvasElement>('.cadre-3d');
      if (!c) { c = document.createElement('canvas'); c.className = 'cadre-3d'; c.ariaHidden = 'true'; carte.parentElement!.prepend(c); }
      Object.assign(c.style, { left: `${-BORD}px`, top: `${-BORD}px`, width: `${r.w + 2 * BORD}px`, height: `${r.h + 2 * BORD}px` });
      une = { p, cadre: c.getContext('2d')! };
    }

    if (!enListe) for (const b of ou.querySelectorAll<HTMLElement>('.bande')) {
      const ol = b.querySelector<HTMLElement>('.carreaux')!, frange = b.querySelector<HTMLElement>('.frange')!, s = getComputedStyle(b);
      const haut = placer(ol).y, x = placer(b), attache = haut;
      const r: Rect = { x: x.x, y: haut, w: x.w, h: placer(frange).y + 62 - haut };
      bandes.push({ r, teintes: s.getPropertyValue('--fils').trim().split(/\s+/).flatMap(lineaire) });
      if (bandes.length > 1) { const g = bandes.at(-2)!.r; points.push({ x: g.x + g.w - 8, y: haut + 10, w: r.x - g.x - g.w + 16, h: r.h - 78 }); }
      for (const c of b.querySelectorAll<HTMLElement>('.carreau')) {
        const etoffe = c.querySelector<HTMLElement>('.etoffe')!, texte = c.querySelector<HTMLElement>('.texte')!;
        if (c.classList.contains('carreau--bientot')) {
          pieces.push(piece(texte, c, placer(texte), { genre: 'attente', attache, avance: 1 }));
          continue;
        }
        const rc = placer(etoffe), mo = c.querySelector<HTMLElement>('.motif')!, hm = mo.offsetHeight;
        const p = piece(etoffe, c, rc, { attache, base: lineaire(s.getPropertyValue('--bande').trim()), texte: hm, zoneMotif: [12, 12, rc.w - 24, hm - 14], zoneImage: [12, 12, rc.w - 24, hm - 14] });
        const adresses = [...mo.style.backgroundImage.matchAll(/url\(["']?([^"')]+)/g)].map((a) => a[1]!);
        void lireMotif(adresses).then(({ t, n }) => {
          for (const q of [p, anciennes.get(c)!]) { q.motif = t; q.motifN = n; const ch = q.zoneMotif[3]! / n[1]; q.maille = [ch * 0.8, ch]; }
          demander();
        }).catch(() => {});
        brancherImage(p, c.querySelector<HTMLImageElement>('.vue'));
        pieces.push(p);
      }
    }
    if (bandes.length) {
      const a = bandes[0]!.r, z = bandes.at(-1)!.r;
      barres.push({ x: a.x - 16, y: a.y - 13, w: z.x + z.w - a.x + 32, h: 15 });
    }
  }

  /* ---------- Une image ---------- */
  let tour = 0;
  function dessiner({ maintenant, dt, age, fixe, haut, bas, vu }: Instant) {
    gererImages(vu);
    const tension = fixe || !premiere ? 1 : Math.min(1, age / 380);
    const titre = pieces[0]!;

    /** Où en est cette pièce : tissage, puis carreau soulevé et incliné. */
    function avancer(p: Piece, visible: boolean, d: { x: number; y: number }) {
      if (p.avance < 1) {
        if (!p.depart && visible) p.depart = maintenant + (age < 900 && premiere && p.genre !== 'titre' ? 300 + 110 * Math.min(ordre++, 4) : 0);
        if (p.depart) p.avance = Math.max(0, Math.min(1, (maintenant - p.depart) / p.duree));
      }
      const actif = p.genre !== 'titre' && p.genre !== 'attente' && (p.zone.matches(':focus-within') || (tactile ? p.zone.matches('.au-centre') : p.zone.matches(':hover')) || !!p.zone.closest('.dernier:hover'));
      const cible = actif ? 1 : 0;
      if (fixe) p.leve = cible;
      else { const x = Math.min(dt, 0.02); p.elan += ((cible - p.leve) * 560 - p.elan * 41) * x; p.leve += p.elan * x; } // A3 : 200 ms
      const base = p.genre === 'attente' ? 5 : p.genre === 'titre' ? 0 : 6;
      let tx = 0, ty = 0;
      if (actif && doigt.dedans && !tactile && !fixe) {
        const cote = (v: number) => Math.max(-0.5, Math.min(0.5, v - 0.5)); // au clavier, la souris peut être loin
        tx = cote((d.x - p.r.x) / p.r.w) * 0.2; ty = cote((d.y - p.r.y) / p.r.h) * 0.17;
      }
      const a = fixe ? 1 : Math.min(1, 10 * dt);
      p.plan = [base + 38 * p.leve, p.plan[1] + (tx - p.plan[1]) * a, p.plan[2] + (ty - p.plan[2]) * a];
      if (p.genre === 'carreau') p.voir += (cible - p.voir) * (fixe ? 1 : Math.min(1, 15 * dt));
    }
    function etoffe(p: Piece) {
      const z = p.plan[0], e = 7 + z * 0.95;
      if (p.genre !== 'titre' && p.genre !== 'une' && p.avance > 0.6) moteur.dessiner('divers', { x: p.r.x - e + z * 0.6, y: p.r.y - e + z * 0.8, w: p.r.w + 2 * e, h: p.r.h + 2 * e }, p.attache, p.souplesse, PLAT, { uMode: 0, uOmbre: [e, 0.62, 0, 0] });
      // Pendant le tissage, un voile sombre garde le texte lisible sur les fils.
      if (p.avance < 1 && (p.genre === 'carreau' || p.genre === 'une')) moteur.dessiner('divers', p.r, p.attache, p.souplesse, PLAT, { uMode: 0, uOmbre: [5, 0.8 * Math.min(1, tension * 2), 0, 0] });
      const n = p.motif ? 1 : 0;
      if (p.avance > 0) moteur.dessiner('etoffe', p.r, p.attache, p.souplesse, p.plan, {
        uBase: p.base, uZone: n ? p.zoneMotif : [0, 0, 0, 0], uZoneImage: p.zoneImage, uMaille: p.maille, uMotifN: p.motifN, uFront: p.avance >= 1 ? 999 : p.avance * p.passes, uPasses: p.passes,
        uTexte: p.texte, uOurlet: p.genre === 'titre' ? 0 : 1, uPoint: p.r.w < 260 ? 6.5 : 9, uImageMix: p.image ? p.voir : 0, uImageRatio: p.ratio, uOmbreHaut: p.genre === 'titre' ? 1 : 0,
        uMotif: p.motif ?? vide, uImage: p.image ?? vide,
      });
      if (p.genre !== 'titre') p.hote.style.transform = moteur.poser(p.r, p.attache, p.souplesse, p.plan);
    }

    // Les fils tendus, puis les coutures entre les bandes.
    const fils = (r: Rect, teintes: number[], attache: number, s: number, frange: number, ombre: number) => moteur.dessiner('fils', r, attache, s, PLAT, { uTeintes: teintes, uFrange: frange, uLisiere: ombre && s === 1 ? 1 : 0, uTension: tension >= 1 ? 1 : tension * tension * (3 - 2 * tension), uOmbreHaut: ombre });
    let ordre = 0;
    if (une) {
      const { p, cadre } = une, b = p.hote.parentElement!.getBoundingClientRect(), W = p.r.w + 2 * BORD, H = p.r.h + 2 * BORD;
      // Au repos, il se redessine une image sur deux.
      const calmeLa = p.avance >= 1 && p.leve < 0.01 && !p.zone.closest(':hover, :focus-within') && (tour++ & 1);
      if (!calmeLa && b.bottom > -60 && b.top < innerHeight + 60) moteur.aPart(cadre, W, H, () => {
        avancer(p, b.top < innerHeight - 60, { x: doigt.x - (b.left - ou.getBoundingClientRect().left) + BORD, y: doigt.y - haut - b.top + BORD });
        if (p.avance < 1) fils({ x: p.r.x + 3, y: p.r.y, w: p.r.w - 6, h: p.r.h }, p.teintes, p.attache, p.souplesse, 0, 0); // ses fils, le temps du tissage
        etoffe(p);
      });
    }
    moteur.commencer(haut - 10, bas + 10);
    if (vu(titre.r)) {
      if (titre.avance < 1) fils(titre.r, FILS_COTON, titre.attache, titre.souplesse, 0, 1);
      if (tension >= 1) fils({ x: titre.r.x + 2, y: titre.r.y + titre.r.h - 14, w: titre.r.w - 4, h: 66 }, FILS_COTON, titre.attache, titre.souplesse, 50, 0);
    }
    for (const b of bandes) if (vu(b.r)) fils(b.r, b.teintes, b.r.y, 1, 62, 1);
    if (tension >= 1) for (const r of points) if (vu(r)) moteur.dessiner('divers', r, bandes[0]!.r.y, 1, PLAT, { uMode: 2 });

    for (const p of pieces) if (vu(p.r)) avancer(p, p.r.y < bas - Math.min(120, p.r.h * 0.2), doigt);
    for (const p of [...pieces].sort((a, b) => a.leve - b.leve)) if (vu(p.r)) etoffe(p);
    for (const r of barres) if (vu(r)) moteur.dessiner('divers', r, 1e6, 0, PLAT, { uMode: 1 });
  }

  const ranger = () => { for (const p of anciennes.values()) p.hote.style.transform = ''; };
  liste?.addEventListener('change', () => { ranger(); dispatchEvent(new CustomEvent('refaire-3d')); });
  // A4 : au départ vers l'épisode, le carreau reprend son étoffe dessinée pour se changer en en-tête.
  addEventListener('pageswap', () => { for (const p of anciennes.values()) if (p.zone.matches(':focus-within, :hover, .au-centre')) p.zone.classList.add('part'); });
  addEventListener('pageshow', () => { for (const p of anciennes.values()) p.zone.classList.remove('part'); });
  return { mesurer, dessiner, ranger };
}

tendre(document.querySelector<HTMLElement>('.scene'), { etoffe: { couleurs: ETOFFE }, fils: { couleurs: FILS }, divers: { couleurs: DIVERS } }, preparer);
