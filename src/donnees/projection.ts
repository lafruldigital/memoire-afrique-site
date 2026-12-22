/**
 * Projection azimutale équivalente de Lambert, centrée sur l'Afrique : chaque terre garde sa vraie surface.
 * Partagée entre le dessin du fond (outils/carte.mjs) et le placement des lieux.
 */
export const CENTRE: [number, number] = [17, 2]; // longitude, latitude
export const ETENDUE = 108; // degrés autour du centre : jusqu'à la Caraïbe et aux Amériques
export const TAILLE = 2000;
export const ECHELLE = TAILLE / 2 / (2 * Math.sin((ETENDUE * Math.PI) / 360));

const rad = Math.PI / 180;

/** Place un lieu sur la carte, en unités de 0 à TAILLE. */
export function placer(lon: number, lat: number): [number, number] {
  const l = (lon - CENTRE[0]) * rad, p = lat * rad, p0 = CENTRE[1] * rad;
  const k = Math.sqrt(2 / (1 + Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l)));
  const x = k * Math.cos(p) * Math.sin(l);
  const y = k * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l));
  return [TAILLE / 2 + ECHELLE * x, TAILLE / 2 - ECHELLE * y];
}

export interface Vue { nom: string; x: number; y: number; l: number; h: number }
/** Deux cadrages : l'Afrique et ses îles, puis l'ensemble avec les diasporas. */
export const VUES: Record<'afrique' | 'monde', Vue> = {
  afrique: { nom: 'Afrique et ses îles', x: 545, y: 592, l: 905, h: 830 },
  monde: { nom: 'Afrique et diasporas', x: 30, y: 270, l: 1450, h: 1330 },
};

/** Le cadrage d'une carte : serré sur un territoire (« data-cadre »), sinon l'une des deux vues. */
export function vueDe(atlas: HTMLElement): Vue {
  const c = atlas.dataset.cadre?.split(' ').map(Number);
  return c ? { nom: '', x: c[0]!, y: c[1]!, l: c[2]!, h: c[3]! } : VUES[atlas.dataset.vue as keyof typeof VUES];
}
