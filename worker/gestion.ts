import { estAutorise } from './acces';
import { Refus } from './reponses';
import { aujourdhui, compter, lireVotes } from './votes';

interface Proposition { id: number; sujet: string; details: string; source: string; etat: Etat; recue_le: string }
const ETATS = { nouvelle: 'Nouvelles', retenue: 'Retenues', ecartee: 'Écartées' } as const;
type Etat = keyof typeof ETATS;
const estEtat = (e: string | null): e is Etat => e !== null && Object.hasOwn(ETATS, e);
const PAR_PAGE = 50;

/** Tout texte venu du public est neutralisé avant d'entrer dans la page. */
const html = (t: unknown) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const jour = (d: string) => new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'Europe/Paris' }).format(new Date(`${d.replace(' ', 'T')}Z`));

export async function gerer(requete: Request, env: Env): Promise<Response> {
  if (!(await estAutorise(requete, env))) throw new Refus(403, 'Cette page est réservée au fondateur.');
  const url = new URL(requete.url);
  if (url.pathname === '/gestion') return Response.redirect(new URL('/gestion/', url).href, 302);

  if (requete.method === 'POST') {
    if (requete.headers.get('Origin') !== url.origin) throw new Refus(403, 'Cet envoi ne vient pas du site.');
    const id = Number(url.pathname.match(/^\/gestion\/propositions\/(\d{1,12})$/)?.[1]);
    const donnees = await requete.formData();
    const action = String(donnees.get('action'));
    if (!id) throw new Refus(404, 'Cette adresse n’existe pas.');
    if (action === 'supprimer') await env.BASE.prepare('DELETE FROM propositions WHERE id = ?').bind(id).run();
    else if (estEtat(action)) await env.BASE.prepare("UPDATE propositions SET etat = ?, modifiee_le = datetime('now') WHERE id = ?").bind(action, id).run();
    else throw new Refus(400, 'Action inconnue.');
    const retour = String(donnees.get('retour'));
    return Response.redirect(new URL(`/gestion/?etat=${estEtat(retour) ? retour : 'nouvelle'}`, url).href, 303);
  }
  if (requete.method !== 'GET') throw new Refus(405, 'Méthode non acceptée.');
  if (url.pathname === '/gestion/propositions.csv') return exporter(env);
  if (url.pathname !== '/gestion/') throw new Refus(404, 'Cette adresse n’existe pas.');
  return page(await tableau(requete, env, url));
}

async function tableau(requete: Request, env: Env, url: URL): Promise<string> {
  const demande = url.searchParams.get('etat');
  const etat: Etat = estEtat(demande) ? demande : 'nouvelle';
  const debut = Math.max(0, Math.floor(Number(url.searchParams.get('page')) || 0));
  const [comptes, liste] = await env.BASE.batch<Record<string, unknown>>([
    env.BASE.prepare('SELECT etat, count(*) AS n FROM propositions GROUP BY etat'),
    env.BASE.prepare('SELECT id, sujet, details, source, etat, recue_le FROM propositions WHERE etat = ? ORDER BY recue_le DESC, id DESC LIMIT ? OFFSET ?').bind(etat, PAR_PAGE + 1, debut * PAR_PAGE),
  ]);
  const nombre = (e: Etat) => Number(comptes!.results.find((c) => c.etat === e)?.n ?? 0);
  const toutes = liste!.results as unknown as Proposition[];
  const propositions = toutes.slice(0, PAR_PAGE);
  const votes = await Promise.all((await lireVotes(env, requete)).map(async (v) => ({ v, r: await compter(env.BASE, v) })));

  const bouton = (action: string, nom: string) => `<button name="action" value="${action}">${nom}</button>`;
  return `
<nav aria-label="Propositions">${(Object.keys(ETATS) as Etat[]).map((e) => `<a href="/gestion/?etat=${e}"${e === etat ? ' aria-current="page"' : ''}>${ETATS[e]} (${nombre(e)})</a>`).join('')}<a href="/gestion/propositions.csv">Télécharger le tableau</a></nav>
<h2>Propositions : ${ETATS[etat].toLowerCase()}</h2>
${propositions.length ? `<ol>${propositions.map((p) => `<li>
  <h3>${html(p.sujet)}</h3>
  <p class="date">Reçue le ${jour(p.recue_le)}</p>
  ${p.details ? `<p class="details">${html(p.details)}</p>` : ''}
  ${p.source ? `<p>Source donnée : <span class="source">${html(p.source)}</span></p>` : ''}
  <form method="post" action="/gestion/propositions/${p.id}"><input type="hidden" name="retour" value="${etat}">
  ${(Object.keys(ETATS) as Etat[]).filter((e) => e !== etat).map((e) => bouton(e, { nouvelle: 'Remettre dans les nouvelles', retenue: 'Retenir', ecartee: 'Écarter' }[e])).join('')}${etat === 'ecartee' ? bouton('supprimer', 'Supprimer maintenant') : ''}</form>
</li>`).join('')}</ol>` : '<p>Aucune proposition ici.</p>'}
<p>${debut > 0 ? `<a href="/gestion/?etat=${etat}&page=${debut - 1}">Plus récentes</a> ` : ''}${toutes.length > PAR_PAGE ? `<a href="/gestion/?etat=${etat}&page=${debut + 1}">Plus anciennes</a>` : ''}</p>
<h2>Votes</h2>
${votes.length ? votes.map(({ v, r }) => `<section><h3>${html(v.question)}</h3><p class="date">${aujourdhui() > v.fermeture ? 'Terminé' : aujourdhui() < v.ouverture ? 'Ouvre demain' : 'En cours'}, ${r.total} vote${r.total > 1 ? 's' : ''}, jusqu’au ${jour(`${v.fermeture} 12:00:00`)}</p>
<table><thead><tr><th scope="col">Sujet</th><th scope="col">Votes</th></tr></thead><tbody>${[...v.choix].sort((a, b) => r.choix[b.id]! - r.choix[a.id]!).map((c) => `<tr><td>${html(c.titre)}</td><td>${r.choix[c.id]}</td></tr>`).join('')}</tbody></table></section>`).join('') : '<p>Aucun vote ouvert. Un vote se prépare dans un fichier du dossier src/content/votes/.</p>'}
<p class="date">Les propositions écartées sont effacées après 30 jours, les autres après un an. Aucune ne contient l’identité de son auteur.</p>`;
}

