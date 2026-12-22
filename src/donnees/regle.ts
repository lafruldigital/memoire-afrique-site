// La règle du temps, partagée entre la page et son script.
// Les siècles récents, mieux connus, ont plus de place. Une année tombe toujours au même endroit.
export const REGLE: [number, number][] = [[-2600, 0], [0, 0.26], [1000, 0.46], [1950, 1]];

export function surRegle(annee: number): number {
  const a = Math.max(REGLE[0]![0], Math.min(REGLE.at(-1)![0], annee)), i = Math.max(1, REGLE.findIndex(([x]) => x >= a));
  const [[a0, p0], [a1, p1]] = [REGLE[i - 1]!, REGLE[i]!];
  return p0 + ((a - a0) / (a1 - a0)) * (p1 - p0);
}
export const GRADUATIONS = [-2000, 1, 500, 1000, 1500, 1900].map((annee) => ({ ou: surRegle(annee), nom: annee < 0 ? `−${-annee}` : String(annee) }));
