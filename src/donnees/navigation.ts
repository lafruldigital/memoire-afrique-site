import { lireCartes } from './cartes';
import { quizOuvert } from './quiz';

export interface Page {
  nom: string; href: string; icone: string;
  /** Une phrase courte : à quoi sert la page. */
  dit: string;
  /** Place dans la barre : 1 toujours, 2 sur grand écran seulement. */
  barre?: 1 | 2;
  /** Présente dans la barre du bas, sur téléphone. */
  bas?: true;
  bientot?: boolean;
}
export interface Groupe { nom: string; serie: 'indigo' | 'terre' | 'or'; pages: Page[] }

/** Toutes les pages du site, rangées. Le menu, la barre et le pied de page lisent cette liste. */
export async function lireNavigation(): Promise<Groupe[]> {
  return [
    { nom: 'Explorer', serie: 'indigo', pages: [
      { nom: 'La Toile', href: '/', icone: 'toile', dit: 'Tous les épisodes, tissés ensemble', barre: 1, bas: true },
      { nom: 'Séries', href: '/series/', icone: 'series', dit: 'Les épisodes rangés par série', barre: 1, bas: true },
      { nom: 'Frise', href: '/frise/', icone: 'frise', dit: 'Quand\u202f? Les épisodes dans le temps', barre: 1, bas: true },
      { nom: 'Carte', href: '/carte/', icone: 'carte', dit: (await lireCartes()).length ? 'Les royaumes, les écritures, les routes' : 'Où\u202f? Les épisodes sur la carte', barre: 1, bas: true },
      { nom: 'Recherche', href: '/recherche/', icone: 'recherche', dit: 'Un mot, un lieu, une personne' },
    ] },
    { nom: 'Participer', serie: 'terre', pages: [
      { nom: 'Quiz', href: '/quiz/', icone: 'quiz', dit: 'Mythe ou réalité\u202f? Testez-vous', barre: 1, bientot: !(await quizOuvert()) },
      { nom: 'Proposer un sujet', href: '/proposez-un-sujet/', icone: 'proposer', dit: 'Et voter pour un prochain épisode', barre: 1 },
      { nom: 'La lettre', href: '/lettre/', icone: 'lettre', dit: 'Un récit par semaine, par e-mail' },
    ] },
    { nom: 'Le média', serie: 'or', pages: [
      { nom: 'Sources', href: '/sources/', icone: 'sources', dit: 'Comment chaque fait est vérifié', barre: 2 },
      { nom: 'À propos', href: '/a-propos/', icone: 'apropos', dit: 'Le projet, et nous écrire', barre: 2 },
      { nom: 'Partenariats', href: '/partenariats/', icone: 'partenariats', dit: 'Travailler avec le média' },
      { nom: 'Mentions légales', href: '/mentions-legales/', icone: 'mentions', dit: 'Éditeur et données personnelles' },
    ] },
  ];
}
/** La page ouverte. Un épisode fait partie de la Toile. */
export const estIci = (p: Page, chemin: string) => (p.href === '/' ? chemin === '/' || chemin.startsWith('/episodes/') : chemin.startsWith(p.href));
