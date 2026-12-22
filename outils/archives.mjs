// Prépare les images d'archives : recadrage sur le dessin, puis teinte papier pour les gravures en noir.
// Le document n'est ni redessiné ni complété. Usage : node outils/archives.mjs dossier-des-originaux
// Originaux à prendre sur Wikimedia Commons (adresses dans les fiches des épisodes, champ « image › source »).
import sharp from 'sharp';

const dossier = process.argv[2];
if (!dossier) throw new Error('Indiquez le dossier des originaux.');
const ENCRE = [35, 20, 11], PAPIER = [243, 227, 197];

const EPISODES = 'src/content/episodes/images', AUTRES = 'src/content/archives/images';
const archives = [
  { de: 'nouri-2100.jpg', vers: 'nouri-cailliaud.jpg', cadre: { left: 38, top: 66, width: 2034, height: 1205 }, papier: true },
  { de: 'djingareyber-2560.jpg', vers: 'djingareyber-caillie.jpg', cadre: { left: 440, top: 308, width: 1672, height: 704 }, papier: true },
  { de: 'manuscrit.jpg', vers: 'manuscrit-tombouctou.jpg', cadre: null, papier: false },
  { de: 'ortelius.jpg', vers: 'ortelius-1570.jpg', cadre: { left: 142, top: 92, width: 2316, height: 1710 }, papier: false, ou: AUTRES },
  { de: 'meroe-2000.jpg', vers: 'meroe-cailliaud.jpg', cadre: { left: 34, top: 76, width: 1920, height: 1318 }, papier: true, ou: AUTRES },
  { de: 'zimbabwe-1186.jpg', vers: 'zimbabwe-couloir.jpg', cadre: null, papier: false, ou: AUTRES },
  { de: 'tables.jpg', vers: 'tables-tombouctou.jpg', cadre: { left: 40, top: 14, width: 940, height: 640 }, papier: false, ou: AUTRES },
  { de: 'etoiles.jpg', vers: 'manuscrit-etoiles.jpg', cadre: { left: 26, top: 24, width: 948, height: 1256 }, papier: false, ou: AUTRES },
];
for (const a of archives) {
  let image = sharp(`${dossier}/${a.de}`);
  if (a.cadre) image = image.extract(a.cadre);
  if (a.papier) {
    // Le noir devient encre, le blanc devient papier : une droite par couleur, rien d'autre.
    const gris = await image.greyscale().toColourspace('b-w').normalise({ lower: 0.5, upper: 99 }).raw().toBuffer({ resolveWithObject: true });
    const n = gris.info.width * gris.info.height, c = gris.info.channels, rvb = Buffer.alloc(n * 3);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) rvb[i * 3 + k] = ENCRE[k] + ((PAPIER[k] - ENCRE[k]) * gris.data[i * c]) / 255;
    image = sharp(rvb, { raw: { width: gris.info.width, height: gris.info.height, channels: 3 } });
  }
  const { width, height, size } = await image.jpeg({ quality: 86, mozjpeg: true }).toFile(`${a.ou ?? EPISODES}/${a.vers}`);
  console.log(a.vers, width, 'x', height, Math.round(size / 1024), 'Ko');
}
