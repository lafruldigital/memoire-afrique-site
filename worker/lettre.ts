import { estRobot, freiner, lire, verifierHumain } from './formulaire';
import { json, noter, Refus } from './reponses';

// La même réponse dans tous les cas : personne ne peut savoir si une adresse est déjà inscrite.
const RECU = 'Merci. Ouvrez l’e-mail que nous venons de vous envoyer et confirmez votre adresse. Sans cette confirmation, vous ne recevrez rien.';

export async function inscrire(requete: Request, env: Env): Promise<Response> {
  await freiner(env.LIMITE_ENVOI, requete, 'lettre');
  const corps = await lire(requete);
  if (estRobot(corps)) return json({ message: RECU });

  const email = typeof corps.email === 'string' ? corps.email.trim() : '';
  if (email.length > 254 || !/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(email)) throw new Refus(422, 'Cette adresse e-mail n’est pas complète. Exemple : prenom@exemple.fr', 'email');
  if (corps.accord !== true) throw new Refus(422, 'Cochez la case pour recevoir la lettre.', 'accord');

  const liste = Number(env.BREVO_LISTE), modele = Number(env.BREVO_MODELE);
  if (!env.BREVO_CLE || !liste || !modele) { noter('Brevo n’est pas configuré'); throw new Refus(503, 'La lettre n’est pas encore ouverte. Revenez bientôt.'); }
  await verifierHumain(env, requete, corps.jeton, 'lettre');

  // Brevo envoie l'e-mail de confirmation et n'ajoute l'adresse à la liste qu'après le clic.
  let reponse: Response;
  try {
    reponse = await fetch(`${env.BREVO_ADRESSE}/contacts/doubleOptinConfirmation`, {
      method: 'POST',
      headers: { 'api-key': env.BREVO_CLE, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email, includeListIds: [liste], templateId: modele, redirectionUrl: new URL('/lettre/confirmee/', requete.url).href }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch (e) {
    noter('Brevo ne répond pas', e);
    throw new Refus(503, 'L’inscription ne répond pas. Réessayez dans un instant.');
  }
  if (reponse.ok) return json({ message: RECU });
  const { code } = await reponse.json<{ code?: string }>().catch(() => ({ code: undefined }));
  // Une adresse déjà inscrite n'est pas une erreur pour le visiteur, et ne doit pas se deviner.
  if (code === 'duplicate_parameter') return json({ message: RECU });
  noter(`Brevo a refusé l’inscription (${reponse.status})`, code);
  if (reponse.status === 400 && code === 'invalid_parameter') throw new Refus(422, 'Cette adresse e-mail n’est pas acceptée. Vérifiez-la.', 'email');
  throw new Refus(503, 'L’inscription n’a pas abouti. Réessayez plus tard.');
}
