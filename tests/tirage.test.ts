import { test } from 'node:test';
import assert from 'node:assert/strict';
import { commencerPar, melanger, motDeFin, tirer } from '../src/scripts/tirage.ts';

const questions = [...Array(12)].map((_, i) => ({ id: i, reponse: i < 8 ? 'mythe' : i < 11 ? 'realite' : 'plus-complique' }));

test('le mélange garde toutes les questions', () => {
  assert.deepEqual(melanger(questions).map((q) => q.id).sort((a, b) => a - b), questions.map((q) => q.id));
});
test('une partie a le bon nombre de questions, sans doublon et avec des réponses variées', () => {
  for (let i = 0; i < 300; i++) {
    const p = tirer(questions, 8);
    assert.equal(p.length, 8);
    assert.equal(new Set(p.map((q) => q.id)).size, 8);
    assert.equal(p.filter((q) => q.reponse === 'realite').length, 3);
    assert.equal(p.filter((q) => q.reponse === 'plus-complique').length, 1);
  }
});
test('peu de questions : toutes sont posées', () => {
  assert.equal(tirer(questions.slice(0, 5), 10).length, 5);
});
test('la question déjà affichée ouvre la partie, sans doublon ni changement d’équilibre', () => {
  for (const premiere of questions) {
    const avant = tirer(questions, 8), p = commencerPar(avant, premiere);
    assert.equal(p[0], premiere);
    assert.equal(new Set(p.map((q) => q.id)).size, 8);
    assert.equal(p.filter((q) => q.reponse === 'realite').length, 3);
  }
});
test('un mot de fin pour chaque score', () => {
  for (let s = 0; s <= 10; s++) assert.ok(motDeFin(s, 10).length > 10);
});
