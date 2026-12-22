import { getCollection } from 'astro:content';
import { AVEC_DEMONSTRATION, lireEpisodes, lireSeries, titreAffiche, typo, VERDICTS, versArchive, type Archive } from './episodes';

export const MINIMUM = 5; // le quiz ouvre à partir de cinq questions
export const PARTIE = 10; // questions par partie, au plus

export interface Question {
  id: string; affirmation: string; reponse: keyof typeof VERDICTS; explication: string;
  sources: { titre: string; url: string | null }[];
  episode: { titre: string; adresse: string } | null;
  aValider: boolean;
  /** Le document de l'épisode, montré après la réponse. */
  image: Archive | null;
}

/** Les questions à montrer : validées, et dont l'épisode est publié. Sur la maquette, les brouillons aussi. */
export async function lireQuestions(): Promise<Question[]> {
  const series = new Map((await lireSeries()).map((s) => [s.id, s]));
  const episodes = new Map((await lireEpisodes()).map((e) => [e.id, e]));
  const fichiers = await getCollection('quiz');
  const vraies = fichiers.filter((f) => !f.data.demonstration);
  // La maquette montre les vraies questions s'il y en a, sinon les fictives.
  const choisis = vraies.length || !AVEC_DEMONSTRATION ? vraies : fichiers;
  const vues = new Set<string>();
  const questions: Question[] = [];
  for (const f of choisis) for (const q of f.data.questions) {
    if (vues.has(q.id)) throw new Error(`\n\nQuiz : la question « ${q.id} » est écrite deux fois (src/content/quiz/${f.id}.yaml).\n`);
    vues.add(q.id);
    const e = episodes.get(q.episode), publie = e?.data.statut === 'publie';
    // Une question peut être validée avant la création de son épisode : elle attend, et la construction le signale.
    if (q.valide && !e) console.warn(`Quiz : la question « ${q.id} » attend l’épisode « ${q.episode} » (src/content/episodes/${q.episode}.md).`);
    if (!AVEC_DEMONSTRATION && !(q.valide && publie)) continue;
    questions.push({
      id: q.id, affirmation: `«\u202f${typo(q.affirmation)}\u202f»`, reponse: q.reponse, explication: typo(q.explication),
      sources: q.sources.map((s) => ({ titre: typo(s.titre), url: s.url })),
      episode: e && publie ? { titre: titreAffiche(e.data.titre, series.get(e.data.serie)!), adresse: `/episodes/${e.id}/` } : null,
      aValider: !q.valide,
      image: q.image && e ? versArchive(e) : null,
    });
  }
  return questions;
}

export const quizOuvert = async () => (await lireQuestions()).length >= MINIMUM;
