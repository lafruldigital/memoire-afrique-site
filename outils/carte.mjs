// Dessine le fond de carte à partir de Natural Earth (domaine public), sans aucune frontière.
// Projection azimutale équivalente de Lambert : les surfaces sont respectées, l'Afrique est au centre.
// À relancer seulement pour changer le cadrage ou la finesse : npm run carte
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { geoAzimuthalEqualArea, geoPath, geoDistance, geoCentroid, geoStream } from 'd3-geo';
import { feature } from 'topojson-client';
import { presimplify, simplify, sphericalTriangleArea } from 'topojson-simplify';
import sharp from 'sharp';
import { CENTRE, ECHELLE, ETENDUE, TAILLE } from '../src/donnees/projection.ts';

const lire = (f) => JSON.parse(readFileSync(`node_modules/world-atlas/${f}.json`, 'utf8'));
const projection = geoAzimuthalEqualArea()
  .rotate([-CENTRE[0], -CENTRE[1]]).scale(ECHELLE).translate([TAILLE / 2, TAILLE / 2])
  .clipAngle(ETENDUE).precision(0.4);

const polygones = (nom, seuil) => {
  const t = simplify(presimplify(lire(nom), sphericalTriangleArea), seuil);
  return feature(t, t.objects.land).features.flatMap((f) =>
    f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates.map((c) => ({ type: 'Polygon', coordinates: c })) : [f.geometry]);
};
const centre = (p) => geoDistance(geoCentroid(p), CENTRE) * 180 / Math.PI;
const surface = (p) => geoPath(projection).area(p);

// Terres lointaines : tracé simple. Afrique, îles de l'océan Indien, Cap-Vert, Caraïbe : tracé fin, petites îles gardées.
const fines = (p) => {
  const [lon, lat] = geoCentroid(p);
  return (lon > -27 && lon < 60 && lat > -36 && lat < 20) || (lon > -86 && lon < -58 && lat > 9 && lat < 27);
};
const hors = (p) => { const [lon, lat] = geoCentroid(p); return lat < -58 || lon > 92; }; // Antarctique, Asie du Sud-Est, Pacifique : hors cadre
const grandes = polygones('land-50m', 1.1e-6).filter((p) => centre(p) < ETENDUE + 25 && surface(p) > 6 && (!hors(p) || surface(p) > 60000));
const petites = polygones('land-10m', 2e-8).filter((p) => fines(p) && surface(p) > 0.25 && surface(p) <= 420);
const continents = grandes.filter((p) => !(fines(p) && surface(p) <= 420));

// Écriture compacte : un dixième d'unité, coordonnées relatives.
function tracer(liste) {
  let d = '';
  for (const g of liste) {
    let anneau = [];
    const fermer = () => {
      const pts = anneau.map(([x, y]) => [Math.round(x * 10), Math.round(y * 10)]).filter((p, i, a) => i === 0 || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
      if (pts.length > 2) d += `M${pts[0][0]} ${pts[0][1]}l` + pts.slice(1).map((p, i) => `${p[0] - pts[i][0]} ${p[1] - pts[i][1]}`).join(' ').replace(/ -/g, '-') + 'z';
      anneau = [];
    };
    geoStream(g, projection.stream({ point: (x, y) => anneau.push([x, y]), lineStart() {}, lineEnd: fermer, polygonStart() {}, polygonEnd() {} }));
  }
  return d;
}
const terres = tracer([...continents, ...petites]);
mkdirSync('src/assets/carte', { recursive: true });

// La terre est une étoffe écrue posée sur le fond sombre, tissée par le même fil que le reste du site.
let fils = '';
let g = 7;
const r = () => ((g = (g * 16807) % 2147483647) / 2147483647);
for (let y = 0; y < 60; y += 6) for (let x = 0; x < 120;) { const l = 7 + r() * 9; fils += `M${x.toFixed(1)} ${(y + 2 + r()).toFixed(1)}h${l.toFixed(1)}`; x += l + 1.6 + r() * 2; }
writeFileSync('src/assets/carte/terres.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${TAILLE} ${TAILLE}">` +
  `<!-- Fond : Natural Earth, domaine public. Projection azimutale équivalente. Aucune frontière. -->` +
  `<defs><pattern id="t" width="120" height="60" patternUnits="userSpaceOnUse" patternTransform="scale(10)"><path d="M0 0h120v60H0z" fill="#EADFCB"/><path d="${fils}" stroke="#F6EFE3" stroke-width="2.6"/></pattern></defs>` +
  `<path transform="scale(.1)" fill="url(#t)" d="${terres}"/></svg>\n`);
console.log(`terres.svg : ${(terres.length / 1024).toFixed(0)} Ko, ${continents.length} grandes terres, ${petites.length} petites îles`);

// Le patron de broderie de la carte en 3D : les terres en blanc sur noir, à deux finesses.
// La région est la même que REGION dans src/scripts/tissu/carte.ts.

const REGION = { x: 0, y: 230, cote: 1500 };
const blanc = readFileSync('src/assets/carte/terres.svg', 'utf8').replace('viewBox="0 0 2000 2000"', `viewBox="${REGION.x} ${REGION.y} ${REGION.cote} ${REGION.cote}" width="2048" height="2048"`).replaceAll('url(#t)', '#fff');
for (const [nom, cote] of [['patron', 1024], ['patron-fin', 2048]]) {
  const { size } = await sharp(Buffer.from(blanc)).resize(cote, cote).flatten({ background: '#000' }).grayscale().webp({ quality: 60, effort: 6 }).toFile(`src/assets/carte/${nom}.webp`);
  console.log(`src/assets/carte/${nom}.webp`, `${(size / 1024).toFixed(1)} Ko`);
}
