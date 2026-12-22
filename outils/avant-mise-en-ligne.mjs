// Dernier contrôle avant la mise en ligne : npm run pret (après npm run build).
// Il lit le site construit et s'arrête s'il reste un texte à compléter ou une trace de la maquette.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const DOSSIER = process.argv[2] ?? 'dist';
if (!existsSync(DOSSIER)) { console.error(`Le dossier ${DOSSIER} manque : lancez d’abord « npm run build ».`); process.exit(1); }

const REGLES = [
  ['[À COMPLÉTER]', 'il reste un texte à compléter (src/content/media/media.yaml ou la page elle-même)'],
  ['Texte de démonstration', 'il reste un texte de démonstration'],
  ['Maquette :', 'il reste une mention de la maquette'],
  ['adresse-a-completer.example', 'l’adresse du site n’est pas indiquée (variable ADRESSE_DU_SITE)'],
  ['/episodes/demonstration/', 'l’épisode de démonstration est encore présent'],
];
const pages = readdirSync(DOSSIER, { recursive: true }).filter((f) => /\.(html|json|xml|txt)$/.test(f)).sort();
const trouves = REGLES.map(([motif, message]) => [message, pages.filter((p) => readFileSync(join(DOSSIER, p), 'utf8').includes(motif))]).filter(([, ou]) => ou.length);
const liens = new Map();
for (const p of pages.filter((x) => x.endsWith('.html'))) {
  for (const [, href] of readFileSync(join(DOSSIER, p), 'utf8').matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
    const cible = href.endsWith('/') ? join(DOSSIER, href, 'index.html') : join(DOSSIER, href);
    if (!existsSync(cible)) liens.set(href, [...(liens.get(href) ?? []), p]);
  }
}
for (const [message, ou] of trouves) console.log(`• ${message} :\n    ${ou.length > 4 ? `${ou.length} pages, dont ${ou.slice(0, 3).join(', ')}` : ou.join(', ')}`);
for (const [href, ou] of liens) console.log(`• lien sans page : ${href} (${ou.length} page${ou.length > 1 ? 's' : ''})`);
if (trouves.length || liens.size) { console.log('\nLe site n’est pas prêt à être mis en ligne.'); process.exit(1); }
console.log('Rien à compléter : le site peut être mis en ligne après votre accord.');