/** Tableau pour Excel ou Numbers. Une cellule qui commence comme une formule est neutralisée. */
async function exporter(env: Env): Promise<Response> {
  const { results } = await env.BASE.prepare('SELECT id, recue_le, etat, sujet, details, source FROM propositions ORDER BY recue_le DESC LIMIT 5000').all<Proposition>();
  const cellule = (v: unknown) => `"${String(v).replace(/^(?=[=+\-@\t\r])/, "'").replace(/"/g, '""')}"`;
  const lignes = [['Numéro', 'Reçue le (UTC)', 'État', 'Sujet', 'Question', 'Source'], ...results.map((p) => [p.id, p.recue_le, p.etat, p.sujet, p.details, p.source])];
  return new Response(`\uFEFF${lignes.map((l) => l.map(cellule).join(';')).join('\r\n')}`, {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="propositions.csv"', 'Cache-Control': 'no-store' },
  });
}

const STYLE = `
@font-face{font-family:"Gentium Plus";src:url("/polices/gentium-plus-latin-400-normal.woff2")}@font-face{font-family:"Gentium Plus";font-weight:700;src:url("/polices/gentium-plus-latin-700-normal.woff2")}@font-face{font-family:Ojuju;font-weight:700;src:url("/polices/ojuju-latin-700-normal.woff2")}
*{box-sizing:border-box}body{margin:0;background:#F6EFE3;color:#1A1410;font:18px/1.5 "Gentium Plus",Georgia,serif;overflow-wrap:anywhere}
header{background:#1A1410;color:#F6EFE3;padding:20px max(16px,calc(50vw - 420px))}main{max-width:872px;margin:auto;padding:12px 16px 64px}
h1,h2{font-family:Ojuju,serif;line-height:1.1}h1{margin:0;font-size:30px}h2{font-size:26px;margin:28px 0 8px}h3{margin:0;font-size:20px;line-height:1.3}
nav{display:flex;flex-wrap:wrap;gap:0 24px}a{color:#23305C;display:inline-flex;align-items:center;min-height:44px}a[aria-current]{color:#1A1410;font-weight:700}header a{color:#E3A72F}
ol{list-style:none;margin:0;padding:0}li{padding:18px 0;border-top:2px dashed #A4472A}p{margin:4px 0}.date{color:#54463A}.details{white-space:pre-wrap;max-width:42rem}
form{display:flex;flex-wrap:wrap;gap:10px;margin-top:12px}button{min-height:44px;padding:0 16px;border:2px solid #1A1410;background:none;color:#1A1410;font:700 17px "Gentium Plus",Georgia,serif;cursor:pointer}button:hover{background:#1A1410;color:#F6EFE3}:focus-visible{outline:3px solid #23305C;outline-offset:3px}
table{border-collapse:collapse;margin:8px 0 20px;width:100%}th,td{text-align:left;padding:8px 12px 8px 0;border-top:1px solid #C9BDA8}td:last-child,th:last-child{text-align:right;padding-right:0;font-variant-numeric:tabular-nums}`;

function page(corps: string): Response {
  return new Response(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Gestion · Mémoire d’Afrique</title><meta name="robots" content="noindex"><style>${STYLE}</style></head><body><header><h1>Gestion</h1><a href="/">Retour au site</a></header><main>${corps}</main></body></html>`, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    },
  });
}
