import type { APIRoute } from 'astro';
import { icone } from '../donnees/image-partage';

export const GET: APIRoute = async () => new Response(new Uint8Array(await icone(180)), { headers: { 'Content-Type': 'image/png' } });
