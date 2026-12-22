import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aplatir, chercher, lireDate, preparer, type Fiche } from '../src/scripts/chercher.ts';

const f = (id: string, x: Partial<Fiche>): Fiche => ({ id, serie: 's', titre: id, nomSerie: 'Série', lieux: [], personnes: [], texte: '', debut: 1, fin: 1, reperes: [], ...x });
const base = preparer([
  f('mali', { titre: 'L’Empire du Mali', nomSerie: 'Empires oubliés', lieux: ['Kirina', 'Tombouctou', 'Le Caire'], personnes: ['Soundiata Keïta'], debut: 1235, fin: 1600 }),
  f('kouch', { titre: 'Le royaume de Kouch', nomSerie: 'Empires oubliés', lieux: ['Kerma', 'Napata', 'Méroé'], debut: -2500, fin: 400 }),
  f('ecriture', { titre: '« L’Afrique n’avait pas d’écriture »', nomSerie: 'Mythe ou réalité ?', lieux: ['Aksoum', 'Tombouctou'], personnes: ['Mɔmɔlu'], texte: 'Des manuscrits', debut: -3150, fin: 1896, reperes: [{ annee: -3150 }, { annee: 350 }, { annee: 1200 }, { annee: 1896 }] }),
]);
const c = (q: string) => chercher(base, q).sort();

test('accents, majuscules, apostrophes et lettres africaines sont indifférents', () => {
  assert.equal(aplatir('L’Écriture Mɔmɔlu, Ŋ'), 'l ecriture momolu n');
  assert.deepEqual(c('meroe'), ['kouch']);
  assert.deepEqual(c('MOMOLU'), ['ecriture']);
  assert.deepEqual(c("l'empire du mali"), ['mali']);
});
test('mot, lieu et personne', () => {
  assert.deepEqual(c('Tombouctou'), ['ecriture', 'mali']);
  assert.deepEqual(c('soundiata'), ['mali']);
  assert.deepEqual(c('manuscrit'), ['ecriture']);
  assert.deepEqual(c('tombouctou manuscrits'), ['ecriture']);
});
test('début de mot et faute de frappe', () => {
  assert.deepEqual(c('tomb'), ['ecriture', 'mali']);
  assert.deepEqual(c('Tombouctu'), ['ecriture', 'mali']);
  assert.deepEqual(c('Kouche'), ['kouch']);
  assert.deepEqual(c('zimbabwe'), []);
});
test('le titre passe avant le texte', () => {
  assert.equal(chercher(base, 'mali')[0], 'mali');
});
test('siècles', () => {
  assert.deepEqual(lireDate('XIVe siècle').quand, { debut: 1301, fin: 1400, marge: 0 });
  assert.deepEqual(lireDate('4e siècle').quand, { debut: 301, fin: 400, marge: 0 });
  assert.deepEqual(lireDate('IIIe siècle avant notre ère').quand, { debut: -300, fin: -201, marge: 0 });
  assert.deepEqual(c('XIVe siècle'), ['mali']);
  assert.deepEqual(c('IVᵉ siècle'), ['ecriture', 'kouch']);
  assert.deepEqual(c('3e siècle av. J.-C.'), ['kouch']);
});
test('années, seules ou avec un mot', () => {
  assert.deepEqual(c('1300'), ['ecriture', 'mali']);
  assert.deepEqual(c('1400'), ['mali']);
  assert.deepEqual(c('en 2000 avant notre ère'), ['kouch']);
  assert.deepEqual(c('avant notre ère'), ['ecriture', 'kouch']);
  assert.deepEqual(c('Tombouctou 1400'), ['mali']);
});
