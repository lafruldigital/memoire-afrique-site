import { brancher } from './envoi';

interface Resultats { total: number; choix: Record<string, number> }

for (const zone of document.querySelectorAll<HTMLElement>('.vote')) {
  const id = zone.dataset.vote!, cle = `vote:${id}`;
  const form = zone.querySelector('form'), resultat = zone.querySelector<HTMLElement>('.resultat')!, total = zone.querySelector<HTMLElement>('.total')!;

  // Un numéro au hasard, propre à ce vote, évite de compter deux fois le même appareil.
  let garde: { votant: string; choix?: string } = { votant: crypto.randomUUID() };
  try { garde = { ...garde, ...JSON.parse(localStorage.getItem(cle) ?? '{}') }; } catch {}

  const montrer = (r: Resultats, viser = false) => {
    if (form) form.hidden = true;
    resultat.hidden = false;
    total.textContent = r.total ? `${r.total.toLocaleString('fr-FR')} vote${r.total > 1 ? 's' : ''}` : 'Aucun vote pour l’instant.';
    for (const li of resultat.querySelectorAll<HTMLElement>('[data-choix]')) {
      const n = r.choix[li.dataset.choix!] ?? 0, part = r.total ? n / r.total : 0, etoffe = li.querySelector<HTMLElement>('i')!;
      li.classList.toggle('mien', li.dataset.choix === garde.choix);
      li.querySelector('.part')!.textContent = `${Math.round(part * 100)}\u202f%`;
      etoffe.classList.toggle('nul', n === 0);
      etoffe.style.setProperty('--part', '0');
      requestAnimationFrame(() => requestAnimationFrame(() => etoffe.style.setProperty('--part', part.toFixed(4))));
    }
    if (viser) { resultat.tabIndex = -1; resultat.focus({ preventScroll: true }); }
  };

  if (form) {
    brancher<Resultats>(form, {
      adresse: `/api/votes/${id}`,
      donnees: () => ({ choix: form.querySelector<HTMLInputElement>(':checked')?.value ?? '', votant: garde.votant }),
      reussi: (r) => {
        garde.choix = form.querySelector<HTMLInputElement>(':checked')!.value;
        try { localStorage.setItem(cle, JSON.stringify(garde)); } catch {}
        montrer(r, true);
      },
    });
    zone.querySelector('.changer')?.addEventListener('click', () => {
      resultat.hidden = true;
      form.hidden = false;
      const mien = form.querySelector<HTMLInputElement>(`[value="${garde.choix}"]`);
      if (mien) { mien.checked = true; mien.focus(); }
    });
  }
  // Déjà voté sur cet appareil, ou vote terminé : le résultat s'affiche tout de suite.
  if (garde.choix || !('ouvert' in zone.dataset)) {
    fetch(`/api/votes/${id}`).then((r) => (r.ok ? r.json() : Promise.reject())).then((r: Resultats) => montrer(r))
      .catch(() => { if (!form) { resultat.hidden = false; total.textContent = 'Le résultat ne s’affiche pas. Réessayez plus tard.'; } });
  }
}
