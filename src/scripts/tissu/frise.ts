// La frise en 3D : une corde d'or se tire avec le défilement (A5). Quand elle atteint un épisode, un nœud se fait
// et la pièce de tissu, restée en arrière, vient à sa place. Le texte est lisible à tout moment.
import { DIVERS, ETOFFE } from './dessins';
import { CORDE } from './dessins-frise';
import type { Rect } from './moteur';
import { lecteurDeMotifs } from './motifs';
import { ENCRE, lineaire, OR, PLAT, tendre, type Instant, type Jeu, type Theatre } from './theatre';

interface Piece {
  e: HTMLElement; r: Rect; tisse: boolean; base: number[]; bande: number;
  motif: WebGLTexture | null; motifN: [number, number]; maille: [number, number];
  noue: number; approche: number; elan: number; leve: number; biais: [number, number]; plan: [number, number, number];
}
const BRUN = lineaire('#4a3a2e');
const FIXE = 1e6; // une pièce sans vent : attachée très loin en dessous

function preparer({ ou, moteur, tactile, doigt, placer, demander, vide }: Theatre): Jeu {
  const lireMotif = lecteurDeMotifs(moteur);
  const frise = ou.querySelector<HTMLElement>('.frise')!;
  const pieces: Piece[] = [...frise.querySelectorAll<HTMLElement>('.point')].map((e, i) => ({
    e, r: { x: 0, y: 0, w: 1, h: 1 }, tisse: !e.classList.contains('point--bientot'), base: ENCRE, bande: 0,
    motif: null, motifN: [1, 1], maille: innerWidth < 1024 ? [2.2, 2.75] : [2.9, 3.6], noue: 0, approche: 0, elan: 0, leve: 0,
    biais: [((i * 37) % 11 - 5) * 0.004, ((i * 53) % 9 - 4) * 0.004], plan: [0, 0, 0], // aucune pièce n'est posée tout à fait droit
  }));
  let axe = 0, haut0 = 0, total = 1, coutures: Rect[] = [], bout = -1;

  function mesurer() {
    const f = placer(frise), a = placer(frise.querySelector<HTMLElement>('.axe')!);
    axe = a.x + 3; haut0 = f.y; total = f.y + f.h;
    coutures = [...frise.querySelectorAll<HTMLElement>('.periode')].map((e) => { const r = placer(e), d = r.x > axe - 10 || innerWidth >= 1024 ? 0 : 48; return { x: r.x + d, y: r.y - 6, w: r.w - d, h: 14 }; });
    for (const p of pieces) {
      p.r = placer(p.e);
      if (!p.tisse) continue;
      const s = getComputedStyle(p.e);
      p.base = lineaire(s.getPropertyValue('--bande').trim());
      p.bande = parseFloat(s.getPropertyValue('--bandeau')) * parseFloat(getComputedStyle(document.documentElement).fontSize) || 0;
      if (p.motif || !p.e.dataset.motif) continue;
      void lireMotif([p.e.dataset.motif]).then(({ t, n }) => { p.motif = t; p.motifN = n; demander(); }).catch(() => {});
    }
  }

  function dessiner({ dt, fixe, haut, bas, vu }: Instant) {
    // Le bout de la corde suit la lecture, aux deux tiers de l'écran.
    const fin = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    const but = fixe || fin ? total : Math.min(total, Math.max(haut0, haut + innerHeight * 0.66));
    bout = fixe || bout < 0 ? but : bout + (but - bout) * Math.min(1, 11 * dt);
    const t = moteur.m.t, onde = (y: number) => 2.2 * Math.sin(y * 0.0125 + t * 0.55) + 1.1 * Math.sin(y * 0.031 - t * 0.8);

    moteur.commencer(haut - 10, bas + 10);
    for (const c of coutures) if (vu(c)) moteur.dessiner('corde', c, FIXE, 0, PLAT, { uMode: 3 });
    const corde = (mode: number, de: number, a: number, z: number) => {
      const y = Math.max(de, haut - 60), h = Math.min(a, bas + 60) - y;
      if (h > 0) moteur.dessiner('corde', { x: axe - 16, y, w: 32, h }, FIXE, 0, [z, 0, 0], { uMode: mode, uNoeud: [y, 6.5, 1, 0] });
    };
    corde(5, bout, total, 0);
    corde(0, haut0, bout, 8);

    const pas = Math.min(dt, 0.02);
    const visibles = pieces.filter((p) => vu(p.r, 160));
    for (const p of visibles) {
      const y = p.r.y + 28;
      if (y <= bout + 2) p.noue = fixe ? 1 : Math.min(1, p.noue + dt / 0.22); // un nœud fait reste noué
      // La pièce s'approche quand la corde arrive, puis reste en place.
      const cible = fixe || p.noue > 0 ? 1 : Math.max(0, Math.min(1, 1 - (y - bout) / 340)) * 0.8;
      if (fixe) p.approche = 1;
      else { p.elan += ((cible - p.approche) * 210 - p.elan * 24) * pas; p.approche += p.elan * pas; }
      const actif = p.tisse && (p.e.matches(':focus-within') || (!tactile && p.e.matches(':hover')));
      p.leve += ((actif ? 1 : 0) - p.leve) * (fixe ? 1 : Math.min(1, 14 * dt));
      const l = 1 - p.approche;
      let tx = p.biais[0], ty = p.biais[1] + 0.42 * l;
      if (actif && doigt.dedans && !tactile && !fixe) { const c = (v: number) => Math.max(-0.5, Math.min(0.5, v - 0.5)); tx += c((doigt.x - p.r.x) / p.r.w) * 0.12; ty += c((doigt.y - p.r.y) / p.r.h) * 0.16; }
      const a = fixe ? 1 : Math.min(1, 12 * dt);
      p.plan = [6 - 110 * l + 26 * p.leve, p.plan[1] + (tx - p.plan[1]) * a, p.plan[2] + (ty - p.plan[2]) * a];
    }
    // Du plus loin au plus près.
    for (const p of visibles.sort((a, b) => a.plan[0] - b.plan[0])) {
      const y = p.r.y + 28, n = p.noue * (2 - p.noue), souple = p.tisse ? 0.5 : 0.35;
      // Le haut de la pièce ne quitte jamais sa place : en reculant, elle ne couvre pas le texte du dessus.
      const recul = Math.min(0, p.plan[0] - 6 - (p.plan[2] * p.r.h) / 2), dy = (p.r.y - moteur.m.cy) * (-recul / 1100), r = { ...p.r, y: p.r.y + dy }, attache = r.y - 50;
      // Le brin qui tient la pièce à la corde.
      if (n > 0) moteur.dessiner('corde', { x: axe, y: y - 14, w: (p.r.x + 14 - axe) * n, h: 28 }, FIXE, 0, [6, 0, 0], { uMode: 4, uNoeud: [6, 0, 1, 0] });
      const jour = 0.45 + 0.55 * p.approche, base = p.base.map((c) => c * jour);
      moteur.dessiner('etoffe', r, attache, souple, p.plan, {
        uBase: base, uZone: p.motif ? [10, 10, p.r.w - 20, p.bande] : [0, 0, 0, 0], uZoneImage: [0, 0, 1, 1], uMaille: p.maille, uMotifN: p.motifN, uFront: 999, uPasses: 1, uDeroule: 9999,
        uTexte: p.motif ? p.bande + 12 : -99, uOurlet: 1, uPoint: p.r.w < 330 ? 6.5 : 9, uImageMix: 0, uImageRatio: 1, uOmbreHaut: 0, uMotif: p.motif ?? vide, uImage: vide,
      });
      p.e.style.transform = `translateY(${dy.toFixed(3)}px) ${moteur.poser(r, attache, souple, p.plan)}`;
      if (n > 0) moteur.dessiner('corde', { x: axe + onde(y) - 26, y: y - 26, w: 52, h: 52 }, FIXE, 0, [18, 0, 0], { uMode: 1, uBase: p.tisse ? p.base : BRUN, uBille: OR, uNoeud: [0, 22 * n, 1, 0] });
    }
    if (bout < total - 2) moteur.dessiner('corde', { x: axe + onde(bout) - 11, y: bout - 30, w: 22, h: 60 }, FIXE, 0, [16, 0, 0], { uMode: 2 });
  }

  const ranger = () => { for (const p of pieces) p.e.style.transform = ''; };
  return { mesurer, dessiner, ranger, force: 0.7 };
}

tendre(document.querySelector<HTMLElement>('.frise-scene'), { etoffe: { couleurs: ETOFFE }, corde: { couleurs: CORDE }, divers: { couleurs: DIVERS } }, preparer);
