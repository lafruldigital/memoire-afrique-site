// Tisse les textures et les motifs PROVISOIRES du site, en SVG.
// Chaque motif est calculé fil par fil : une ligne = un passage de navette.
// Le tirage est fixe (graine) : relancer « npm run textures » redonne les mêmes fichiers.
//
// Pour remplacer un motif ou une texture : voir src/assets/LISEZMOI.md.
import { mkdirSync, writeFileSync } from 'node:fs';

const COULEURS = {
  encre: '#2B1B0E', coton: '#F8F0E1', or: '#F0B94E', indigo: '#32466B', terre: '#A4482B',
  indigoClair: '#7389AE', terreClaire: '#DB9A70',
};
const TEXTURES = 'src/assets/textures/provisoires';
const MOTIFS = 'src/assets/motifs/provisoires';
mkdirSync(TEXTURES, { recursive: true });
mkdirSync(MOTIFS, { recursive: true });

function hasard(graine) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const n = (x) => Number(x.toFixed(1));
const svg = (l, h, contenu, plus = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${l} ${h}" width="${l}" height="${h}"${plus}>${contenu}</svg>\n`;
const ecrire = (chemin, contenu) => {
  writeFileSync(chemin, contenu);
  console.log(chemin, `${(contenu.length / 1024).toFixed(1)} Ko`);
};

/* ---------- Textures ---------- */

// Toile simple : un fil dessus, un fil dessous. Transparente, elle se pose sur toute couleur.
function trame() {
  const r = hasard(11), pas = 4, cote = 96;
  let clair = '', sombre = '', gros = '';
  for (let y = 0; y < cote / pas; y++) {
    const epais = r() < 0.12;
    for (let x = 0; x < cote / pas; x++) {
      const X = x * pas, Y = y * pas;
      if ((x + y) % 2) {
        const l = pas - 0.3 - r() * 0.7, h = 2.2 + r() * 0.7;
        const trait = `M${n(X + r() * 0.4)} ${n(Y + 0.6 + r() * 0.3)}h${n(l)}v${n(h)}h${n(-l)}z`;
        if (epais) gros += trait; else clair += trait;
      } else {
        const l = 2.1 + r() * 0.7, h = pas - 0.4 - r() * 0.6;
        sombre += `M${n(X + 0.6 + r() * 0.3)} ${n(Y + r() * 0.3)}h${n(l)}v${n(h)}h${n(-l)}z`;
      }
    }
  }
  return svg(cote, cote,
    `<path fill="#fff" fill-opacity=".055" d="${clair}"/><path fill="#fff" fill-opacity=".1" d="${gros}"/><path fill="#000" fill-opacity=".1" d="${sombre}"/>`);
}

// Fils de chaîne tendus, sans trame : les épisodes à venir.
function chaine(teintes, graine) {
  const r = hasard(graine), l = 180, h = 240;
  const parTeinte = {};
  for (let x = 1.5; x < l; x += 3.6 + r() * 1.6) {
    const t = teintes[Math.floor(r() * teintes.length)];
    const d1 = (r() - 0.5) * 2.4, d2 = (r() - 0.5) * 2.4;
    (parTeinte[t] ??= []).push(`M${n(x)} 0C${n(x + d1)} 70 ${n(x + d2)} 160 ${n(x)} ${h}`);
  }
  return svg(l, h, Object.entries(parTeinte)
    .map(([t, d]) => `<path fill="none" stroke="${t}" stroke-width="1.3" d="${d.join('')}"/>`).join(''));
}

// Les mêmes fils, détendus : ils se courbent un peu. En glissant vers le bas, le dessin les fait onduler (A8).
function chaineLibre(teintes, graine) {
  const r = hasard(graine), l = 180, h = 240;
  const parTeinte = {};
  for (let x = 1.5; x < l; x += 3.6 + r() * 1.6) {
    const t = teintes[Math.floor(r() * teintes.length)];
    const a = (0.45 + r() * 0.6) * (r() < 0.5 ? -1 : 1), d = r() * 60;
    let p = '';
    for (let y = 0; y <= h; y += 20) p += `${y ? 'L' : 'M'}${n(x + a * Math.sin(((y + d) * 2 * Math.PI) / (h / 2)))} ${y}`;
    (parTeinte[t] ??= []).push(p);
  }
  return svg(l, h, Object.entries(parTeinte)
    .map(([t, d]) => `<path fill="none" stroke="${t}" stroke-width="1.3" stroke-linejoin="round" d="${d.join('')}"/>`).join(''));
}

// Couture à la main entre deux bandes.
function couture(horizontale) {
  const r = hasard(23), long = 156, larg = 10;
  let d = '';
  for (let p = 2; p < long - 8; p += 13) {
    const a = 7.4 + r() * 1.8, b = (r() - 0.5) * 2.4, c = (r() - 0.5) * 2.4;
    d += horizontale
      ? `M${n(p)} ${n(5 + b)}L${n(p + a)} ${n(5 + c)}`
      : `M${n(5 + b)} ${n(p)}L${n(5 + c)} ${n(p + a)}`;
  }
  const trait = `<path fill="none" stroke="${COULEURS.coton}" stroke-width="2" stroke-linecap="round" d="${d}"/>`;
  return horizontale ? svg(long, larg, trait) : svg(larg, long, trait);
}

// Quelques passages de trame serrés, entre deux carreaux.
function duites() {
  const r = hasard(37), l = 240;
  const ligne = (y, c, e) => {
    let d = '';
    for (let x = 0; x < l; x += 6) {
      const w = 5.2 + r() * 0.6;
      d += `M${n(x + r() * 0.3)} ${n(y + (r() - 0.5) * 0.7)}h${n(Math.min(w, l - x))}v${e}h${n(-Math.min(w, l - x))}z`;
    }
    return `<path fill="${c}" d="${d}"/>`;
  };
  return svg(l, 12, ligne(1.2, COULEURS.encre, 2) + ligne(4.6, COULEURS.coton, 2.4) + ligne(8.6, COULEURS.encre, 2));
}

// Le bas de la toile : les fils sont noués par paquets.
function frange(teintes, graine) {
  const r = hasard(graine), l = 180, h = 64, paquet = 18;
  let fils = '', noeuds = '';
  const parTeinte = {};
  for (let c = paquet / 2; c < l; c += paquet) {
    const yn = 15 + r() * 5, bas = 50 + r() * 12;
    for (let i = -3; i <= 3; i++) {
      const t = teintes[Math.floor(r() * teintes.length)];
      const xh = c + i * 2.7, xb = c + i * (1.3 + r() * 0.9) + (r() - 0.5) * 3;
      (parTeinte[t] ??= []).push(`M${n(xh)} 0Q${n(xh)} ${n(yn - 5)} ${n(c + i * 0.7)} ${n(yn)}Q${n(c + i * 1.1)} ${n(yn + 14)} ${n(xb)} ${n(bas - r() * 7)}`);
    }
    noeuds += `M${n(c - 3.4)} ${n(yn - 2.6)}q3.4 -1.6 6.8 0q1.4 2.7 0 5.4q-3.4 1.6 -6.8 0q-1.4 -2.7 0 -5.4z`;
  }
  fils = Object.entries(parTeinte).map(([t, d]) => `<path fill="none" stroke="${t}" stroke-width="1.3" stroke-linecap="round" d="${d.join('')}"/>`).join('');
  return svg(l, h, `${fils}<path fill="${COULEURS.coton}" d="${noeuds}"/>`);
}

// Lisière : le bord d'une bande tissée n'est jamais parfaitement droit.
function lisiere(droite) {
  const r = hasard(droite ? 53 : 41), h = 192;
  let bord = [];
  for (let y = 0; y <= h; y += 4) bord.push(1.2 + r() * 1.9);
  bord[bord.length - 1] = bord[0];
  const pts = bord.map((x, i) => `${n(droite ? 6 - x : x)} ${i * 4}`);
  const d = droite ? `M6 0L${pts.join('L')}L6 ${h}z` : `M0 0L${pts.join('L')}L0 ${h}z`;
  return svg(6, h, `<path fill="${COULEURS.encre}" d="${d}"/>`);
}

// Papier de coton : fibres courtes et petites taches.
function papier() {
  const r = hasard(71), c = 360;
  let fibres = '', claires = '', taches = '';
  for (let i = 0; i < 90; i++) {
    const x = 12 + r() * (c - 40), y = 12 + r() * (c - 40), a = r() * Math.PI, l = 6 + r() * 16;
    const dx = Math.cos(a) * l, dy = Math.sin(a) * l;
    const t = `M${n(x)} ${n(y)}q${n(dx / 2 + (r() - 0.5) * 7)} ${n(dy / 2 + (r() - 0.5) * 7)} ${n(dx)} ${n(dy)}`;
    if (i % 3) fibres += t; else claires += t;
  }
  for (let i = 0; i < 70; i++) {
    const e = 0.6 + r() * 1.1;
    taches += `M${n(4 + r() * (c - 8))} ${n(4 + r() * (c - 8))}h${n(e)}v${n(e)}h${n(-e)}z`;
  }
  return svg(c, c,
    `<path fill="none" stroke="#6B4A22" stroke-opacity=".13" stroke-width=".7" d="${fibres}"/><path fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".9" d="${claires}"/><path fill="#6B4A22" fill-opacity=".2" d="${taches}"/>`);
}

/* ---------- Motifs ---------- */

const COLS = 60;
const vide = () => Array(COLS).fill(null);
const plein = (c) => Array(COLS).fill(c);
const suite = (nb, f) => Array.from({ length: nb }, (_, y) => {
  const l = vide();
  for (let x = 0; x < COLS; x++) l[x] = f(x, y);
  return l;
});

// Registres communs
const filets = (...cs) => cs.map((c) => (c ? plein(c) : vide()));

// « Empires oubliés » : des étendues qui grandissent par paliers, jamais au centre.
const empires = {
  // Contour irrégulier, comme une carte approximative : aucun losange, aucune symétrie.
  etendue: (nb, centre, a, b, forme = 0) => {
    const G = [[2, 5, 9, 12, 11, 8, 10, 15, 17, 16, 11, 7, 6, 3], [4, 9, 13, 11, 7, 6, 9, 13, 18, 14, 12, 12, 8, 2], [3, 4, 8, 14, 17, 13, 9, 8, 11, 15, 13, 7, 5, 4]][forme % 3];
    const D = [[7, 11, 10, 15, 21, 24, 22, 16, 13, 17, 21, 18, 9, 5], [3, 6, 12, 19, 22, 17, 14, 20, 25, 23, 15, 9, 10, 6], [9, 14, 20, 18, 12, 10, 15, 22, 20, 14, 9, 12, 8, 3]][forme % 3];
    return suite(nb, (x, y) => {
      const i = Math.min(13, Math.floor(((y + 0.5) / nb) * 14));
      const bord = y < 2 || y > nb - 3;
      const reste = x < centre ? G[i] - (centre - x) : D[i] - (x - centre);
      if (reste < 0) return null;
      if (reste < 3 || bord) return b;
      if (reste < 5 || y < 3 || y > nb - 4) return null;
      return a;
    });
  },
  marches: (nb, pas, sens, a, b) => suite(nb, (x, y) => {
    const k = sens > 0 ? x : COLS - 1 - x;
    const p = (k + Math.floor(y / 2) * 3) % pas;
    return p < pas * 0.36 ? a : p < pas * 0.5 ? null : p < pas * 0.62 ? b : null;
  }),
  bornes: (nb, a, b) => suite(nb, (x, y) => {
    const p = x % 15, h = [4, 7, 2, 6][Math.floor(x / 15) % 4];
    const depuisBas = nb - 1 - y;
    if (p > 2 && p < 11 && depuisBas < h) return p === 6 || p === 7 ? null : a;
    return depuisBas === 0 ? b : null;
  }),
};

// « Mythe ou réalité ? » : deux moitiés qui ne se raccordent pas, puis qui s'alignent.
const mythes = {
  bascule: (nb, faille, a, b) => suite(nb, (x, y) => {
    const gauche = x < faille + (y % 4 < 2 ? 0 : 1);
    const p = gauche ? (x + y) % 10 : (x - y + 100) % 10;
    return p < 4 ? (gauche ? a : b) : null;
  }),
  damier: (nb, faille, a, b) => suite(nb, (x, y) => {
    const dec = x < faille ? 0 : 3;
    const c = (Math.floor((x + dec) / 6) + Math.floor((y + (dec ? 2 : 0)) / 4)) % 2;
    return c ? (x < faille ? a : b) : null;
  }),
  breche: (nb, x0, a) => suite(nb, (x, y) => {
    const f = x0 + y * 1.6;
    return x > f && x < f + 5 ? null : a;
  }),
  // Des dents qui finissent par s'emboîter.
  accord: (nb, a, b) => suite(nb, (x, y) => {
    const p = x % 12, haut = y < nb - 2, bas = y > 1;
    if (p < 5 && haut) return a;
    if (p > 5 && p < 11 && bas) return b;
    return null;
  }),
};

function tisser(lignes, graine) {
  const r = hasard(graine), px = 4, py = 5, parCouleur = {};
  lignes.forEach((ligne, y) => {
    const decal = (r() - 0.5) * 1.1, ep = 3.5 + r() * 0.8;
    let x = 0;
    while (x < COLS) {
      const c = ligne[x];
      let f = x;
      while (f < COLS && ligne[f] === c) f++;
      if (c) {
        // Un long flotté est coupé en plusieurs points, comme sur un vrai tissage.
        for (let i = x; i < f; ) {
          const long = Math.min(f - i, 4 + Math.floor(r() * 4));
          const X = i * px + decal + r() * 0.5, L = long * px - 0.5 - r() * 0.5;
          (parCouleur[c] ??= []).push(`M${n(X)} ${n(y * py + (5 - ep) / 2)}h${n(L)}v${n(ep)}h${n(-L)}z`);
          i += long;
        }
      }
      x = f;
    }
  });
  return svg(COLS * px, lignes.length * py,
    Object.entries(parCouleur).map(([c, d]) => `<path fill="${c}" d="${d.join('')}"/>`).join(''),
    ' preserveAspectRatio="xMidYMid slice"');
}

const { or, coton, encre, indigoClair: ic, terreClaire: tc } = COULEURS;
const E = empires, M = mythes, f = filets;
const motifsEmpires = [
  [...f(null, or, null), ...E.marches(8, 20, 1, coton, ic), ...f(null, or, or, null), ...E.etendue(22, 20, or, coton, 0), ...f(null, or, null), ...E.bornes(8, ic, coton), ...f(null, coton, null)],
  [...f(null, coton, null), ...E.bornes(8, or, coton), ...f(null, ic, null), ...E.etendue(24, 28, coton, or, 1), ...f(null, ic, null), ...E.marches(8, 15, -1, or, coton), ...f(null, coton, null)],
  [...f(null, or, null), ...E.etendue(18, 19, coton, ic, 2), ...f(null, coton, or, coton, null), ...E.marches(12, 30, 1, or, coton), ...f(null, coton, null), ...E.bornes(8, coton, or), ...f(null, or, null)],
  [...f(null, ic, coton, ic, null), ...E.marches(6, 12, 1, or, ic), ...f(null, or, null), ...E.etendue(26, 24, ic, or, 1), ...f(null, or, null), ...E.marches(6, 12, -1, coton, ic), ...f(null, null)],
];
const motifsMythes = [
  [...f(null, coton, null), ...M.bascule(14, 34, coton, encre), ...f(null, coton, null, null)],
  [...f(null, encre, null), ...M.damier(12, 26, coton, encre), ...f(null, encre, coton, encre, null, null)],
  [...f(null, coton, null), ...M.breche(5, 14, coton), ...f(null), ...M.accord(8, encre, tc), ...f(null, encre, null, null)],
  [...f(null, tc, null), ...M.accord(8, coton, encre), ...f(null), ...M.breche(5, 33, encre), ...f(null, tc, null, null)],
  [...f(null, encre, null), ...M.bascule(6, 20, encre, coton), ...f(null, tc, null), ...M.bascule(6, 41, coton, encre), ...f(null, encre, null, null)],
];

ecrire(`${TEXTURES}/trame.svg`, trame());
ecrire(`${TEXTURES}/chaine-empires-oublies.svg`, chaine(['#8E9CCB', '#7389AE', '#C9C6C4', '#7389AE'], 5));
ecrire(`${TEXTURES}/chaine-libre-empires-oublies.svg`, chaineLibre(['#8E9CCB', '#7389AE', '#C9C6C4', '#7389AE'], 5));
ecrire(`${TEXTURES}/chaine-mythe-ou-realite.svg`, chaine(['#C96A47', '#DB9A70', '#D9CDBD', '#A4482B'], 9));
ecrire(`${TEXTURES}/chaine-libre-mythe-ou-realite.svg`, chaineLibre(['#C96A47', '#DB9A70', '#D9CDBD', '#A4482B'], 9));
ecrire(`${TEXTURES}/couture-verticale.svg`, couture(false));
ecrire(`${TEXTURES}/couture-horizontale.svg`, couture(true));
ecrire(`${TEXTURES}/duites.svg`, duites());
ecrire(`${TEXTURES}/frange-empires-oublies.svg`, frange(['#8E9CCB', '#7389AE', '#C9C6C4'], 15));
ecrire(`${TEXTURES}/frange-mythe-ou-realite.svg`, frange(['#C96A47', '#DB9A70', '#D9CDBD'], 19));
ecrire(`${TEXTURES}/lisiere-gauche.svg`, lisiere(false));
ecrire(`${TEXTURES}/lisiere-droite.svg`, lisiere(true));
ecrire(`${TEXTURES}/papier.svg`, papier());
motifsEmpires.forEach((m, i) => ecrire(`${MOTIFS}/empires-oublies-${i + 1}.svg`, tisser(m, 100 + i)));
motifsMythes.forEach((m, i) => ecrire(`${MOTIFS}/mythe-ou-realite-${i + 1}.svg`, tisser(m, 200 + i)));
