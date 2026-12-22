/** Une erreur à montrer au visiteur, en français, avec le champ concerné s'il y en a un. */
export class Refus extends Error {
  constructor(readonly statut: number, message: string, readonly champ?: string) { super(message); }
}

export function json(donnees: unknown, statut = 200): Response {
  return Response.json(donnees, { status: statut, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
}

/** Journal d'erreur, sans aucune donnée du visiteur. */
export function noter(quoi: string, erreur?: unknown): void {
  console.error(JSON.stringify({ quoi, erreur: erreur instanceof Error ? erreur.message : erreur === undefined ? undefined : String(erreur) }));
}
