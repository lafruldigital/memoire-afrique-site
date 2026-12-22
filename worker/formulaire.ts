import { noter, Refus } from './reponses';

const TAILLE_MAX = 8_000;

/** Lit un envoi du site : même origine, taille limitée, JSON simple. */
export async function lire(requete: Request): Promise<Record<string, unknown>> {
  if (requete.headers.get('Origin') !== new URL(requete.url).origin) throw new Refus(403, 'Cet envoi ne vient pas du site.');
  if (!requete.headers.get('Content-Type')?.startsWith('application/json')) throw new Refus(415, 'Format non accepté.');
  const taille = Number(requete.headers.get('Content-Length') ?? NaN);
  if (!(taille > 0 && taille <= TAILLE_MAX)) throw new Refus(413, 'Votre message est trop long.');
  try {
    const corps: unknown = await requete.json();
    if (corps && typeof corps === 'object' && !Array.isArray(corps)) return corps as Record<string, unknown>;
  } catch { /* même réponse que pour un objet inattendu */ }
  throw new Refus(400, 'Envoi illisible. Rechargez la page et réessayez.');
}

/** Texte nettoyé : sans caractères de contrôle, espaces réduites, longueur limitée. */
export function texte(valeur: unknown, champ: string, nom: string, { min = 0, max, lignes = false }: { min?: number; max: number; lignes?: boolean }): string {
  const brut = typeof valeur === 'string' ? valeur : '';
  const t = brut.normalize('NFC').replace(/\r\n?/g, '\n').replace(lignes ? /[^\P{C}\n]/gu : /\p{C}/gu, ' ').replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  if (t.length < min) throw new Refus(422, t ? `${nom} : écrivez au moins ${min} caractères.` : `${nom} : ce champ est vide.`, champ);
  if (t.length > max) throw new Refus(422, `${nom} : ${max} caractères au plus.`, champ);
  return t;
}

/** Freine les envois répétés. L'adresse IP sert de compteur pendant une minute, elle n'est pas enregistrée. */
export async function freiner(limite: RateLimit, requete: Request, quoi: string): Promise<void> {
  const { success } = await limite.limit({ key: `${quoi}:${requete.headers.get('CF-Connecting-IP') ?? 'local'}` });
  if (!success) throw new Refus(429, 'Trop d’envois en peu de temps. Réessayez dans une minute.');
}

/** Vérifie auprès de Turnstile que l'envoi vient d'une personne. */
export async function verifierHumain(env: Env, requete: Request, jeton: unknown, action: string): Promise<void> {
  if (!env.TURNSTILE_SECRET) { noter('TURNSTILE_SECRET manque'); throw new Refus(503, 'Ce formulaire n’est pas encore ouvert.'); }
  const echec = new Refus(403, 'La vérification anti-robot a échoué. Réessayez.', 'jeton');
  if (typeof jeton !== 'string' || !jeton || jeton.length > 2048) throw echec;
  let resultat: { success?: boolean; action?: string; hostname?: string };
  try {
    const reponse = await fetch(env.TURNSTILE_ADRESSE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: jeton, remoteip: requete.headers.get('CF-Connecting-IP') ?? undefined }),
      signal: AbortSignal.timeout(8_000),
    });
    resultat = await reponse.json();
  } catch (e) {
    noter('Turnstile ne répond pas', e);
    throw new Refus(503, 'La vérification anti-robot ne répond pas. Réessayez dans un instant.');
  }
  if (!resultat.success) throw echec;
  // Les clés d'essai de Cloudflare ne renvoient pas toujours l'action ; une vraie clé, si.
  if (resultat.action && resultat.action !== action) throw echec;
}

/** Champ invisible : seul un robot le remplit. */
export const estRobot = (corps: Record<string, unknown>): boolean => typeof corps.site_web === 'string' && corps.site_web !== '';
