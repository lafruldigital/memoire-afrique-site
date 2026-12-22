// La règle du temps des cartes à thèmes. À lancer avec : npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GRADUATIONS, REGLE, surRegle } from '../src/donnees/regle.ts';

test('une année plus récente est toujours plus à droite', () => {
  let avant = -1;
  for (let a = -2600; a <= 1950; a += 25) { const p = surRegle(a); assert.ok(p > avant, String(a)); avant = p; }
});
test('la règle va de 0 à 1 et ne déborde jamais', () => {
  assert.equal(surRegle(REGLE[0]![0]), 0);
  assert.equal(surRegle(REGLE.at(-1)![0]), 1);
  assert.equal(surRegle(-9000), 0);
  assert.equal(surRegle(2100), 1);
});
test('les graduations tombent sur la règle', () => { for (const g of GRADUATIONS) assert.ok(g.ou >= 0 && g.ou <= 1); });
