// L'entrée du site cache l'accueil un instant : ce qui doit être vu attend que le rideau se lève.
export const rideauFerme = () => document.documentElement.classList.contains('rideau-ferme');
export const rideauLeve = () => new Promise<void>((oui) => (rideauFerme() ? addEventListener('rideau-leve', () => oui(), { once: true }) : oui()));
/** Tant que le sceau tourne, rien d'autre ne se prépare : son mouvement reste fluide, même sur un petit téléphone. */
export const sceauPose = () => new Promise<void>((oui) => (document.documentElement.classList.contains('sceau-tourne') ? addEventListener('sceau-pose', () => oui(), { once: true }) : oui()));
