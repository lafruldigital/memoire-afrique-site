import type { APIRoute } from 'astro';
import { lireVotes } from '../donnees/votes';

// Lu par le serveur (worker/votes.ts) pour refuser un vote inconnu, fermé ou mal rempli.
export const GET: APIRoute = async () => new Response(JSON.stringify(await lireVotes()), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
