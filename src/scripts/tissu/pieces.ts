// Les pages épisode, séries et quiz en 3D. La page dit ce que chaque élément devient, avec data-tissu :
// « banniere », « panneau », « question » : une étoffe suspendue qui se déroule ; « score » : des mots tissés par la navette ;
// « tampon » : une étiquette qui s'abat ; « bouton » : une pièce cousue ; « fil » : la corde du score.
// Les carreaux d'une grille (data-grille) sont cousus comme sur l'accueil.
import { archives } from './archive';
import { DIVERS, ETOFFE, FILS } from './dessins';
import { ARCHIVE } from './dessins-archive';
import { CORDE } from './dessins-frise';
import type { Rect } from './moteur';
import { lecteurDeMotifs, metierDeMots } from './motifs';
import { COTON, ENCRE, FILS_COTON, lineaire, OR, PLAT, tendre, type Instant, type Jeu, type Theatre } from './theatre';

type Genre = 'banniere' | 'panneau' | 'question' | 'score' | 'carreau' | 'attente' | 'tampon' | 'bouton';
interface Piece {
  genre: Genre; e: HTMLElement; hote: HTMLElement | null; r: Rect; rh: Rect; attache: number; souple: number;
  base: number[]; teintes: number[]; texte: number; motif: WebGLTexture | null; motifN: [number, number]; maille: [number, number]; zone: number[];
  img: HTMLImageElement | null; image: WebGLTexture | null; ratio: number; voir: number;
  debut: number; arrive: number; leve: number; elan: number; actif: boolean; plan: [number, number, number];
}
const racine = document.documentElement;
const FIXE = 1e6;
const SUSPENDUES: Partial<Record<Genre, { souple: number; frange: number; duree: number }>> = {
  banniere: { souple: 1.35, frange: 56, duree: 620 }, panneau: { souple: 1.15, frange: 42, duree: 620 },
  question: { souple: 1.3, frange: 44, duree: 460 }, score: { souple: 1.3, frange: 52, duree: 950 },
};
const DUREES: Partial<Record<Genre, number>> = { carreau: 400, tampon: 300 };
const sortie = (t: number) => 1 - (1 - t) ** 2.6;

