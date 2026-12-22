import { createRemoteJWKSet, jwtVerify } from 'jose';
import { noter } from './reponses';

const cles = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

/** La page de gestion est derrière Cloudflare Access. Sans réglage ou sans preuve valable, c'est non. */
export async function estAutorise(requete: Request, env: Env): Promise<boolean> {
  const equipe = env.ACCES_EQUIPE, public_ = env.ACCES_PUBLIC;
  const jeton = requete.headers.get('Cf-Access-Jwt-Assertion');
  if (!equipe || !public_ || !jeton) return false;
  let jeu = cles.get(equipe);
  if (!jeu) cles.set(equipe, (jeu = createRemoteJWKSet(new URL(`${equipe}/cdn-cgi/access/certs`))));
  try {
    await jwtVerify(jeton, jeu, { issuer: equipe, audience: public_ });
    return true;
  } catch (e) {
    noter('Accès refusé à la gestion', e);
    return false;
  }
}
