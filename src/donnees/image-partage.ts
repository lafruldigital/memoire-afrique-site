// Images de partage (WhatsApp, Facebook…), dessinées à la construction avec les motifs et les polices du site.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import satori from 'satori';
import sharp, { type OverlayOptions, type Sharp } from 'sharp';

const L = 1200, H = 630;
const COULEURS = { encre: '#563D2D', coton: '#F8F0E1', or: '#F0B94E', terre: '#A4482B' };
const BANDES: Record<string, string> = { 'empires-oublies': '#32466B', 'mythe-ou-realite': '#A4482B' };

const lire = (...c: string[]) => readFileSync(join(process.cwd(), ...c));
const police = (paquet: string, fichier: string) => lire('node_modules/@fontsource', paquet, 'files', fichier);
let polices: Parameters<typeof satori>[1]['fonts'] | undefined;
const charger = () => (polices ??= [
  { name: 'Lora', data: police('lora', 'lora-latin-600-normal.woff'), weight: 600 },
  { name: 'Lora ext', data: police('lora', 'lora-latin-ext-600-normal.woff'), weight: 600 },
  { name: 'Source Sans', data: police('source-sans-3', 'source-sans-3-latin-400-normal.woff'), weight: 400 },
  { name: 'Source Sans ext', data: police('source-sans-3', 'source-sans-3-latin-ext-400-normal.woff'), weight: 400 },
]);

const motifs = import.meta.glob<string>('../assets/motifs/provisoires/*.svg', { eager: true, query: '?raw', import: 'default' });
const textures = import.meta.glob<string>('../assets/textures/provisoires/{trame,couture-horizontale}.svg', { eager: true, query: '?raw', import: 'default' });
const trouver = (l: Record<string, string>, nom: string) => l[Object.keys(l).find((k) => k.endsWith(`/${nom}.svg`))!]!;

/** Un dessin du site, répété sur toute la largeur demandée. */
async function bande(svg: string, largeur: number, hauteur: number): Promise<Buffer> {
  const motif = await sharp(Buffer.from(svg), { density: 200 }).resize({ height: hauteur }).png().toBuffer();
  return sharp({ create: { width: largeur, height: hauteur, channels: 4, background: '#0000' } }).composite([{ input: motif, tile: true, gravity: 'northwest' }]).png().toBuffer();
}

type Noeud = { type: string; props: Record<string, unknown> };
const boite = (style: Record<string, unknown>, ...children: (Noeud | string)[]): Noeud => ({ type: 'div', props: { style: { display: 'flex', ...style }, children } });
const TITRES = 'Lora, Lora ext', TEXTE = 'Source Sans, Source Sans ext';

async function texte(contenu: Noeud): Promise<Buffer> {
  return Buffer.from(await satori(contenu as unknown as Parameters<typeof satori>[0], { width: L, height: H, fonts: charger() }));
}
const sceau = () => sharp(lire('public/sceau.svg'), { density: 200 }).resize(118).png().toBuffer();
const finir = async (fond: Sharp, couches: OverlayOptions[]) => fond.composite(couches).flatten({ background: COULEURS.encre }).jpeg({ quality: 84, mozjpeg: true }).toBuffer();

/** Le carreau d'un épisode. Pour une idée reçue, le verdict est toujours visible : l'image seule ne doit pas répandre le mythe. */
export async function imageEpisode(e: { titre: string; serie: string; nomSerie: string; etiquette: string; numero: number; verdict: string | null }): Promise<Buffer> {
  const noms = Object.keys(motifs).filter((k) => k.includes(`/${e.serie}-`)).sort();
  const couture = trouver(textures, 'couture-horizontale');
  const taille = e.titre.length > 64 ? 54 : e.titre.length > 32 ? 66 : 92;
  const calque = boite({ width: '100%', height: '100%', flexDirection: 'column', padding: '222px 64px 0', color: COULEURS.coton },
    boite({ fontFamily: TEXTE, fontSize: 34 }, `${e.nomSerie} · ${e.etiquette}`),
    boite({ fontFamily: TITRES, fontSize: taille, lineHeight: 1.08, marginTop: 8, maxWidth: 1060 }, e.titre),
    ...(e.verdict ? [boite({ position: 'absolute', left: 64, bottom: 48, padding: '10px 26px 14px', background: COULEURS.coton, color: COULEURS.terre, border: `5px solid ${COULEURS.terre}`, fontFamily: TITRES, fontSize: 40, transform: 'rotate(-1.5deg)' }, `Verdict : ${e.verdict}`)] : []),
    boite({ position: 'absolute', right: 206, bottom: 82, fontFamily: TITRES, fontSize: 36 }, 'Mémoire d’Afrique'));
  return finir(sharp({ create: { width: L, height: H, channels: 4, background: BANDES[e.serie] ?? COULEURS.encre } }), [
    { input: await bande(trouver(textures, 'trame'), L, H / 3 | 0), tile: true, gravity: 'northwest' },
    { input: await bande(motifs[noms[(e.numero + noms.length - 1) % noms.length]!]!, L, 190), left: 0, top: 0 },
    { input: await bande(couture, L, 16), left: 0, top: 194 },
    { input: await bande(couture, L, 16), left: 0, top: H - 20 },
    { input: await texte(calque), left: 0, top: 0 },
    { input: await sceau(), left: L - 182, top: H - 166 },
  ]);
}

/** L'image de toutes les autres pages : deux bandes de la Toile. */
export async function imageAccueil(): Promise<Buffer> {
  const moitie = async (serie: string) => sharp({ create: { width: 592, height: 250, channels: 4, background: BANDES[serie]! } })
    .composite([{ input: await bande(trouver(motifs, `${serie}-1`), 592, 250) }]).png().toBuffer();
  const calque = boite({ width: '100%', height: '100%', flexDirection: 'column', padding: '312px 64px 0', color: COULEURS.coton },
    boite({ fontFamily: TITRES, fontSize: 104, lineHeight: 1 }, 'Mémoire d’Afrique'),
    boite({ fontFamily: TEXTE, fontSize: 38, lineHeight: 1.3, marginTop: 18, maxWidth: 860 }, 'L’histoire de l’Afrique, de ses îles et de ses diasporas, en vidéos courtes, sources à l’appui.'));
  return finir(sharp({ create: { width: L, height: H, channels: 4, background: COULEURS.encre } }), [
    { input: await moitie('empires-oublies'), left: 0, top: 0 }, { input: await moitie('mythe-ou-realite'), left: 608, top: 0 },
    { input: await bande(trouver(textures, 'couture-horizontale'), L, 16), left: 0, top: 256 },
    { input: await texte(calque), left: 0, top: 0 },
    { input: await sceau(), left: L - 182, top: H - 166 },
  ]);
}

/** Icône pour l'écran d'accueil des téléphones : le sceau, avec une marge. */
export async function icone(cote: number): Promise<Buffer> {
  const dessin = await sharp(lire('public/sceau.svg'), { density: 300 }).resize(Math.round(cote * 0.86)).png().toBuffer();
  return sharp({ create: { width: cote, height: cote, channels: 3, background: COULEURS.encre } }).composite([{ input: dessin }]).png().toBuffer();
}
