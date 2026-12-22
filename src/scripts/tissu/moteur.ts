// Le métier à tisser en 3D : une carte graphique, quatre dessins, une surface qui bouge. Aucune bibliothèque.
import { SOMMETS } from './dessins';

export interface Rect { x: number; y: number; w: number; h: number }
type Valeur = number | readonly number[] | WebGLTexture;
/** Un dessin : ses couleurs, et ses sommets s'il ne s'agit pas d'un rectangle d'étoffe. */
export interface Source { couleurs: string; sommets?: string }
export type Sources = Record<string, Source>;

const PAS = 20;
const RECUL = 1100; // distance de l'œil, en pixels : la même dans dessins.ts

export type Moteur = NonNullable<Awaited<ReturnType<typeof creerMoteur>>>;

export async function creerMoteur(toile: HTMLCanvasElement, pagePrete: Promise<unknown>, sources: Sources) {
  // Sans vraie carte graphique, l'ordinateur simule la 3D et la page se fige : on garde alors la Toile dessinée.
  const gl = toile.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  const carte = gl.getExtension('WEBGL_debug_renderer_info');
  if (carte && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(carte.UNMASKED_RENDERER_WEBGL)))) return null;
  const souffler = () => new Promise((r) => setTimeout(r, 0)); // chaque étape laisse la page répondre
  await pagePrete;
  await souffler();

  const compiler = (genre: number, source: string) => {
    const s = gl.createShader(genre)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return s;
  };
  const sommets = compiler(gl.VERTEX_SHADER, SOMMETS);
  const programmes = {} as Record<string, { p: WebGLProgram; u: Map<string, WebGLUniformLocation | null> }>;
  for (const [nom, source] of Object.entries(sources)) {
    const p = gl.createProgram()!, f = compiler(gl.FRAGMENT_SHADER, source.couleurs);
    gl.attachShader(p, source.sommets ? compiler(gl.VERTEX_SHADER, source.sommets) : sommets);
    gl.attachShader(p, f);
    gl.linkProgram(p);
    programmes[nom] = { p, u: new Map() };
  }
  // La carte graphique prépare les dessins à côté : la page reste disponible pendant ce temps.
  await souffler();
  const enParallele = gl.getExtension('KHR_parallel_shader_compile');
  if (enParallele) while (Object.values(programmes).some(({ p }) => !gl.getProgramParameter(p, enParallele.COMPLETION_STATUS_KHR))) await new Promise((r) => setTimeout(r, 16));
  for (const { p } of Object.values(programmes)) {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.warn('3D :', gl.getProgramInfoLog(p), ...(gl.getAttachedShaders(p) ?? []).map((x) => gl.getShaderInfoLog(x)));
      return null;
    }
    await souffler();
  }

  // Une seule grille de triangles, étirée sur chaque pièce d'étoffe.
  const N = 44, pts = new Float32Array((N + 1) ** 2 * 2), tri = new Uint16Array(N * N * 6);
  for (let j = 0, k = 0; j <= N; j++) for (let i = 0; i <= N; i++) { pts[k++] = i / N; pts[k++] = j / N; }
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = j * (N + 1) + i, b = a + N + 1;
    tri.set([a, b, a + 1, a + 1, b, b + 1], k); k += 6;
  }
  const grille = gl.createVertexArray();
  gl.bindVertexArray(grille);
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
  const m = { W: 1, H: 1, haut: 0, cx: 0, cy: 0, t: 0, ampleur: 1, echelle: 1, gonfle: 0, px: 1, sansOnde: 0 };
  let plate = true, envoyee = false; // surface sans onde : rien à recalculer ni à renvoyer
  let cols = 2, rangs = 2, z = new Float32Array(4), v = new Float32Array(4), donnees = new Float32Array(16);
  const texOnde = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, texOnde);
  for (const c of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, c, gl.NEAREST);

  function tailler(W: number, H: number, finesse: number) {
    const l = Math.round(W * finesse), h = Math.round(H * finesse);
    if (toile.width !== l) toile.width = l; // changer la taille, même pour la même, oblige à refaire le cadre
    if (toile.height !== h) toile.height = h;
    m.px = 1 / finesse;
    if (W === m.W && H === m.H) return;
    m.W = W; m.H = H; m.echelle = Math.min(1, Math.max(0.5, W / 1000));
    cols = Math.ceil(W / PAS) + 3; rangs = Math.ceil(H / PAS) + 3;
    z = new Float32Array(cols * rangs); v = new Float32Array(cols * rangs); donnees = new Float32Array(cols * rangs * 4);
    plate = true; envoyee = false;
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
    if (doigt && (doigt.y < m.haut - 200 || doigt.y > m.haut + m.H + 200)) doigt = null;
    if (plate && !doigt) return;
    plate = false; envoyee = false;
    const pas = Math.min(dt, 1 / 40), frein = Math.exp(-2.1 * pas), c2 = (430 / PAS) ** 2;
    if (doigt?.force) {
      const gx = doigt.x / PAS + 1, gy = (doigt.y - m.haut) / PAS + 1, R = 6;
      for (let j = Math.max(1, Math.floor(gy - R)); j <= Math.min(rangs - 2, gy + R); j++) for (let i = Math.max(1, Math.floor(gx - R)); i <= Math.min(cols - 2, gx + R); i++) {
        const k = j * cols + i;
        v[k] = v[k]! - doigt.force * pas * Math.exp(-((i - gx) ** 2 + (j - gy) ** 2) / 6);
      }
    }
    for (let j = 1; j < rangs - 1; j++) for (let i = 1; i < cols - 1; i++) {
      const k = j * cols + i, c = z[k]!;
      v[k] = (v[k]! + (c2 * (z[k - 1]! + z[k + 1]! + z[k - cols]! + z[k + cols]! - 4 * c) - 16 * c) * pas) * frein;
    }
    let agite = 0;
    for (let k = 0; k < z.length; k++) { z[k] = Math.max(-90, Math.min(70, z[k]! + v[k]! * pas)); agite = Math.max(agite, Math.abs(z[k]!), Math.abs(v[k]!) * 0.1); }
    if (!doigt && agite < 0.05) { z.fill(0); v.fill(0); plate = true; return; }
    // Les bords suivent leurs voisins : l'onde sort de l'étoffe sans rebondir sèchement.
    for (let j = 0; j < rangs; j++) { z[j * cols] = z[j * cols + 1]! * 0.96; z[(j + 1) * cols - 1] = z[(j + 1) * cols - 2]! * 0.96; }
    for (let i = 0; i < cols; i++) { z[i] = z[i + cols]! * 0.96; z[(rangs - 1) * cols + i] = z[(rangs - 2) * cols + i]! * 0.96; }
  }
  /** Un choc : l'étoffe reçoit un coup en un point, et l'onde se propage. */
  function choc(x: number, y: number, force: number, rayon = 3) {
    const gx = x / PAS + 1, gy = (y - m.haut) / PAS + 1, R = rayon * 2.5;
    for (let j = Math.max(1, Math.floor(gy - R)); j <= Math.min(rangs - 2, gy + R); j++) for (let i = Math.max(1, Math.floor(gx - R)); i <= Math.min(cols - 2, gx + R); i++) {
      const k = j * cols + i;
      v[k] = v[k]! + force * Math.exp(-((i - gx) ** 2 + (j - gy) ** 2) / (2 * rayon * rayon));
    }
    plate = false; envoyee = false;
  }
  function envoyerOnde() {
    gl!.activeTexture(gl!.TEXTURE0);
    gl!.bindTexture(gl!.TEXTURE_2D, texOnde);
    if (envoyee) return;
    envoyee = true;
    for (let j = 0, k = 0; j < rangs; j++) for (let i = 0; i < cols; i++, k++) {
      donnees[k * 4] = z[k]!;
      donnees[k * 4 + 1] = i && i < cols - 1 ? (z[k + 1]! - z[k - 1]!) / (2 * PAS) : 0;
      donnees[k * 4 + 2] = j && j < rangs - 1 ? (z[k + cols]! - z[k - cols]!) / (2 * PAS) : 0;
    }
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA32F, cols, rangs, 0, gl!.RGBA, gl!.FLOAT, donnees);
  }
  /** Hauteur de l'étoffe en un point : le jumeau de relief() dans dessins.ts. */
  function relief(x: number, y: number, attache: number, souplesse: number) {
    const e = m.echelle, a = x / e, b = y / e, t = m.t;
    const d = 0.9 * Math.sin(b * 0.0034 + t * 0.31);
    const vent = 19 * Math.sin(a * 0.0092 + d - t * 0.5) + 10 * Math.sin(a * 0.0213 + d * 0.7 + b * 0.0021 - t * 0.72 + 1.3) + 3.6 * Math.sin(a * 0.041 - b * 0.0032 + t * 0.9) + 3 * Math.sin(b * 0.0105 - t * 0.9 + a * 0.003);
    const i = Math.max(0, Math.min(cols - 1, Math.round(x / PAS + 1))), j = Math.max(0, Math.min(rangs - 1, Math.round((y - m.haut) / PAS + 1)));
    return (1 - Math.exp(-Math.max(y - attache, 0) / (150 * e))) * (vent * m.ampleur * e * souplesse + m.gonfle * souplesse * Math.sin(Math.PI * Math.min(1, Math.max(0, x / m.W))) + (m.sansOnde ? 0 : z[j * cols + i]!));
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
  let courant: string | null = null;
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
  /** Du plus proche au plus lointain : la carte graphique ne calcule pas ce qui est caché. */
  function empiler(dessin: () => void) {
    gl!.enable(gl!.DEPTH_TEST);
    gl!.clear(gl!.DEPTH_BUFFER_BIT);
    dessin();
    gl!.disable(gl!.DEPTH_TEST);
  }
  /** Dessine une pièce seule, puis la copie dans son propre cadre : elle peut suivre l'écran sans trembler. */
  function aPart(cadre: CanvasRenderingContext2D, W: number, H: number, dessin: () => void) {
    const garde = { ...m }, l = Math.min(toile.width, Math.round(W / m.px)), h = Math.min(toile.height, Math.round(H / m.px));
    Object.assign(m, { W, H, haut: 0, cx: W / 2, cy: H / 2, sansOnde: 1 });
    courant = null;
    gl!.viewport(0, toile.height - h, l, h);
    gl!.enable(gl!.SCISSOR_TEST);
    gl!.scissor(0, toile.height - h, l, h);
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    dessin();
    Object.assign(m, garde);
    const c = cadre.canvas;
    if (c.width !== l || c.height !== h) { c.width = l; c.height = h; } else cadre.clearRect(0, 0, l, h);
    cadre.drawImage(toile, 0, 0, l, h, 0, 0, l, h);
  }
  /** Choisit un dessin et règle ses paramètres. */
  function regler(nom: string, r: Rect, attache: number, souplesse: number, plan: readonly number[], valeurs: Record<string, Valeur>) {
    const { p, u } = programmes[nom]!;
    let unite = 1;
    // Ce qui vaut pour toute l'image n'est envoyé qu'au changement de dessin.
    const commun: Record<string, Valeur> = courant === nom ? {} : { uVue: [m.W, m.H, m.cx, m.cy], uGrille: [PAS, m.sansOnde, m.haut], uT: m.t, uPx: m.px };
    if (courant !== nom) { gl!.useProgram(p); courant = nom; }
    const toutes: Record<string, Valeur> = {
      ...commun, uRect: [r.x, r.y, r.w, r.h], uTaille: [r.w, r.h],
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
  }
  function dessiner(nom: string, r: Rect, attache: number, souplesse: number, plan: readonly number[], valeurs: Record<string, Valeur>) {
    regler(nom, r, attache, souplesse, plan, valeurs);
    gl!.drawElements(gl!.TRIANGLES, tri.length, gl!.UNSIGNED_SHORT, 0);
  }
  /** Des rubans (cordons de la carte) : une suite de points, quatre valeurs par groupe. */
  function rubans(points: Float32Array, groupes: number[]) {
    const vao = gl!.createVertexArray(), tampon = gl!.createBuffer(), pas = groupes.reduce((a, b) => a + b, 0) * 4;
    gl!.bindVertexArray(vao);
    gl!.bindBuffer(gl!.ARRAY_BUFFER, tampon);
    gl!.bufferData(gl!.ARRAY_BUFFER, points, gl!.STATIC_DRAW);
    groupes.forEach((n, i) => { gl!.enableVertexAttribArray(i); gl!.vertexAttribPointer(i, n, gl!.FLOAT, false, pas, groupes.slice(0, i).reduce((a, b) => a + b, 0) * 4); });
    gl!.bindVertexArray(grille);
    return (premier: number, nombre: number) => { gl!.bindVertexArray(vao); gl!.drawArrays(gl!.TRIANGLE_STRIP, premier, nombre); gl!.bindVertexArray(grille); };
  }
  return { gl, m, PAS, texture, tailler, ancrer, onduler, choc, relief, poser, commencer, aPart, empiler, regler, dessiner, rubans };
}
