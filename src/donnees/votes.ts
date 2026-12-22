import { getCollection } from 'astro:content';
import { AVEC_DEMONSTRATION } from './episodes';

export interface Vote { id: string; question: string; ouverture: string; fermeture: string; choix: { id: string; titre: string }[] }

export const jourParis = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(d);

/** Les votes ouverts, terminés, ou qui ouvrent demain. Un vote plus lointain reste secret. */
export async function lireVotes(): Promise<Vote[]> {
  const tous = (await getCollection('votes')).filter((v) => AVEC_DEMONSTRATION || !v.data.demonstration)
    .map((v) => ({ id: v.id, question: v.data.question, ouverture: v.data.ouverture, fermeture: v.data.fermeture, choix: v.data.choix }))
    .sort((a, b) => a.ouverture.localeCompare(b.ouverture));
  tous.forEach((v, i) => {
    const avant = tous[i - 1];
    if (avant && avant.fermeture >= v.ouverture) throw new Error(`\n\nDeux votes se chevauchent : src/content/votes/${avant.id}.yaml ferme le ${avant.fermeture}, et ${v.id}.yaml ouvre le ${v.ouverture}.\n`);
  });
  const demain = jourParis(new Date(Date.now() + 86_400_000));
  return tous.filter((v) => v.ouverture <= demain);
}

/** Le vote à montrer : celui qui est ouvert, sinon le dernier terminé. */
export async function voteAMontrer(): Promise<{ vote: Vote; ouvert: boolean } | null> {
  const jour = jourParis(new Date());
  const visibles = (await lireVotes()).filter((v) => v.ouverture <= jour);
  const vote = visibles.at(-1);
  return vote ? { vote, ouvert: vote.fermeture >= jour } : null;
}
