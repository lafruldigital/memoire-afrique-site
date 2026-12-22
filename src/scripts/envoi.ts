import { refuser } from './boutons';

// Envoi des formulaires : vérification anti-robot, messages près des champs, état annoncé.
interface Turnstile { render(el: HTMLElement, o: Record<string, unknown>): string; reset(id: string): void }
declare global { interface Window { turnstile?: Turnstile } }

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let charge: Promise<Turnstile> | undefined;

/** Rien n'est demandé à Cloudflare Turnstile avant que la personne touche au formulaire. */
function charger(): Promise<Turnstile> {
  return (charge ??= new Promise<Turnstile>((oui, non) => {
    if (window.turnstile) return oui(window.turnstile);
    const s = document.createElement('script');
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => (window.turnstile ? oui(window.turnstile) : non(new Error('absent')));
    s.onerror = () => { charge = undefined; s.remove(); non(new Error('bloqué')); };
    document.head.append(s);
  }));
}

const ANTI_ROBOT = 'La vérification anti-robot n’a pas pu se charger. Vérifiez votre connexion ou votre bloqueur de publicités, puis réessayez.';

/** Branche un formulaire. « envoyer » reçoit le jeton et renvoie la réponse du serveur. */
export function brancher<T>(form: HTMLFormElement, options: { adresse: string; donnees: () => Record<string, unknown>; reussi: (r: T) => void }) {
  const zone = form.querySelector<HTMLElement>('.verification')!;
  const etat = form.querySelector<HTMLElement>('.etat')!;
  const bouton = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
  let widget: string | undefined, jeton: string | undefined, attente: ((j: string) => void) | undefined, refus: ((e: Error) => void) | undefined;

  const preparer = async () => {
    const t = await charger();
    widget ??= t.render(zone, {
      sitekey: zone.dataset.cle, action: zone.dataset.action, theme: zone.dataset.theme, language: 'fr', size: 'flexible', appearance: 'interaction-only',
      callback: (j: string) => { jeton = j; attente?.(j); },
      'expired-callback': () => { jeton = undefined; },
      'error-callback': () => { jeton = undefined; refus?.(new Error('refusé')); return true; },
    });
  };
  const obtenir = async (): Promise<string> => {
    await preparer();
    if (jeton) return jeton;
    return new Promise((oui, non) => {
      attente = oui;
      refus = non;
      setTimeout(() => non(new Error('trop long')), 60_000);
    });
  };
  const commencer = () => { preparer().catch(() => {}); };
  form.addEventListener('focusin', commencer, { once: true });
  form.addEventListener('pointerdown', commencer, { once: true });

  const dire = (texte: string, erreur = false) => { if (erreur) refuser(bouton); etat.textContent = texte; etat.classList.toggle('etat--erreur', erreur); };
  const signaler = (champ: string, texte: string) => {
    const el = form.querySelector<HTMLElement>(`[name="${champ}"]`), message = form.querySelector<HTMLElement>(`[data-erreur="${champ}"]`);
    if (!el || !message) return dire(texte, true);
    refuser(bouton);
    message.textContent = texte;
    el.setAttribute('aria-invalid', 'true');
    el.focus();
  };
  const effacer = () => {
    dire('');
    form.querySelectorAll('[aria-invalid]').forEach((e) => e.removeAttribute('aria-invalid'));
    form.querySelectorAll('[data-erreur]').forEach((e) => (e.textContent = ''));
  };

  let occupe = false;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (occupe) return;
    effacer();
    for (const el of form.querySelectorAll<HTMLInputElement>('[required]')) {
      if (!el.checkValidity()) return signaler(el.name, el.dataset.vide ?? 'Ce champ est à remplir.');
    }
    occupe = true;
    bouton.setAttribute('aria-disabled', 'true');
    dire('Envoi en cours…');
    try {
      const j = await obtenir();
      const piege = form.querySelector<HTMLInputElement>('[name=site_web]')!.value;
      const reponse = await fetch(options.adresse, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...options.donnees(), site_web: piege, jeton: j }) });
      const corps = await reponse.json().catch(() => ({}));
      if (reponse.ok) { dire(''); options.reussi(corps as T); }
      else if (corps.champ && corps.champ !== 'jeton') { dire(''); signaler(corps.champ, corps.message); }
      else dire(corps.message ?? 'Le site ne répond pas. Réessayez dans un instant.', true);
      // Un jeton ne sert qu'une fois ; une erreur de saisie (422) ne le consomme pas.
      if (reponse.status !== 422 && widget) { jeton = undefined; window.turnstile?.reset(widget); }
    } catch (erreur) {
      dire(erreur instanceof TypeError ? 'Le site ne répond pas. Vérifiez votre connexion, puis réessayez.' : ANTI_ROBOT, true);
    } finally {
      occupe = false;
      bouton.removeAttribute('aria-disabled');
    }
  });
}
