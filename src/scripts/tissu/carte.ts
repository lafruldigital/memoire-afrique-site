// La carte en 3D : une tapisserie. L'Afrique est brodée en épaisseur, les cordons des épisodes passent au-dessus.
// Au repos, la carte est vue bien en face : l'œil ne fausse pas les surfaces.
import { vueDe } from '../../donnees/projection';
import { DIVERS } from './dessins';
import { CORDON, SOMMETS_CORDON, TERRES } from './dessins-carte';
import type { Rect } from './moteur';
import { ENCRE, lineaire, PLAT, souffler, tendre, type Instant, type Jeu, type Theatre } from './theatre';

const REGION = { x: 0, y: 230, cote: 1500 }; // la part du fond de carte gardée dans le patron (outils/carte.mjs)
const PAS = 28; // points par courbe

interface Cadre { k: number; x: number; y: number }

function preparer({ ou, moteur, tactile, doigt, demander, vide }: Theatre): Jeu {
  const { gl, m } = moteur;
  const atlas = ou.closest<HTMLElement>('.atlas')!;
  const fond = ou.querySelector<HTMLElement>('.fond')!;
  const nombre = (e: HTMLElement, n: string) => Number(e.style.getPropertyValue(n));
  const lieux = [...fond.querySelectorAll<HTMLElement>('.lieu')].map((e) => ({ e, x: nombre(e, '--x'), y: nombre(e, '--y'), conteste: e.classList.contains('conteste'), gros: 1 }));
  const themes = atlas.classList.contains('territoires'); // royaumes, écritures, routes
  const mers = [...fond.querySelectorAll<HTMLElement>('.mer')].map((e) => ({ e, x: nombre(e, '--x'), y: nombre(e, '--y') }));

  /* ---------- Les cordons : chaque courbe du dessin devient un arc au-dessus de la carte ---------- */
  const points: number[] = [];
  const cordons = [...fond.querySelectorAll<SVGGElement>('.fil')].map((e) => {
    const n = e.querySelector('.gaine')!.getAttribute('d')!.match(/-?[\d.]+/g)!.map(Number), premier = points.length / 8;
    const pts: [number, number, number, number, number, number][] = []; // x, y, sens x, sens y, hauteur, longueur
    let [a, b] = [n[0]!, n[1]!], long = 0, haut = 0;
    for (let i = 2; i < n.length; i += 4) {
      const [cx, cy, x, y] = [n[i]!, n[i + 1]!, n[i + 2]!, n[i + 3]!], corde = Math.hypot(x - a, y - b);
      haut = Math.max(haut, corde * 0.3);
      for (let j = 0; j <= PAS; j++) {
        const t = j / PAS, u = 1 - t, px = u * u * a + 2 * u * t * cx + t * t * x, py = u * u * b + 2 * u * t * cy + t * t * y;
        const avant = pts.at(-1);
        if (avant && j) long += Math.hypot(px - avant[0], py - avant[1]);
        pts.push([px, py, u * (cx - a) + t * (x - cx), u * (cy - b) + t * (y - cy), Math.sin(Math.PI * t) * corde * 0.3, long]);
      }
      [a, b] = [x, y];
    }
    for (const [x, y, sx, sy, h, l] of pts) for (const cote of [-1, 1]) points.push(x, y, sx, sy, cote, l / long, h, l);
    return { e, base: lineaire(getComputedStyle(e).getPropertyValue('--bande').trim()), premier, nombre: pts.length * 2, haut, force: 1 };
  });
  const tracer = moteur.rubans(new Float32Array(points), [2, 2, 4]);

  /* ---------- Le fond de carte, relu comme un patron de broderie ---------- */
  let terres: WebGLTexture | null = null, trace = -1e9;
  const taille = innerWidth < 768 ? 1024 : 2048;
  // Préparé d'avance par « npm run carte » : une image grise, lue sans occuper la page.
  const patron = new Image();
  patron.src = taille > 1024 ? ou.dataset.patronFin! : ou.dataset.patron!;
  patron.decode().then(() => {
    terres = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, terres);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, patron);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
    trace = performance.now();
    demander();
  }).catch(() => {}); // sans patron, la carte dessinée reste

  /* ---------- Les territoires : pour chaque point de la carte, la teinte et la profondeur depuis le bord ---------- */
  const GRAIN = 300, unite = REGION.cote / GRAIN;
  const pleine = (donnees: Uint8Array, cote: number) => {
    const t = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cote, cote, 0, gl.RGBA, gl.UNSIGNED_BYTE, donnees);
    for (const [q, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, q, v);
    return t;
  };
  const territoires = [...fond.querySelectorAll<SVGPolygonElement>('.zone')].map((e) => ({
    e, teinte: [1, 3, 5].map((i) => parseInt(getComputedStyle(e).getPropertyValue('--teinte').trim().slice(i, i + 2), 16)),
    p: e.getAttribute('points')!.split(' ').map((c) => { const [x, y] = c.split(',').map(Number); return [(x! - REGION.x) / unite, (y! - REGION.y) / unite] as const; }),
    champ: null as { x: number; y: number; w: number; h: number; v: Float32Array } | null,
  }));
  /** Distance au bord, positive dedans. Calculée une fois par territoire, au premier affichage. */
  function creuser(t: (typeof territoires)[number]) {
    if (t.champ) return t.champ;
    const xs = t.p.map((c) => c[0]), ys = t.p.map((c) => c[1]), x = Math.floor(Math.min(...xs)) - 3, y = Math.floor(Math.min(...ys)) - 3, w = Math.ceil(Math.max(...xs)) + 3 - x, h = Math.ceil(Math.max(...ys)) + 3 - y;
    const v = new Float32Array(w * h), n = t.p.length; let max = 0.01;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const X = x + i + 0.5, Y = y + j + 0.5; let d = Infinity, dans = false;
      for (let a = 0, b = n - 1; a < n; b = a++) {
        const [xa, ya] = t.p[a]!, [xb, yb] = t.p[b]!, ex = xb - xa, ey = yb - ya, u = Math.max(0, Math.min(1, ((X - xa) * ex + (Y - ya) * ey) / (ex * ex + ey * ey || 1)));
        d = Math.min(d, (X - xa - ex * u) ** 2 + (Y - ya - ey * u) ** 2);
        if (ya > Y !== yb > Y && X < (ex * (Y - ya)) / ey + xa) dans = !dans;
      }
      d = Math.sqrt(d) * (dans ? 1 : -1); v[j * w + i] = d; max = Math.max(max, d);
    }
    for (let i = 0; i < v.length; i++) v[i]! /= max;
    return (t.champ = { x, y, w, h, v });
  }
  const rien = pleine(new Uint8Array(4), 1);
  let zones = rien, zonesAvant = rien, cleZones = '', pousse = 1;
  /** Les territoires montrés ont changé : les nouveaux poussent depuis leur cœur, les anciens se retirent. */
  async function semer() {
    const vus = territoires.filter((t) => t.e.classList.contains('actif')), cle = vus.map((t) => t.e.dataset.notice).join();
    if (cle === cleZones) return;
    cleZones = cle;
    // Un territoire à la fois, en rendant la main : la page reste vive pendant la préparation.
    let depuis = performance.now();
    for (const t of vus) {
      if (t.champ) continue;
      creuser(t);
      if (performance.now() - depuis > 6) { await souffler(); depuis = performance.now(); }
      if (cleZones !== cle) return; // le choix a changé entre-temps
    }
    if (zonesAvant !== rien) gl.deleteTexture(zonesAvant);
    zonesAvant = zones;
    zones = rien;
    pousse = 0;
    if (!vus.length) return;
    const d = new Uint8Array(GRAIN * GRAIN * 4), mieux = new Float32Array(GRAIN * GRAIN).fill(-9);
    for (const t of vus) {
      const c = creuser(t);
      for (let j = Math.max(0, -c.y); j < c.h && c.y + j < GRAIN; j++) for (let i = Math.max(0, -c.x); i < c.w && c.x + i < GRAIN; i++) {
        const v = c.v[j * c.w + i]!, k = (c.y + j) * GRAIN + c.x + i;
        if (v <= mieux[k]!) continue; // le territoire dont on est le plus au cœur
        mieux[k] = v;
        d[k * 4] = t.teinte[0]!; d[k * 4 + 1] = t.teinte[1]!; d[k * 4 + 2] = t.teinte[2]!; d[k * 4 + 3] = Math.max(0, Math.min(255, v * 255));
      }
    }
    zones = pleine(d, GRAIN);
    demander();
  }

  /* ---------- Cadrage ---------- */
  let r: Rect = { x: 0, y: 0, w: 1, h: 1 }, W = 1, H = 1, cible: Cadre = { k: 1, x: 0, y: 0 }, vueLue = '';
  let ici: Cadre | null = null, depart: Cadre | null = null, voyage = 1;
  function mesurer() {
    W = ou.clientWidth; H = ou.clientHeight;
    r = { x: 12, y: 19, w: W - 24, h: H - 30 };
    const v = vueDe(atlas), nom = atlas.dataset.cadre ?? atlas.dataset.vue!, k = Math.min((W - 44) / v.l, (H - 54) / v.h);
    cible = { k, x: W / 2 - (v.x + v.l / 2) * k, y: H / 2 + 4 - (v.y + v.h / 2) * k };
    if (ici && vueLue !== nom) { depart = ici; voyage = 0; } else if (voyage >= 1) ici = null;
    vueLue = nom;
  }
  addEventListener('carte-trace', () => { trace = performance.now(); void semer(); if (vueLue !== (atlas.dataset.cadre ?? atlas.dataset.vue)) mesurer(); demander(); });
  addEventListener('carte-zones', () => { void semer(); demander(); });
  addEventListener('carte-cadre', () => { mesurer(); demander(); });

  const doux = (t: number) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };
  const plan: [number, number, number] = [0, 0, 0];

  function dessiner({ maintenant, dt, fixe }: Instant) {
    if (!terres) return false;
    // A6 : les cordons se tendent en 520 ms, puis les perles se nouent, 800 ms en tout.
    const age = maintenant - trace, fil = fixe ? 1 : doux(age / 520), perle = fixe ? 1 : doux((age - 520) / 280);
    if (voyage < 1 && depart) {
      voyage = fixe ? 1 : Math.min(1, voyage + dt / (territoires.length ? 0.85 : 0.5));
      const t = doux(voyage), k = depart.k * (cible.k / depart.k) ** t, s = depart.k === cible.k ? t : (k - depart.k) / (cible.k - depart.k);
      ici = { k, x: depart.x + (cible.x - depart.x) * s, y: depart.y + (cible.y - depart.y) * s };
    } else ici = { ...cible };
    const place = ici!, souple = 0.42, attache = r.y, epais = W < 600 ? 9 : 15, rangs = W < 600 ? 3 : 5;
    // La tapisserie s'incline à peine vers la souris, puis revient bien en face.
    const dedans = doigt.dedans && !tactile && !fixe && doigt.x > 0 && doigt.x < W && doigt.y > 0 && doigt.y < H, a = fixe ? 1 : Math.min(1, 5 * dt);
    plan[1] += ((dedans ? (doigt.x / W - 0.5) * 0.07 : 0) - plan[1]) * a;
    plan[2] += ((dedans ? (doigt.y / H - 0.5) * 0.07 : 0) - plan[2]) * a;
    const niveau = (z: number) => [z, plan[1], plan[2]] as const;

    if (pousse < 1) pousse = fixe ? 1 : Math.min(1, pousse + dt / 0.95);
    moteur.commencer(-10, H + 10);
    const parPixel = 1 / (place.k * REGION.cote);
    const carte = {
      uTerres: terres, uBase: ENCRE, uZones: zones, uZonesAvant: zonesAvant, uPousse: doux(pousse), uLod: Math.log2(taille * parPixel),
      uUV: [((r.x - place.x) / place.k - REGION.x) / REGION.cote, ((r.y - place.y) / place.k - REGION.y) / REGION.cote, parPixel, parPixel],
    };
    moteur.empiler(() => {
      moteur.dessiner('terres', r, attache, souple, niveau(epais), { ...carte, uMode: 2 }); // le dessus
      for (let i = rangs - 1; i > 0; i--) moteur.dessiner('terres', r, attache, souple, niveau((epais * i) / rangs), { ...carte, uMode: 1 }); // la tranche
      moteur.dessiner('terres', r, attache, souple, niveau(0), { ...carte, uMode: 0 }); // la mer
    });

    const choix = atlas.classList.contains('choix'), dense = atlas.classList.contains('dense');
    const lisse = fixe ? 1 : Math.min(1, 12 * dt);
    for (const c of cordons) {
      const vu = c.e.classList.contains('vu');
      c.force += ((dense && !vu ? 0 : themes ? (c.e.classList.contains('actif') ? 1 : 0) : choix && !vu ? 0.14 : 1) - c.force) * lisse;
    }
    const large = W < 600 ? 6 : 8.5;
    for (const ombre of [1, 0]) for (const c of cordons) {
      if (c.force < 0.02) continue;
      const vu = choix && c.e.classList.contains('vu');
      moteur.regler('cordon', r, attache, souple, niveau(0), {
        uPlace: [place.x, place.y, place.k], uLarge: ombre ? large * 1.5 : large, uSol: epais + 3, uArc: Math.min(1, 130 / (c.haut * place.k)) * (vu ? 1.15 : 1),
        uTrace: !choix || vu ? fil : 1, uForce: c.force, uOmbreCordon: ombre, uBase: c.base,
      });
      tracer(c.premier, c.nombre);
    }

    /** Où un point de la carte apparaît à l'écran, vu du même œil que le tissu. */
    const voir = (x: number, y: number, h: number): [number, number, number] => {
      const px = place.x + x * place.k, py = place.y + y * place.k;
      const z = moteur.relief(px, py, attache, souple) + plan[1] * (px - r.x - r.w / 2) + plan[2] * (py - r.y - r.h / 2) + h, w = (1100 - z) / 1100;
      return [m.cx + (px - m.cx) / w, m.cy + (py - m.cy) / w, z];
    };
    const poser = (e: HTMLElement, x: number, y: number, h: number) => {
      const [X, Y] = voir(x, y, h);
      e.style.transform = `translate(${(X - cible.x - x * cible.k).toFixed(2)}px,${(Y - cible.y - y * cible.k).toFixed(2)}px)`;
    };
    for (const e of mers) poser(e.e, e.x, e.y, 0);
    const rayon = W < 600 ? 6.2 : 7.8;
    for (const l of lieux) {
      const vu = l.e.classList.contains('vu'), px = place.x + l.x * place.k, py = place.y + l.y * place.k;
      poser(l.e, l.x, l.y, epais + 6);
      const pres = doigt.dedans && !tactile && Math.hypot(doigt.x - px, doigt.y - py) < 24;
      l.gros += ((l.e.classList.contains('tu') ? 0 : pres ? 1.3 : choix && vu ? 1.18 : 1) - l.gros) * lisse;
      const s = l.gros * (!choix || vu ? perle : 1);
      if (s < 0.03 || px < r.x + 6 || px > r.x + r.w - 6 || py < r.y + 6 || py > r.y + r.h - 6) continue;
      const c = 2 * (rayon * 1.4 + 11), z = plan[1] * (px - r.x - r.w / 2) + plan[2] * (py - r.y - r.h / 2);
      moteur.dessiner('terres', { x: px - c / 2, y: py - c / 2, w: c, h: c }, attache, souple, [z + epais + 6, 0, 0], { ...carte, uMode: 3, uPerle: [rayon * s, l.conteste ? 1 : 0, choix && !vu ? 0.25 : 1, 0] });
    }
    moteur.dessiner('divers', { x: 3, y: 6, w: W - 6, h: 14 }, 1e6, 0, PLAT, { uMode: 1 });
  }

  const ranger = () => { for (const { e } of [...lieux, ...mers]) e.style.transform = ''; };
  void vide;
  void semer();
  return { mesurer, dessiner, ranger, oeilFixe: true, force: 0.35, occupe: () => voyage < 1 || pousse < 1 || performance.now() - trace < 900 };
}

tendre(document.querySelector<HTMLElement>('.atlas .carte'), { terres: { couleurs: TERRES }, cordon: { couleurs: CORDON, sommets: SOMMETS_CORDON }, divers: { couleurs: DIVERS } }, preparer);
