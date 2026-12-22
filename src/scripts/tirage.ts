// Tirage d'une partie : mélange, sans donner toujours la même réponse. Testé dans tests/tirage.test.ts.
export function melanger<T>(liste: readonly T[], hasard: () => number = Math.random): T[] {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1));
    [l[i], l[j]] = [l[j]!, l[i]!];
  }
  return l;
}

/** Prend « nombre » questions en alternant les réponses possibles, puis mélange l'ordre. */
export function tirer<T extends { reponse: string }>(questions: readonly T[], nombre: number, hasard: () => number = Math.random): T[] {
  if (questions.length <= nombre) return melanger(questions, hasard);
  const parReponse: Record<string, T[]> = {};
  for (const q of melanger(questions, hasard)) (parReponse[q.reponse] ??= []).push(q);
  const piles = Object.values(parReponse);
  const choix: T[] = [];
  for (let i = 0; choix.length < nombre; i++) {
    const q = piles[i % piles.length]!.pop();
    if (q) choix.push(q);
  }
  return melanger(choix, hasard);
}

/** Met une question donnée en premier. Si elle n'est pas dans la partie, elle remplace une question de même réponse. */
export function commencerPar<T extends { reponse: string }>(partie: readonly T[], premiere: T): T[] {
  let place = partie.indexOf(premiere);
  if (place < 0) place = partie.findIndex((q) => q.reponse === premiere.reponse);
  return [premiere, ...partie.filter((_, i) => i !== Math.max(place, 0))];
}

export function motDeFin(score: number, total: number): string {
  const part = score / total;
  if (part === 1) return 'Sans faute. Les épisodes vous réservent sans doute encore des détails.';
  if (part >= 0.7) return 'Vous connaissez déjà bien ces histoires.';
  if (part >= 0.4) return 'Ces idées reçues sont tenaces. Les épisodes donnent les preuves.';
  return 'Ces idées reçues circulent depuis longtemps. Les épisodes sont faits pour cela.';
}
