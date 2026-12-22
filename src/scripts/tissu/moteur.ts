// Le métier à tisser en 3D : une carte graphique, quatre dessins, une surface qui bouge. Aucune bibliothèque.
import { DIVERS, ETOFFE, FILS, SOMMETS } from './dessins';

export interface Rect { x: number; y: number; w: number; h: number }
type Valeur = number | readonly number[] | WebGLTexture;
export type Dessin = 'etoffe' | 'fils' | 'divers';

const PAS = 20;
const RECUL = 1100; // distance de l'œil, en pixels : la même dans dessins.ts

export type Moteur = NonNullable<ReturnType<typeof creerMoteur>>;

export function creerMoteur(toile: HTMLCanvasElement) {
  const gl = toile.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;

  const compiler = (genre: number, source: string) => {
    const s = gl.createShader(genre)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return s;
  };
  const sommets = compiler(gl.VERTEX_SHADER, SOMMETS);
  const programmes = {} as Record<Dessin, { p: WebGLProgram; u: Map<string, WebGLUniformLocation | null> }>;
  for (const [nom, source] of [['etoffe', ETOFFE], ['fils', FILS], ['divers', DIVERS]] as const) {
    const p = gl.createProgram()!, f = compiler(gl.FRAGMENT_SHADER, source);
    gl.attachShader(p, sommets);
    gl.attachShader(p, f);
    gl.linkProgram(p);
    programmes[nom] = { p, u: new Map() };
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.warn('Toile 3D :', gl.getShaderInfoLog(sommets), gl.getShaderInfoLog(f), gl.getProgramInfoLog(p));
      return null;
    }
  }

  // Une seule grille de triangles, étirée sur chaque pièce d'étoffe.
  const N = 44, pts = new Float32Array((N + 1) ** 2 * 2), tri = new Uint16Array(N * N * 6);
  for (let j = 0, k = 0; j <= N; j++) for (let i = 0; i <= N; i++) { pts[k++] = i / N; pts[k++] = j / N; }
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = j * (N + 1) + i, b = a + N + 1;
    tri.set([a, b, a + 1, a + 1, b, b + 1], k); k += 6;
  }
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, tri, gl.STATIC_DRAW);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const texture = (source?: TexImageSource, lisse = false) => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    const f = lisse ? gl.LINEAR : gl.NEAREST;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, lisse ? gl.LINEAR_MIPMAP_LINEAR : f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (source) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    if (lisse) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  };

  /* ---------- La surface : le vent, plus les ondes laissées par le doigt et le défilement ---------- */
  const m = { W: 1, H: 1, haut: 0, cx: 0, cy: 0, t: 0, ampleur: 1, echelle: 1, gonfle: 0, px: 1 };
  let cols = 2, rangs = 2, z = new Float32Array(4), v = new Float32Array(4), donnees = new Float32Array(16);
  const texOnde = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, texOnde);
  for (const c of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, c, gl.NEAREST);

  function tailler(W: number, H: number, finesse: number) {
    toile.width = Math.round(W * finesse);
    toile.height = Math.round(H * finesse);
    m.px = 1 / finesse;
    if (W === m.W && H === m.H) return;
    m.W = W; m.H = H; m.echelle = Math.min(1, Math.max(0.5, W / 1000));
    cols = Math.ceil(W / PAS) + 3; rangs = Math.ceil(H / PAS) + 3;
    z = new Float32Array(cols * rangs); v = new Float32Array(cols * rangs); donnees = new Float32Array(cols * rangs * 4);
  }
  /** Quand la fenêtre du dessin descend ou monte, les ondes restent à leur place dans la page. */
  function ancrer(haut: number) {
    const n = Math.round((haut - m.haut) / PAS) * cols;
    m.haut = haut;
    if (!n) return;
    for (const a of [z, v]) {
      if (Math.abs(n) >= a.length) a.fill(0);
      else if (n > 0) { a.copyWithin(0, n); a.fill(0, a.length - n); }
      else { a.copyWithin(-n, 0); a.fill(0, 0, -n); }
    }
  }
  function onduler(dt: number, doigt: { x: number; y: number; force: number } | null) {
    const pas = Math.min(dt, 1 / 40), frein = Math.exp(-2.1 * pas), c2 = (430 / PAS) ** 2;
    if (doigt?.force) {
      const gx = doigt.x / PAS + 1, gy = (doigt.y - m.haut) / PAS + 1, R = 6;
      for (let j = Math.max(1, Math.floor(gy - R)); j <= Math.min(rangs - 2, gy + R); j++) for (let i = Math.max(1, Math.floor(gx - R)); i <= Math.min(cols - 2, gx + R); i++) {
        const k = j * cols + i;
        v[k] = v[k]! - doigt.force * pas * Math.exp(-((i - gx) ** 2 + (j - gy) ** 2) / 7.5);
      }
    }
    for (let j = 1; j < rangs - 1; j++) for (let i = 1; i < cols - 1; i++) {
      const k = j * cols + i, c = z[k]!;
      v[k] = (v[k]! + (c2 * (z[k - 1]! + z[k + 1]! + z[k - cols]! + z[k + cols]! - 4 * c) - 16 * c) * pas) * frein;
    }
    for (let k = 0; k < z.length; k++) z[k] = Math.max(-90, Math.min(70, z[k]! + v[k]! * pas));
    // Les bords suivent leurs voisins : l'onde sort de l'étoffe sans rebondir sèchement.
    for (let j = 0; j < rangs; j++) { z[j * cols] = z[j * cols + 1]! * 0.96; z[(j + 1) * cols - 1] = z[(j + 1) * cols - 2]! * 0.96; }
    for (let i = 0; i < cols; i++) { z[i] = z[i + cols]! * 0.96; z[(rangs - 1) * cols + i] = z[(rangs - 2) * cols + i]! * 0.96; }
  }
  function envoyerOnde() {
    for (let j = 0, k = 0; j < rangs; j++) for (let i = 0; i < cols; i++, k++) {
      donnees[k * 4] = z[k]!;
      donnees[k * 4 + 1] = i && i < cols - 1 ? (z[k + 1]! - z[k - 1]!) / (2 * PAS) : 0;
      donnees[k * 4 + 2] = j && j < rangs - 1 ? (z[k + cols]! - z[k - cols]!) / (2 * PAS) : 0;
    }
    gl!.activeTexture(gl!.TEXTURE0);
    gl!.bindTexture(gl!.TEXTURE_2D, texOnde);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA32F, cols, rangs, 0, gl!.RGBA, gl!.FLOAT, donnees);
  }
  /** Hauteur de l'étoffe en un point : le jumeau de relief() dans dessins.ts. */
  function relief(x: number, y: number, attache: number, souplesse: number) {
    const e = m.echelle, a = x / e, b = y / e, t = m.t;
    const d = 0.9 * Math.sin(b * 0.0034 + t * 0.31);
    const vent = 19 * Math.sin(a * 0.0092 + d - t * 0.5) + 10 * Math.sin(a * 0.0213 + d * 0.7 + b * 0.0021 - t * 0.72 + 1.3) + 3.6 * Math.sin(a * 0.041 - b * 0.0032 + t * 0.9) + 3 * Math.sin(b * 0.0105 - t * 0.9 + a * 0.003);
    const i = Math.max(0, Math.min(cols - 1, Math.round(x / PAS + 1))), j = Math.max(0, Math.min(rangs - 1, Math.round((y - m.haut) / PAS + 1)));
    return (1 - Math.exp(-Math.max(y - attache, 0) / (150 * e))) * (vent * m.ampleur * e * souplesse + m.gonfle * souplesse * Math.sin(Math.PI * Math.min(1, Math.max(0, x / m.W))) + z[j * cols + i]!);
  }
  /** La transformation CSS qui pose un texte sur l'étoffe, vue du même œil. */
  function poser(r: Rect, attache: number, souplesse: number, plan: readonly number[]) {
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2, h = (x: number, y: number) => relief(x, y, attache, souplesse);
    const g = h(r.x + r.w * 0.2, cy), d = h(r.x + r.w * 0.8, cy), a = h(cx, r.y + r.h * 0.2), b = h(cx, r.y + r.h * 0.8);
    const zx = (d - g) / (r.w * 0.6) + plan[1]!, zy = (b - a) / (r.h * 0.6) + plan[2]!, zz = (g + d + a + b) / 4 + plan[0]!;
    const n = (x: number) => x.toFixed(4), ox = m.cx - r.x, oy = m.cy - r.y;
    return `translate(${n(ox)}px,${n(oy)}px) perspective(${RECUL}px) translate(${n(-ox + r.w / 2)}px,${n(-oy + r.h / 2)}px) matrix3d(1,0,${n(zx)},0,0,1,${n(zy)},0,0,0,1,0,0,0,${n(zz)},1) translate(${n(-r.w / 2)}px,${n(-r.h / 2)}px)`;
  }

  /* ---------- Dessiner ---------- */
  let courant: Dessin | null = null;
  function commencer(haut: number, bas: number) {
    courant = null;
    gl!.viewport(0, 0, toile.width, toile.height);
    gl!.disable(gl!.SCISSOR_TEST);
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    // On ne calcule que ce qui est à l'écran.
    const y0 = Math.max(0, m.H - (bas - m.haut)), y1 = Math.min(m.H, m.H - (haut - m.haut));
    gl!.enable(gl!.SCISSOR_TEST);
    gl!.scissor(0, Math.floor(y0 / m.px), toile.width, Math.max(0, Math.ceil((y1 - y0) / m.px)));
    envoyerOnde();
  }
  function dessiner(nom: Dessin, r: Rect, attache: number, souplesse: number, plan: readonly number[], valeurs: Record<string, Valeur>) {
    const { p, u } = programmes[nom];
    if (courant !== nom) { gl!.useProgram(p); courant = nom; }
    let unite = 1;
    const toutes: Record<string, Valeur> = {
      uRect: [r.x, r.y, r.w, r.h], uTaille: [r.w, r.h], uVue: [m.W, m.H, m.cx, m.cy], uGrille: [PAS, 0, m.haut], uT: m.t, uPx: m.px,
      uVent: [attache, m.ampleur * m.echelle * souplesse, m.echelle, m.gonfle * souplesse], uPlan: [plan[0]!, plan[1]!, plan[2]!, 0], ...valeurs,
    };
    const lieu = (n: string) => { if (!u.has(n)) u.set(n, gl!.getUniformLocation(p, n)); return u.get(n)!; };
    gl!.uniform1i(lieu('uOnde'), 0);
    for (const [n, x] of Object.entries(toutes)) {
      const l = lieu(n);
      if (!l) continue;
      if (typeof x === 'number') { if (n === 'uMode') gl!.uniform1i(l, x); else gl!.uniform1f(l, x); }
      else if (x instanceof WebGLTexture) { gl!.activeTexture(gl!.TEXTURE0 + unite); gl!.bindTexture(gl!.TEXTURE_2D, x); gl!.uniform1i(l, unite++); }
      else if (n === 'uTeintes') gl!.uniform3fv(l, x);
      else if (x.length === 2) gl!.uniform2fv(l, x);
      else if (x.length === 3) gl!.uniform3fv(l, x);
      else gl!.uniform4fv(l, x);
    }
    gl!.drawElements(gl!.TRIANGLES, tri.length, gl!.UNSIGNED_SHORT, 0);
  }
  return { gl, m, PAS, texture, tailler, ancrer, onduler, relief, poser, commencer, dessiner };
}
