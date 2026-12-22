// Bouton « Arrêter les animations » et A8 (fils libres). Présent sur toutes les pages.
const racine = document.documentElement;
const reglage = matchMedia('(prefers-reduced-motion: reduce)');
const boutons = [...document.querySelectorAll<HTMLButtonElement>('[data-calme]')];

export const estCalme = () => racine.classList.contains('calme');

function afficher() {
  for (const b of boutons) {
    b.hidden = reglage.matches; // déjà arrêtées par le téléphone : le bouton ne servirait à rien
    b.textContent = estCalme() ? 'Relancer les animations' : 'Arrêter les animations';
  }
}
for (const b of boutons) {
  b.addEventListener('click', () => {
    const calme = racine.classList.toggle('calme');
    try { localStorage.setItem('animations', calme ? 'non' : 'oui'); } catch {}
    if (calme) document.querySelectorAll('.en-attente').forEach((c) => c.classList.remove('en-attente'));
    racine.classList.remove('a1', 'a1-attend');
    dispatchEvent(new CustomEvent('calme', { detail: calme }));
    afficher();
  });
}
addEventListener('calme', afficher); // l'accueil peut aussi figer le tissu sur un appareil lent
reglage.addEventListener('change', () => { if (reglage.matches) racine.classList.add('calme'); afficher(); });
afficher();

// A8 : le mouvement s'arrête dès que les fils quittent l'écran.
if ('IntersectionObserver' in window) {
  const vus = new IntersectionObserver((liste) => {
    for (const v of liste) v.target.classList.toggle('a-l-ecran', v.isIntersecting);
  });
  document.querySelectorAll('.carreau--bientot, .reste').forEach((e) => vus.observe(e));

  // Dans une bande, les fils passent d'un carreau à l'autre sans se décaler.
  for (const bande of document.querySelectorAll<HTMLElement>('.bande')) {
    const fils = [...bande.querySelectorAll<HTMLElement>('.carreau--bientot, .reste')];
    new ResizeObserver(() => fils.map((e) => e.getBoundingClientRect().top - bande.getBoundingClientRect().top)
      .forEach((haut, i) => fils[i]!.style.setProperty('--decalage', `${-(haut % 240)}px`))).observe(bande);
  }
}
