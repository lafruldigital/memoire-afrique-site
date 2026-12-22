import { freiner, lire, verifierHumain } from './formulaire';
import { json, Refus } from './reponses';

export interface Vote { id: string; question: string; ouverture: string; fermeture: string; choix: { id: string; titre: string }[] }

/** Les votes sont écrits dans src/content/votes/ ; le site construit les publie dans /votes.json. */
export async function lireVotes(env: Env, requete: Request): Promise<Vote[]> {
  const r = await env.ASSETS.fetch(new URL('/votes.json', requete.url));
  return r.ok ? r.json<Vote[]>() : [];
}

/** Le jour, à Paris : un vote ouvre et ferme à minuit, heure de Paris. */
export const aujourdhui = (maintenant = new Date()): string => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(maintenant);

export async function compter(base: D1Database, vote: Vote): Promise<{ total: number; choix: Record<string, number> }> {
  const { results } = await base.prepare('SELECT choix, count(*) AS n FROM votes WHERE vote = ? GROUP BY choix').bind(vote.id).all<{ choix: string; n: number }>();
  const choix = Object.fromEntries(vote.choix.map((c) => [c.id, results.find((r) => r.choix === c.id)?.n ?? 0]));
  return { total: Object.values(choix).reduce((a, b) => a + b, 0), choix };
}

async function trouver(env: Env, requete: Request, id: string): Promise<Vote> {
  const vote = (await lireVotes(env, requete)).find((v) => v.id === id);
  if (!vote || aujourdhui() < vote.ouverture) throw new Refus(404, 'Ce vote n’existe pas.');
  return vote;
}

export async function resultats(requete: Request, env: Env, id: string): Promise<Response> {
  return json(await compter(env.BASE, await trouver(env, requete, id)));
}

export async function voter(requete: Request, env: Env, id: string): Promise<Response> {
  await freiner(env.LIMITE_VOTE, requete, 'vote');
  const corps = await lire(requete);
  const vote = await trouver(env, requete, id);
  if (aujourdhui() > vote.fermeture) throw new Refus(409, 'Ce vote est terminé.');
  if (!vote.choix.some((c) => c.id === corps.choix)) throw new Refus(422, 'Choisissez un sujet dans la liste.', 'choix');
  if (typeof corps.votant !== 'string' || !/^[0-9a-f-]{36}$/.test(corps.votant)) throw new Refus(400, 'Envoi illisible. Rechargez la page et réessayez.');
  await verifierHumain(env, requete, corps.jeton, 'vote');
  // Voter une seconde fois remplace le premier choix.
  await env.BASE.prepare('INSERT INTO votes (vote, votant, choix) VALUES (?, ?, ?) ON CONFLICT (vote, votant) DO UPDATE SET choix = excluded.choix, recu_le = datetime(\'now\')')
    .bind(vote.id, corps.votant, corps.choix as string).run();
  return json(await compter(env.BASE, vote));
}
