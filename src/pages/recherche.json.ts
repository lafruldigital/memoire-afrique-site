import type { APIRoute } from 'astro';
import { lireEpisodes, lireSeries, titreAffiche } from '../donnees/episodes';
import type { Fiche } from '../scripts/chercher';

// L'index de la recherche, chargé seulement sur la page Recherche.
export const GET: APIRoute = async () => {
  const series = new Map((await lireSeries()).map((s) => [s.id, s]));
  const fiches: Fiche[] = (await lireEpisodes()).map((e) => {
    const s = series.get(e.data.serie)!, d = e.data;
    return {
      id: e.id, serie: s.id, titre: titreAffiche(d.titre, s), nomSerie: s.data.nom,
      lieux: [...new Set([...d.lieux.map((l) => l.nom), ...d.reperes.flatMap((r) => r.lieu ?? [])])],
      personnes: d.personnes,
      // Un épisode à venir n'a ni résumé ni transcription définitifs.
      texte: d.statut === 'publie' ? `${d.resume} ${e.body ?? ''}`.replace(/\s+/g, ' ').trim() : '',
      debut: d.periode.debut, fin: d.periode.fin, reperes: d.reperes.map((r) => ({ annee: r.annee })),
    };
  });
  return new Response(JSON.stringify(fiches), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