function preparer(theatre: Theatre): Jeu {
  const { ou, moteur, tactile, doigt, placer, demander, vide } = theatre, recit = archives(theatre);
  const lireMotif = lecteurDeMotifs(moteur), tisserMots = metierDeMots(moteur, placer);
  const connues = new Map<HTMLElement, Piece>();
  let pieces: Piece[] = [], cordes: { r: Rect; perles: { x: number; e: HTMLElement; gros: number }[] }[] = [];
  const grosseurs = new WeakMap<HTMLElement, number>();

  const fonds = (e: HTMLElement) => [...e.style.backgroundImage.matchAll(/url\(["']?([^"')]+)/g)].map((a) => a[1]!);
  const couleur = (s: CSSStyleDeclaration, v: string) => s.getPropertyValue(v).trim();

  function piece(e: HTMLElement, genre: Genre, hote: HTMLElement | null, r: Rect, plus: Partial<Piece>): Piece {
    const a = connues.get(e), s = getComputedStyle(e), bande = couleur(s, '--bande'), fils = couleur(s, '--fils');
    const p: Piece = {
      genre, e, hote, r, rh: hote ? placer(hote) : r, attache: r.y, souple: (SUSPENDUES[genre]?.souple ?? 0.5) * (genre === 'panneau' ? Math.min(1, 300 / r.h) : 1), // un grand pagne est plus lourd : il ondule moins, le texte reste loin de la couture
      base: bande ? lineaire(bande) : ENCRE, teintes: fils ? fils.split(/\s+/).flatMap(lineaire) : FILS_COTON, texte: -99,
      motif: null, motifN: [1, 1], maille: [4, 5], zone: [0, 0, 0, 0], img: null, image: null, ratio: 1, voir: 0,
      debut: 0, arrive: 0, leve: 0, elan: 0, actif: false, plan: [0, 0, 0], ...plus,
    };
    if (a && a.genre === genre) Object.assign(p, { debut: a.debut, arrive: a.arrive, leve: a.leve, image: a.image, ratio: a.ratio, plan: a.plan }, p.motif ? {} : { motif: a.motif, motifN: a.motifN, maille: a.maille });
    // Venu d'un carreau de la Toile : l'en-tête est déjà déplié (A4), on ne le rejoue pas.
    else if (e.classList.contains('entete-episode') && 'arrivee' in racine.dataset) p.arrive = 1;
    connues.set(e, p);
    return p;
  }
  function broder(p: Piece, adresses: string[]) {
    if (!adresses.length) return;
    void lireMotif(adresses).then(({ t, n }) => {
      const q = connues.get(p.e) ?? p, rangs = p.zone[3]! / n[1], h = Math.max(rangs, 3); // des fils jamais trop fins : au besoin, une partie du motif
      for (const x of [p, q]) { x.motif = t; x.motifN = n; x.maille = [h * 0.8, h]; }
      demander();
    }).catch(() => {});
  }

  function mesurer() {
    pieces = []; cordes = [];
    recit.mesurer();
    const vues = new Set<HTMLElement>();
    for (const e of ou.querySelectorAll<HTMLElement>('[data-tissu]')) {
      if (!e.offsetWidth || !e.checkVisibility()) continue; // un volet fermé garde une largeur : sa réponse ne doit pas se voir
      vues.add(e);
      const r = placer(e), genre = e.dataset.tissu!;
      if (genre === 'fil') {
        cordes.push({ r, perles: [...e.children].map((x) => { const i = x as HTMLElement; return { x: placer(i).x + i.offsetWidth / 2, e: i, gros: grosseurs.get(i) ?? 0 }; }) });
        continue;
      }
      if (genre === 'score') {
        const m = tisserMots(e, r);
        pieces.push(piece(e, 'score', null, r, { base: COTON, motif: m.t, motifN: m.n, maille: m.maille, zone: [0, 0, r.w, r.h], texte: 9999 }));
      } else if (genre === 'tampon' || genre === 'bouton') {
        pieces.push(piece(e, genre, e, r, { attache: r.y - 40, souple: 0.25, ...(e.dataset.teinte === 'coton' ? { base: COTON } : {}) }));
      } else {
        const m = e.querySelector<HTMLElement>('[data-zone="motif"]'), t = e.querySelector<HTMLElement>('[data-zone="texte"]');
        const z = m && placer(m), cote = !!z && z.w < r.w - 60; // motif au-dessus du texte, ou à côté
        const p = piece(e, genre as Genre, genre === 'banniere' ? t : e, r, z ? { zone: [Math.max(12, z.x - r.x), 13, Math.min(z.w, r.w - 24), z.h - (cote ? 26 : 13)], texte: cote ? -99 : z.h } : {});
        if (m) broder(p, fonds(m));
        pieces.push(p);
      }
    }
    for (const c of ou.querySelectorAll<HTMLElement>('[data-grille] .carreau')) {
      vues.add(c);
      const etoffe = c.querySelector<HTMLElement>('.etoffe')!, texte = c.querySelector<HTMLElement>('.texte')!;
      if (c.classList.contains('carreau--bientot')) { pieces.push(piece(c, 'attente', texte, placer(c), {})); continue; }
      const r = placer(etoffe), m = c.querySelector<HTMLElement>('.motif')!, h = m.offsetHeight;
      const p = piece(c, 'carreau', etoffe, r, { attache: r.y - 60, souple: 0.6, zone: [12, 12, r.w - 24, h - 14], texte: h, img: c.querySelector<HTMLImageElement>('.vue') });
      broder(p, fonds(m).slice(0, 1));
      pieces.push(p);
    }
    // Une question qui disparaît se déroulera de nouveau à son retour.
    for (const [e, p] of connues) if (!vues.has(e)) { if (p.image) moteur.gl.deleteTexture(p.image); if (p.hote) p.hote.style.transform = ''; connues.delete(e); }
    // Le tampon du quiz se pose au bas de l'étoffe.
    for (const p of pieces) if (p.genre === 'question') p.e.parentElement!.style.setProperty('--bas-etoffe', `${p.e.offsetTop + p.r.h}px`);
  }

  /* Le quiz répond : une bonne réponse fait courir une vague, une mauvaise donne un coup sourd. */
  let coups: { quand: number; x: number; y: number; force: number }[] = [];
  addEventListener('quiz-reponse', (ev) => {
    const q = pieces.find((p) => p.genre === 'question'), t = performance.now();
    if (!q) return;
    const { x, y, w, h } = q.r;
    coups = (ev as CustomEvent<boolean>).detail
      ? [0.12, 0.31, 0.5, 0.69, 0.88].map((k, i) => ({ quand: t + i * 75, x: x + w * k, y: y + h * 0.6, force: 950 }))
      : [{ quand: t, x: x + w / 2, y: y + h * 0.55, force: -1700 }];
    demander();
  });

  function dessiner(instant: Instant) {
    const { maintenant, dt, fixe, haut, bas, vu } = instant;
    for (const c of coups) if (c.quand <= maintenant && !fixe) { moteur.choc(c.x, c.y, c.force, 3.2); c.quand = Infinity; }
    const pas = Math.min(dt, 0.02), vite = (k: number) => (fixe ? 1 : Math.min(1, k * dt));

    const vues = pieces.filter((p) => vu(p.r, 120));
    for (const p of vues) {
      const s = SUSPENDUES[p.genre], duree = s?.duree ?? DUREES[p.genre] ?? 0;
      if (p.arrive < 1) {
        if (!p.debut && p.r.y < bas - Math.min(90, p.r.h * 0.25)) p.debut = maintenant;
        const avant = p.arrive;
        p.arrive = fixe || !duree ? 1 : p.debut ? Math.min(1, (maintenant - p.debut) / duree) : 0;
        if (avant < 1 && p.arrive === 1 && !fixe) {
          if (s && p.genre !== 'score') moteur.choc(p.r.x + p.r.w / 2, p.r.y + p.r.h - 30, 520, 6); // le bas de l'étoffe claque
          if (p.genre === 'tampon') moteur.choc(p.r.x + p.r.w / 2, p.r.y, -1500, 3.4); // le tampon frappe
        }
      }
      const cible = p.genre === 'bouton' ? !p.e.hasAttribute('aria-disabled') : p.genre === 'carreau' || (p.genre === 'panneau' && !!p.e.querySelector('a'));
      const actif = cible && (p.e.matches(':focus-within') || (!tactile && p.e.matches(':hover')) || (p.genre === 'bouton' && p.e.matches(':active')));
      if (actif && !p.actif && p.genre === 'panneau' && doigt.dedans && !fixe) moteur.choc(doigt.x, doigt.y, 700, 4);
      p.actif = actif;
      if (fixe) p.leve = actif ? 1 : 0;
      else { p.elan += (((actif ? 1 : 0) - p.leve) * 560 - p.elan * 41) * pas; p.leve += p.elan * pas; }
      let tx = 0, ty = 0;
      if (actif && doigt.dedans && !tactile && !fixe) { const c = (v: number) => Math.max(-0.5, Math.min(0.5, v - 0.5)), k = p.r.w > 700 ? 0.05 : 0.17; tx = c((doigt.x - p.r.x) / p.r.w) * k; ty = c((doigt.y - p.r.y) / p.r.h) * k; }
      const base = p.genre === 'carreau' ? 6 : p.genre === 'attente' ? 5 : p.genre === 'bouton' ? 7 : p.genre === 'tampon' ? 12 : 0, saut = p.genre === 'carreau' ? 38 : p.genre === 'bouton' ? 26 : 22;
      p.plan[1] += (tx - p.plan[1]) * vite(10); p.plan[2] += (ty - p.plan[2]) * vite(10);
      p.plan[0] = base + saut * p.leve;
      if (p.genre === 'carreau') p.voir += ((actif ? 1 : 0) - p.voir) * vite(15);
      if (p.img?.complete && p.img.naturalWidth && !p.image) { try { p.image = moteur.texture(p.img, true); p.ratio = p.img.naturalWidth / p.img.naturalHeight; } catch { p.img = null; } }
    }

    recit.dessiner(instant);
    moteur.commencer(haut - 10, bas + 10);
    const fils = (r: Rect, p: Piece, frange: number, tension: number, ombre: number) => moteur.dessiner('fils', r, p.attache, p.souple, PLAT, { uTeintes: p.genre === 'score' ? FILS_COTON : p.teintes, uFrange: frange, uLisiere: ombre, uTension: tension, uOmbreHaut: ombre });
    const ombre = (r: Rect, p: Piece, z: number, force: number) => { const e = 7 + z * 0.95; moteur.dessiner('divers', { x: r.x - e + z * 0.6, y: r.y - e + z * 0.8, w: r.w + 2 * e, h: r.h + 2 * e }, p.attache, p.souple, PLAT, { uMode: 0, uOmbre: [e, force, 0, 0] }); };
    const etoffe = (p: Piece, r: Rect, plan: readonly number[], plus: Record<string, number | readonly number[]> = {}) => moteur.dessiner('etoffe', r, p.attache, p.souple, plan, {
      uBase: p.base, uZone: p.motif ? p.zone : [0, 0, 0, 0], uZoneImage: p.zone, uMaille: p.maille, uMotifN: p.motifN, uFront: 999, uPasses: 1, uDeroule: 9999,
      uTexte: p.texte, uOurlet: 1, uPoint: r.w < 260 ? 6.5 : 9, uImageMix: p.image ? p.voir : 0, uImageRatio: p.ratio, uOmbreHaut: 0, uMotif: p.motif ?? vide, uImage: p.image ?? vide, ...plus,
    });
    /** Le texte suit l'étoffe à l'endroit où il est cousu. */
    const poser = (p: Piece, plan: readonly number[]) => {
      if (!p.hote) return;
      const dx = p.rh.x + p.rh.w / 2 - p.r.x - p.r.w / 2, dy = p.rh.y + p.rh.h / 2 - p.r.y - p.r.h / 2;
      p.hote.style.transform = moteur.poser(p.rh, p.attache, p.souple, [plan[0]! + plan[1]! * dx + plan[2]! * dy, plan[1]!, plan[2]!]);
    };

    const rang = (p: Piece) => (SUSPENDUES[p.genre] ? 0 : p.genre === 'tampon' ? 300 : 10) + p.leve;
    for (const p of vues.sort((a, b) => rang(a) - rang(b))) {
      const s = SUSPENDUES[p.genre];
      if (s) {
        const fini = p.arrive >= 1, tisse = p.genre === 'score', dessous = { x: p.r.x + 3, y: p.r.y + p.r.h - 12, w: p.r.w - 6, h: s.frange + 14 };
        if (fini) { ombre({ x: p.r.x + 10, y: p.r.y + 40, w: p.r.w - 20, h: p.r.h - 34 }, p, 16, 0.5); fils(dessous, p, s.frange, 1, 0); }
        else if (tisse) fils(p.r, p, 0, Math.min(1, p.arrive * 3), 1);
        const deroule = fini || tisse ? 9999 : sortie(p.arrive) * (p.r.h + 20), passes = Math.max(3, Math.ceil(p.r.h / 56));
        if (p.arrive > 0) etoffe(p, p.r, p.plan, { uDeroule: deroule, uOmbreHaut: 1, uOurlet: tisse ? 0 : 1, uFront: tisse && !fini ? p.arrive * passes : 999, uPasses: passes });
        moteur.dessiner('divers', { x: p.r.x - 14, y: p.r.y - 13, w: p.r.w + 28, h: 15 }, FIXE, 0, PLAT, { uMode: 1 });
        poser(p, p.plan);
        continue;
      }
      if (p.genre === 'attente') {
        fils(p.r, p, 0, 1, 1);
        ombre(p.rh, p, 5, 0.6);
        etoffe({ ...p, base: ENCRE, motif: null }, p.rh, p.plan, { uOurlet: 0 });
        p.hote!.style.transform = moteur.poser(p.rh, p.attache, p.souple, p.plan);
        continue;
      }
      if (p.genre === 'tampon') {
        if (!p.arrive) continue;
        // Il tombe de haut, en tournant un peu, et s'écrase à sa place.
        const c = 1 - p.arrive * p.arrive, plan = [p.plan[0] + 330 * c, 0.02 + 0.5 * c, -0.03 - 0.35 * c];
        ombre(p.r, p, 10 + 60 * c, 0.55 * (1 - c * 0.7));
        etoffe(p, p.r, plan);
        poser(p, plan);
        continue;
      }
      if (p.genre === 'bouton') {
        const cl = p.e.classList, base = cl.contains('bonne') ? OR.map((x) => x * 0.92) : cl.contains('choisie') ? lineaire('#a4482b') : p.e.hasAttribute('aria-disabled') ? ENCRE : lineaire('#33271e');
        ombre(p.r, p, p.plan[0], 0.6);
        etoffe({ ...p, base }, p.r, p.plan);
        poser(p, p.plan);
        continue;
      }
      // Un carreau : ses fils d'abord, puis il se tisse (A2, 400 ms).
      if (p.arrive < 1) { fils(p.r, p, 0, 1, 0); ombre(p.r, p, 0, 0.8); } else ombre(p.r, p, p.plan[0], 0.62);
      if (p.arrive > 0) etoffe(p, p.r, p.plan, { uFront: p.arrive >= 1 ? 999 : p.arrive * 4, uPasses: 4 });
      poser(p, p.plan);
    }

    for (const { r, perles } of cordes) {
      if (!vu(r)) continue;
      const cy = r.y + r.h / 2;
      moteur.dessiner('corde', { x: r.x - 8, y: cy - 14, w: r.w + 16, h: 28 }, FIXE, 0, PLAT, { uMode: 6, uNoeud: [0, 5.6, 1, 0] });
      for (const p of perles) {
        const cl = p.e.classList, ici = cl.contains('ici'), juste = cl.contains('juste'), faux = cl.contains('faux');
        const but = juste || faux ? 17 : ici ? 15 + (fixe ? 0 : 1.2 * Math.sin(moteur.m.t * 4.5)) : 10;
        p.gros += (but - p.gros) * vite(13);
        grosseurs.set(p.e, p.gros);
        moteur.dessiner('corde', { x: p.x - 24, y: cy - 24, w: 48, h: 48 }, FIXE, 0, [12, 0, 0], {
          uMode: 1, uNoeud: [0, p.gros, 1, 0], uBille: juste ? OR : faux ? lineaire('#a4482b') : ici ? COTON : lineaire('#8a6d56'), uBase: juste ? lineaire('#32466b') : lineaire('#3a2d23'),
        });
      }
    }
  }

  const ranger = () => { recit.ranger(); for (const p of connues.values()) if (p.hote) p.hote.style.transform = ''; };
  // A4 : au départ vers un épisode, le carreau reprend son étoffe dessinée pour se changer en en-tête.
  addEventListener('pageswap', () => { for (const p of pieces) if (p.genre === 'carreau' && p.actif) p.e.classList.add('part'); });
  addEventListener('pageshow', () => { for (const p of pieces) p.e.classList.remove('part'); });
  return { mesurer, dessiner, ranger, occupe: () => pieces.some((p) => p.debut > 0 && p.arrive < 1) || coups.some((c) => c.quand < Infinity) || recit.occupe() };
}

tendre(document.querySelector<HTMLElement>('#contenu > .etoffe-3d')?.parentElement ?? null, { etoffe: { couleurs: ETOFFE }, fils: { couleurs: FILS }, divers: { couleurs: DIVERS }, corde: { couleurs: CORDE }, ...(document.querySelector('[data-archive]') ? { archive: { couleurs: ARCHIVE } } : {}) }, preparer);
