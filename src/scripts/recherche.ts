import { croise, PERIODES } from '../donnees/periodes';
import { chercher, preparer, type Fiche } from './chercher';

const zone = document.querySelector<HTMLElement>('.recherche');
if (zone) {
  const form = zone.querySelector('form')!;
  const q = zone.querySelector<HTMLInputElement>('#q')!;
  const serie = zone.querySelector<HTMLSelectElement>('#serie')!;
  const periode = zone.querySelector<HTMLSelectElement>('#periode')!;
  const grille = zone.querySelector<HTMLElement>('.grille-carreaux')!;
  const compte = zone.querySelector<HTMLElement>('.compte')!;
  const vide = zone.querySelector<HTMLElement>('.vide')!;
  const carreaux = [...grille.children] as HTMLElement[];
  const parId = new Map(carreaux.map((c) => [c.dataset.id!, c]));
  let base: ReturnType<typeof preparer> = [];
  const tirer = () => q.parentElement!.style.setProperty('--saisie', String(q.value ? Math.min(1, 0.06 + q.value.length / 22) : 0));
  q.addEventListener('input', tirer);
  addEventListener('pageshow', tirer);


  /** A7 : les carreaux glissent vers leur nouvelle place (300 ms). */
  function ranger(ids: string[], glisser: boolean) {
    const avant = new Map(carreaux.filter((c) => !c.hidden).map((c) => [c, c.getBoundingClientRect()]));
    const garde = new Set(ids);
    carreaux.forEach((c) => (c.hidden = !garde.has(c.dataset.id!)));
    grille.append(...ids.map((id) => parId.get(id)!));
    if (!glisser || document.documentElement.classList.contains('calme')) return;
    for (const c of carreaux) {
      if (c.hidden) continue;
      const a = avant.get(c), b = c.getBoundingClientRect();
      if (!a) c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
      else if (a.left !== b.left || a.top !== b.top) c.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    }
  }

  let dernier: string | null = null; // rien n'est encore rangé : une première recherche sans résultat doit s'afficher
  function actualiser(glisser = true) {
    const p = PERIODES.find((x) => x.id === periode.value), s = serie.value;
    const ids = (q.value.trim() ? chercher(base, q.value) : base.map((x) => x.fiche.id)).filter((id) => {
      const f = base.find((x) => x.fiche.id === id)!.fiche;
      return (!s || f.serie === s) && (!p || croise(f, p.debut, p.fin));
    });
    const adresse = new URLSearchParams(Object.entries({ q: q.value.trim(), serie: s, periode: periode.value }).filter(([, v]) => v)).toString();
    if (adresse !== location.search.slice(1)) history.replaceState(null, '', adresse ? `?${adresse}` : location.pathname);
    if (ids.join() === dernier) return;
    dernier = ids.join();
    ranger(ids, glisser);
    compte.textContent = ids.length ? `${ids.length} épisode${ids.length > 1 ? 's' : ''}` : 'Aucun épisode';
    vide.hidden = ids.length > 0;
  }

  const demande = new URLSearchParams(location.search);
  q.value = demande.get('q') ?? '';
  periode.value = PERIODES.some((p) => p.id === demande.get('periode')) ? demande.get('periode')! : '';
  serie.value = [...serie.options].some((o) => o.value === demande.get('serie')) ? demande.get('serie')! : '';

  fetch(zone.dataset.index!)
    .then((r) => (r.ok ? (r.json() as Promise<Fiche[]>) : Promise.reject(new Error(String(r.status)))))
    .then((fiches) => {
      base = preparer(fiches);
      actualiser(false);
      form.addEventListener('input', () => actualiser());
      form.addEventListener('submit', (e) => { e.preventDefault(); actualiser(); q.blur(); });
      form.querySelectorAll<HTMLButtonElement>('[data-exemple]').forEach((b) => b.addEventListener('click', () => { q.value = b.dataset.exemple!; actualiser(); }));
    })
    .catch(() => { compte.textContent = 'La recherche ne répond pas. Vérifiez votre connexion, puis rechargez la page. Voici tous les épisodes.'; });
}
