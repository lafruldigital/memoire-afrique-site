import { AVEC_DEMONSTRATION } from './episodes';
import { lireMedia } from './media';

/** Clé publique de la protection anti-robot. Sur la maquette : la clé d'essai de Cloudflare, qui accepte tout. */
export async function cleTurnstile(): Promise<string | null> {
  return (await lireMedia()).turnstile ?? (AVEC_DEMONSTRATION ? '1x00000000000000000000AA' : null);
}
