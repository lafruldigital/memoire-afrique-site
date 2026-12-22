import { gerer } from './gestion';
import { inscrire } from './lettre';
import { effacerAnciennes, proposer } from './propositions';
import { json, noter, Refus } from './reponses';
import { resultats, voter } from './votes';

async function repondre(requete: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(requete.url);
  if (pathname === '/gestion' || pathname.startsWith('/gestion/')) return gerer(requete, env);

  const vote = pathname.match(/^\/api\/votes\/([a-z0-9-]{1,60})$/)?.[1];
  switch (requete.method) {
    case 'POST':
      if (pathname === '/api/lettre') return inscrire(requete, env);
      if (pathname === '/api/propositions') return proposer(requete, env);
      if (vote) return voter(requete, env, vote);
      break;
    case 'GET':
      if (vote) return resultats(requete, env, vote);
      break;
  }
  throw new Refus(404, 'Cette adresse n’existe pas.');
}

export default {
  async fetch(requete, env) {
    try {
      return await repondre(requete, env);
    } catch (e) {
      if (e instanceof Refus) return json({ message: e.message, champ: e.champ }, e.statut);
      noter('Erreur imprévue', e);
      return json({ message: 'Une erreur est survenue de notre côté. Réessayez plus tard.' }, 500);
    }
  },
  async scheduled(_evenement, env) {
    await effacerAnciennes(env.BASE);
  },
} satisfies ExportedHandler<Env>;
