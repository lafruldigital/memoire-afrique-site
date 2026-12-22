import type { Moteur } from './moteur';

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
