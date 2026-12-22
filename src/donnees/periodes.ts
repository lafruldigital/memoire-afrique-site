/**
 * Les grandes périodes de la frise et de la recherche.
 * Des bornes en chiffres seulement : aucun nom de période, pour ne pas plaquer un découpage européen.
 * Les années avant notre ère sont négatives.
 */
export interface Periode { id: string; nom: string; debut: number; fin: number }

export const PERIODES: Periode[] = [
  { id: 'avant-3000', nom: 'Plus de 3000 ans avant notre ère', debut: -Infinity, fin: -3001 },
  { id: '3000-1000', nom: 'De 3000 à 1000 avant notre ère', debut: -3000, fin: -1001 },
  { id: '1000-0', nom: 'De 1000 avant notre ère au début de notre ère', debut: -1000, fin: 0 },
  { id: '1-10', nom: 'Du Iᵉʳ au Xᵉ siècle', debut: 1, fin: 1000 },
  { id: '11-15', nom: 'Du XIᵉ au XVᵉ siècle', debut: 1001, fin: 1500 },
  { id: '16-18', nom: 'Du XVIᵉ au XVIIIᵉ siècle', debut: 1501, fin: 1800 },
  { id: '19-', nom: 'Du XIXᵉ siècle à aujourd’hui', debut: 1801, fin: Infinity },
];

export const periodeDe = (annee: number): Periode => PERIODES.find((p) => annee >= p.debut && annee <= p.fin)!;

/** Une date ou une durée à placer dans le temps. */
export interface Temps { debut: number; fin: number; reperes: { annee: number }[] }

/** Vrai si l'épisode touche l'intervalle. Un épisode à plusieurs dates ne compte que par ses dates. */
export function croise(t: Temps, debut: number, fin: number, marge = 0): boolean {
  if (t.reperes.length) return t.reperes.some((r) => r.annee >= debut - marge && r.annee <= fin + marge);
  return t.debut <= fin && t.fin >= debut;
}
