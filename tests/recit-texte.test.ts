import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compterMots, controler, decouper, echelle, habiller, minutes, ranger, type SourceRecit } from '../src/donnees/recit-texte.ts';

const source = (n: number, url: string | null = 'https://example.org/' + n): SourceRecit => ({ titre: `Source ${n}`, auteur: null, annee: null, url, appuie: null });
const BON = '<h2>Un</h2><p>Un fait en 1324 [1].</p><h2 id="deux">Deux</h2><p>Au XIVe siècle [1, 2], un autre [débattu].</p>';
const FICHES = [{ titre: 'Un', images: 0 }, { titre: 'Deux', images: 0 }];

test('les chapitres suivent les titres', () => {
  const { avant, chapitres } = decouper('<p>Avant</p><h2 id="a">L’or</h2><p>x</p><h2>Le sel</h2><p>y</p>');
  assert.equal(avant, '<p>Avant</p>');
  assert.deepEqual(chapitres.map((c) => c.titre), ['L’or', 'Le sel']);
});

test('un récit complet ne donne aucun message', () => assert.deepEqual(controler(BON, FICHES, [source(1), source(2)]), []));

const attendu = (nom: string, html: string, motif: RegExp, sources = [source(1), source(2)], fiches = FICHES) => test(nom, () => {
  const m = controler(html, fiches, sources);
  assert.ok(m.some((x) => motif.test(x)), `attendu ${motif}, reçu : ${JSON.stringify(m)}`);
});
attendu('un renvoi sans source bloque', BON.replace('[1].', '[9].'), /\[9\] ne correspond à aucune source/);
attendu('une source sans lien bloque', BON, /source 2.*n’a pas de lien/, [source(1), source(2, null)]);
attendu('une source jamais citée bloque', BON, /source 3.*n’est citée nulle part/, [source(1), source(2), source(3)]);
attendu('une date sans renvoi bloque', BON.replace(' [1].', '. [débattu]'), /date sans renvoi/);
attendu('un siècle sans renvoi bloque', BON.replace(' [1, 2]', ''), /date sans renvoi/);
attendu('un texte factice bloque', BON.replace('Un fait', 'Texte factice'), /texte factice/);
attendu('une marque inconnue bloque', BON.replace('[débattu]', '[debatu]'), /n’est pas une marque connue/);
attendu('un chapitre sans fiche bloque', BON, /chapitre 2.*période et ses lieux/, undefined, [FICHES[0]!]);
attendu('une fiche sans chapitre bloque', BON, /« Trois » est décrit/, undefined, [...FICHES, { titre: 'Trois', images: 0 }]);
attendu('une image absente bloque', `${BON}<p>[image 1]</p>`, /\[image 1\] n’existe pas/);
attendu('un récit sans chapitre bloque', '<p>Texte</p>', /pas de chapitre/);

test('les renvois et les mentions deviennent des liens et des boutons', () => {
  const r = habiller('<p>Un fait [1, 2]. Un autre [débattu : deux "dates" existent].</p>', 3, [source(1), source(2)], 0);
  const html = r.morceaux[0]!.genre === 'texte' ? r.morceaux[0]!.html : '';
  assert.match(html, /<span class="insecable">fait<sup class="appel"><a id="c3-r1" href="#source-1"/);
  assert.match(html, /<\/sup>\.<\/span> Un autre/);
  assert.match(html, /href="#source-2"/);
  assert.match(html, /<button[^>]+data-degre="debattu" data-dit="deux &quot;dates&quot; existent">débattu<\/button>/);
  assert.deepEqual(r.appels.map((a) => a.id), ['c3-r1', 'c3-r2']);
});

test('les images prennent leur place, les autres viennent à la fin', () => {
  const r = habiller('<p>a</p>\n<p>[image 2]</p>\n<p>b</p>', 1, [], 2);
  assert.deepEqual(r.morceaux.map((m) => (m.genre === 'image' ? m.rang : 'texte')), ['texte', 2, 'texte', 1]);
});

test('les marques ne comptent pas dans le temps de lecture', () => {
  assert.equal(compterMots('<p>Trois mots seulement [1] [débattu : une longue explication].</p>\n<p>[image 1]</p>'), 3);
  assert.equal(minutes(10), 1);
  assert.equal(minutes(1500), 8);
});

test('la frise garde les dates dans l’ordre, avant et après notre ère', () => {
  for (const [d, f] of [[1235, 1600], [-2500, 350], [1324, 1325], [100, 460]] as const) {
    const e = echelle(d, f);
    assert.ok(e.ou(d) > 0 && e.ou(f) < 1 && e.ou(d) < e.ou(f));
    assert.ok(e.graduations.length >= 2 && e.graduations.length <= 6, `${d} ${f} : ${e.graduations.length}`);
  }
  assert.ok(echelle(-2500, 350).graduations.some((g) => g.nom === '−2000'));
});

test('deux périodes qui se croisent prennent deux lignes', () => assert.deepEqual(ranger([{ debut: 0, fin: 10 }, { debut: 5, fin: 20 }, { debut: 12, fin: 30 }]), [0, 1, 0]));
