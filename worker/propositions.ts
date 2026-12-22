import { estRobot, freiner, lire, texte, verifierHumain } from './formulaire';
import { json, Refus } from './reponses';

const RECU = 'Merci, votre proposition est bien arrivée.';

export async function proposer(requete: Request, env: Env): Promise<Response> {
  await freiner(env.LIMITE_ENVOI, requete, 'proposition');
  const corps = await lire(requete);
  if (estRobot(corps)) return json({ message: RECU });

  const sujet = texte(corps.sujet, 'sujet', 'Votre sujet', { min: 3, max: 200 });
  const details = texte(corps.details, 'details', 'Votre question', { max: 1500, lignes: true });
  const source = texte(corps.source, 'source', 'La source', { max: 500 });
  await verifierHumain(env, requete, corps.jeton, 'proposition');

  const { success } = await env.BASE.prepare('INSERT INTO propositions (sujet, details, source) VALUES (?, ?, ?)').bind(sujet, details, source).run();
  if (!success) throw new Refus(503, 'Votre proposition n’a pas pu être enregistrée. Réessayez dans un instant.');
  return json({ message: RECU }, 201);
}

/** Chaque nuit : les propositions écartées partent après 30 jours, toutes les autres après un an. */
export async function effacerAnciennes(base: D1Database): Promise<number> {
  const { meta } = await base.prepare(
    `DELETE FROM propositions WHERE recue_le < datetime('now', '-1 year')
      OR (etat = 'ecartee' AND coalesce(modifiee_le, recue_le) < datetime('now', '-30 days'))`,
  ).run();
  return meta.changes;
}
