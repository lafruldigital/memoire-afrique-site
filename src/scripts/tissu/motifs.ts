import type { Moteur, Rect } from './moteur';

const charger = (src: string) => new Promise<HTMLImageElement>((ok, non) => { const i = new Image(); i.onload = () => ok(i); i.onerror = non; i.src = src; });

/** Un motif du site (SVG) est relu maille par maille : un dessin fait à la main se tisse aussi. Chaque motif n'est lu qu'une fois. */
export function lecteurDeMotifs(moteur: Moteur) {
  const lus = new Map<string, Promise<{ t: WebGLTexture; n: [number, number] }>>();
  return (adresses: string[]) => {
    const cle = adresses.join();
    if (!lus.has(cle)) lus.set(cle, Promise.all(adresses.map(charger)).then((images) => {
      const rangs = images.map((i) => Math.round(i.naturalHeight / 5)), c = document.createElement('canvas');
      c.width = 60; c.height = rangs.reduce((a, b) => a + b, 0);
      const x = c.getContext('2d')!;
      let y = 0;
      images.forEach((i, k) => { x.drawImage(i, 0, y, 60, rangs[k]!); y += rangs[k]!; });
      return { t: moteur.texture(c), n: [60, c.height] };
    }));
    return lus.get(cle)!;
  };
}

export interface Mots { t: WebGLTexture; n: [number, number]; maille: [number, number] }
/** Des mots tissés dans l'étoffe : chaque ligne du dessin est un passage de navette. Les mots sont les éléments « .mot ». */
export function metierDeMots(moteur: Moteur, placer: (e: HTMLElement) => Rect) {
  let cle = '', garde: Mots | null = null;
  return (panneau: HTMLElement, r: Rect): Mots => {
    const mots = [...panneau.querySelectorAll<HTMLElement>('.mot')], c0 = `${r.w}x${r.h}:${mots.map((m) => m.textContent).join(' ')}`;
    if (garde && cle === c0) return garde;
    if (garde) moteur.gl.deleteTexture(garde.t);
    cle = c0;
    const maille: [number, number] = r.w < 700 ? [2.2, 3.1] : [2.8, 4];
    const c = document.createElement('canvas'), n: [number, number] = [Math.round(r.w / maille[0]), Math.round(r.h / maille[1])];
    [c.width, c.height] = n;
    const x = c.getContext('2d')!;
    for (const [y, h, teinte] of [[2, 2, '#a4472a'], [5, 1, '#e3a72f'], [7, 3, '#23305c'], [11, 1, '#e3a72f']] as const) {
      x.fillStyle = teinte; x.fillRect(0, y, n[0], h); x.fillRect(0, n[1] - y - h, n[0], h);
    }
    x.scale(n[0] / r.w, n[1] / r.h);
    x.fillStyle = '#1a1410';
    x.textBaseline = 'alphabetic';
    for (const mot of mots) {
      const s = getComputedStyle(mot), b = placer(mot);
      x.font = `${s.fontWeight} ${s.fontSize} Ojuju`;
      const t = x.measureText(mot.textContent!), haut = t.fontBoundingBoxAscent, bas = t.fontBoundingBoxDescent;
      x.fillText(mot.textContent!, b.x - r.x, b.y - r.y + (b.h - haut - bas) / 2 + haut);
    }
    return (garde = { t: moteur.texture(c), n, maille: [r.w / n[0], r.h / n[1]] });
  };
}
