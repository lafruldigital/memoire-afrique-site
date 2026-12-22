// De bout en bout, sur le vrai moteur de Cloudflare en local : npm run test:serveur
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { demarrerFaux } from './faux-services.ts';

const SITE = '.wrangler/essai', PORT = 8791, ICI = `http://localhost:${PORT}`;
const base = mkdtempSync(join(tmpdir(), 'memoire-'));
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1', NO_COLOR: '1' };
let faux: Awaited<ReturnType<typeof demarrerFaux>>, serveur: ChildProcess, journal = '', ip = 0;

const d1 = (...a: string[]) => execFileSync('npx', ['wrangler', 'd1', ...a, '--local', '--persist-to', base], { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
/** Chaque envoi vient d'une adresse différente, sauf quand on teste le frein. */
const poster = (chemin: string, corps: unknown, tetes: Record<string, string> = {}) => fetch(ICI + chemin, {
  method: 'POST', body: typeof corps === 'string' ? corps : JSON.stringify(corps), redirect: 'manual',
  headers: { 'Content-Type': 'application/json', Origin: ICI, 'CF-Connecting-IP': `10.0.${ip >> 8}.${ip++ & 255}`, ...tetes },
});
const lettre = (x = {}, t?: Record<string, string>) => poster('/api/lettre', { email: 'nouveau@exemple.fr', accord: true, jeton: 'bon:lettre', ...x }, t);
const proposition = (x = {}) => poster('/api/propositions', { sujet: 'La reine Amina', jeton: 'bon:proposition', ...x });
const vote = (x = {}, id = 'demonstration') => poster(`/api/votes/${id}`, { choix: 'sujet-a', votant: crypto.randomUUID(), jeton: 'bon:vote', ...x });
const gestion = async (chemin = '/gestion/', o: RequestInit = {}, jeton?: string | null) => fetch(ICI + chemin, { redirect: 'manual', ...o, headers: { ...(jeton === null ? {} : { 'Cf-Access-Jwt-Assertion': jeton ?? await faux.jeton() }), ...o.headers } });

before(async () => {
  faux = await demarrerFaux();
  const votes = JSON.parse(readFileSync(`${SITE}/votes.json`, 'utf8')).filter((v: { id: string }) => v.id === 'demonstration');
  const choix = [{ id: 'x', titre: 'X' }, { id: 'y', titre: 'Y' }];
  writeFileSync(`${SITE}/votes.json`, JSON.stringify([...votes, { id: 'termine', question: 'Fini ?', ouverture: '2026-01-01', fermeture: '2026-01-02', choix }, { id: 'futur', question: 'Plus tard ?', ouverture: '2099-01-01', fermeture: '2099-01-02', choix }]));
  d1('migrations', 'apply', 'BASE');
  d1('execute', 'BASE', '--command', `INSERT INTO propositions (sujet, etat, recue_le, modifiee_le) VALUES
    ('Ancienne de deux ans', 'retenue', datetime('now','-2 years'), NULL), ('Écartée il y a deux mois', 'ecartee', datetime('now','-3 months'), datetime('now','-2 months')),
    ('Écartée hier', 'ecartee', datetime('now','-3 months'), datetime('now','-1 day')), ('Récente à garder', 'nouvelle', datetime('now','-1 month'), NULL)`);
  serveur = spawn('npx', ['wrangler', 'dev', '--port', String(PORT), '--assets', SITE, '--persist-to', base, '--show-interactive-dev-session=false',
    ...Object.entries({ TURNSTILE_ADRESSE: `${faux.adresse}/siteverify`, TURNSTILE_SECRET: 'secret-essai', BREVO_ADRESSE: `${faux.adresse}/brevo`, BREVO_CLE: 'cle-essai', BREVO_LISTE: '7', BREVO_MODELE: '3', ACCES_EQUIPE: faux.adresse, ACCES_PUBLIC: 'gestion-essai' }).flatMap(([k, v]) => ['--var', `${k}:${v}`])],
  { env, detached: true });
  serveur.stdout!.on('data', (d) => (journal += d));
  serveur.stderr!.on('data', (d) => (journal += d));
  for (let i = 0; ; i++) {
    if (await fetch(ICI).then((r) => r.ok, () => false)) break;
    if (i > 120) throw new Error(`Le serveur ne démarre pas :\n${journal}`);
    await new Promise((r) => setTimeout(r, 250));
  }
});
after(() => {
  try { process.kill(-serveur.pid!); } catch {}
  faux.arreter();
  rmSync(base, { recursive: true, force: true });
});

test('le site : pages, adresse inconnue, API inconnue', async () => {
  assert.match(await (await fetch(`${ICI}/proposez-un-sujet/`)).text(), /Votre proposition/);
  const perdue = await fetch(`${ICI}/n-existe-pas/`);
  assert.equal(perdue.status, 404);
  assert.match(await perdue.text(), /Page introuvable/);
  assert.equal((await fetch(`${ICI}/api/inconnu`)).status, 404);
  assert.equal((await fetch(`${ICI}/api/lettre`)).status, 404);
});

test('sécurité : en-têtes présents, scripts limités à ceux du site', async () => {
  for (const chemin of ['/', '/quiz/', '/episodes/demonstration/', '/n-existe-pas/']) {
    const r = await fetch(ICI + chemin), csp = r.headers.get('Content-Security-Policy') ?? '', page = await r.text();
    assert.match(csp, /default-src 'none'/, chemin);
    assert.doesNotMatch(csp.match(/script-src[^;]*/)![0], /unsafe/, chemin);
    assert.equal(r.headers.get('X-Content-Type-Options'), 'nosniff', chemin);
    assert.match(r.headers.get('Strict-Transport-Security') ?? '', /max-age=\d{8}/, chemin);
    for (const [, attributs, code] of page.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
      if (!code || /src=|json/.test(attributs!)) continue;
      assert.ok(csp.includes(createHash('sha256').update(code).digest('base64')), `${chemin} : un script de la page serait bloqué`);
    }
    assert.doesNotMatch(page, /<[^>]+\son[a-z]+="/, `${chemin} : une action écrite dans une balise serait bloquée`);
  }
  assert.equal((await fetch(`${ICI}/_headers`)).status, 404);
  assert.match((await fetch(`${ICI}/polices/ojuju-latin-700-normal.woff2`)).headers.get('Cache-Control') ?? '', /max-age=31536000/);
});

test('lettre : demande de confirmation envoyée à Brevo, rien d’autre', async () => {
  const r = await lettre({ email: ' Nouveau@exemple.fr ' });
  assert.equal(r.status, 200);
  assert.match((await r.json()).message, /confirmez votre adresse/);
  assert.deepEqual(faux.brevo.at(-1), { cle: 'cle-essai', corps: { email: 'Nouveau@exemple.fr', includeListIds: [7], templateId: 3, redirectionUrl: `${ICI}/lettre/confirmee/` } });
});
test('lettre : une adresse déjà inscrite reçoit la même réponse', async () => {
  const [a, b] = [await lettre(), await lettre({ email: 'deja@exemple.fr' })];
  assert.equal(a.status, b.status);
  assert.deepEqual(await a.json(), await b.json());
});
test('lettre : refus clairs, sans appeler Brevo', async () => {
  const avant = faux.brevo.length;
  for (const [x, champ] of [[{ email: 'pas-une-adresse' }, 'email'], [{ email: '' }, 'email'], [{ accord: false }, 'accord'], [{ accord: 'oui' }, 'accord']] as const) {
    const r = await lettre(x);
    assert.equal(r.status, 422);
    assert.equal((await r.json()).champ, champ);
  }
  assert.equal((await lettre({ jeton: 'mauvais' })).status, 403);
  assert.equal((await lettre({ jeton: 'bon:vote' })).status, 403, 'jeton d’un autre formulaire');
  assert.equal((await lettre({ jeton: undefined })).status, 403);
  assert.equal((await lettre({ jeton: 'panne' })).status, 503);
  assert.equal(faux.brevo.length, avant);
});
test('lettre : Brevo refuse ou tombe en panne', async () => {
  assert.equal((await lettre({ email: 'refuse@exemple.fr' })).status, 422);
  const r = await lettre({ email: 'panne@exemple.fr' });
  assert.equal(r.status, 503);
  assert.doesNotMatch(journal, /panne@exemple\.fr/, 'aucune adresse dans le journal');
});

test('protections : origine, format, taille, robot, fréquence', async () => {
  assert.equal((await lettre({}, { Origin: 'https://ailleurs.example' })).status, 403);
  assert.equal((await poster('/api/lettre', 'email=a', { 'Content-Type': 'application/x-www-form-urlencoded' })).status, 415);
  assert.equal((await poster('/api/propositions', '{"sujet":')).status, 400);
  assert.equal((await proposition({ details: 'a'.repeat(9000) })).status, 413);
  const avant = faux.brevo.length;
  assert.equal((await lettre({ site_web: 'https://robot.example' })).status, 200);
  assert.equal(faux.brevo.length, avant, 'le robot croit avoir réussi');
  const statuts = [];
  for (let i = 0; i < 10; i++) statuts.push((await lettre({ email: '' }, { 'CF-Connecting-IP': '10.9.9.9' })).status);
  assert.ok(statuts.includes(429), `frein après plusieurs envois : ${statuts}`);
});

test('propositions : enregistrées, nettoyées, lues seulement par le fondateur', async () => {
  assert.equal((await proposition({ sujet: '  La   reine Amina \u0007', details: 'Ligne 1\n\n\n\nLigne 2', source: 'https://exemple.fr' })).status, 201);
  assert.equal((await proposition({ sujet: '<script>alert(1)</script>', details: '=1+1' })).status, 201);
  for (const x of [{ sujet: '' }, { sujet: 'ab' }, { sujet: 'a'.repeat(201) }, { source: 'a'.repeat(501) }]) assert.equal((await proposition(x)).status, 422);

  for (const j of [null, 'nimporte.quoi.ici', await faux.fauxJeton(), await faux.jeton({ audience: 'autre' }), await faux.jeton({ emetteur: 'https://pirate.example' }), await faux.jeton({ fin: '-1m' })])
    for (const chemin of ['/gestion', '/gestion/', '/gestion/propositions.csv']) assert.equal((await gestion(chemin, {}, j)).status, 403);

  const page = await (await gestion()).text();
  assert.match(page, /<h3>La reine Amina<\/h3>/);
  assert.match(page, /Ligne 1\n\nLigne 2/);
  assert.ok(!page.includes('<script>'), 'le texte du public est neutralisé');
  assert.match((await gestion()).headers.get('Content-Security-Policy')!, /default-src 'none'/);
  const csv = await (await gestion('/gestion/propositions.csv')).text();
  assert.match(csv, /"'=1\+1"/, 'aucune formule dans le tableau');
});
test('gestion : retenir, écarter, supprimer', async () => {
  const id = (await (await gestion()).text()).match(/propositions\/(\d+)"[^]*?<\/form>/)![1];
  const agir = (action: string, tetes = { Origin: ICI }) => gestion(`/gestion/propositions/${id}`, { method: 'POST', body: new URLSearchParams({ action, retour: 'nouvelle' }), headers: tetes });
  assert.equal((await agir('retenue', { Origin: 'https://ailleurs.example' })).status, 403);
  assert.equal((await agir('nimporte')).status, 400);
  assert.equal((await agir('retenue')).status, 303);
  assert.match(await (await gestion('/gestion/?etat=retenue')).text(), new RegExp(`propositions/${id}"`));
  assert.equal((await agir('supprimer')).status, 303);
  assert.doesNotMatch(await (await gestion('/gestion/?etat=retenue')).text(), new RegExp(`propositions/${id}"`));
});

test('vote : compté une fois par appareil, modifiable, résultat renvoyé', async () => {
  const votant = crypto.randomUUID();
  assert.deepEqual(await (await vote({ votant })).json(), { total: 1, choix: { 'sujet-a': 1, 'sujet-b': 0, 'sujet-c': 0 } });
  assert.deepEqual(await (await vote({ votant, choix: 'sujet-b' })).json(), { total: 1, choix: { 'sujet-a': 0, 'sujet-b': 1, 'sujet-c': 0 } });
  assert.equal((await (await vote()).json()).total, 2);
  assert.equal((await (await fetch(`${ICI}/api/votes/demonstration`)).json()).total, 2);
});
test('vote : choix inconnu, vote terminé, futur ou inexistant', async () => {
  assert.equal((await vote({ choix: 'autre' })).status, 422);
  assert.equal((await vote({ choix: '' })).status, 422);
  assert.equal((await vote({ votant: 'x' })).status, 400);
  assert.equal((await vote({ jeton: 'mauvais' })).status, 403);
  assert.equal((await vote({ choix: 'x' }, 'termine')).status, 409);
  assert.equal((await fetch(`${ICI}/api/votes/termine`)).status, 200);
  assert.equal((await vote({ choix: 'x' }, 'futur')).status, 404);
  assert.equal((await fetch(`${ICI}/api/votes/futur`)).status, 404);
  assert.equal((await vote({}, 'rien')).status, 404);
});

test('effacement de nuit : après 30 jours ou un an', async () => {
  assert.equal((await fetch(`${ICI}/cdn-cgi/handler/scheduled?cron=17+2+*+*+*`)).status, 200);
  const csv = await (await gestion('/gestion/propositions.csv')).text();
  assert.doesNotMatch(csv, /Ancienne de deux ans|Écartée il y a deux mois/);
  assert.match(csv, /Écartée hier/);
  assert.match(csv, /Récente à garder/);
});
