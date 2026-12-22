import type { APIRoute, GetStaticPaths } from 'astro';
import { lireEpisodes, lireSeries, typo, versCarreau } from '../../donnees/episodes';
import { imageAccueil, imageEpisode } from '../../donnees/image-partage';

type Donnees = Parameters<typeof imageEpisode>[0] | null;

export const getStaticPaths = (async () => {
  const series = new Map((await lireSeries()).map((s) => [s.id, s]));
  const publies = (await lireEpisodes()).filter((e) => e.data.statut === 'publie');
  return [
    { params: { nom: 'accueil' }, props: { e: null as Donnees } },
    ...publies.map((e) => {
      const s = series.get(e.data.serie)!, c = versCarreau(e, s);
      return { params: { nom: e.id }, props: { e: { titre: c.titre, serie: s.id, nomSerie: typo(s.data.nom), etiquette: c.etiquette, numero: c.numero, verdict: c.verdict } as Donnees } };
    }),
  ];
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ e: Donnees }> = async ({ props }) =>
  new Response(new Uint8Array(await (props.e ? imageEpisode(props.e) : imageAccueil())), { headers: { 'Content-Type': 'image/jpeg' } });
