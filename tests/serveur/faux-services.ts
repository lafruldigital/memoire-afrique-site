// Faux Turnstile, faux Brevo et faux Cloudflare Access, pour tester sans compte et sans rien envoyer.
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';

export async function demarrerFaux() {
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const autre = await generateKeyPair('RS256');
  const jwk = { ...(await exportJWK(publicKey)), kid: 'essai', alg: 'RS256', use: 'sig' };
  const brevo: { cle: string | undefined; corps: Record<string, unknown> }[] = [];
  const turnstile: Record<string, unknown>[] = [];

  const serveur = createServer(async (req, res) => {
    let brut = '';
    for await (const m of req) brut += m;
    const corps = brut ? JSON.parse(brut) : {};
    const dire = (statut: number, o: unknown) => { res.writeHead(statut, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
    if (req.url === '/siteverify') {
      turnstile.push(corps);
      if (corps.response === 'panne') { res.writeHead(502); return res.end('panne'); }
      const [resultat, action] = String(corps.response).split(':');
      return dire(200, { success: resultat === 'bon' && corps.secret === 'secret-essai', action });
    }
    if (req.url === '/brevo/contacts/doubleOptinConfirmation') {
      brevo.push({ cle: req.headers['api-key'] as string, corps });
      if (corps.email === 'deja@exemple.fr') return dire(400, { code: 'duplicate_parameter', message: 'Contact already exist' });
      if (corps.email === 'refuse@exemple.fr') return dire(400, { code: 'invalid_parameter' });
      if (corps.email === 'panne@exemple.fr') return dire(500, {});
      return dire(201, {});
    }
    if (req.url === '/cdn-cgi/access/certs') return dire(200, { keys: [jwk] });
    dire(404, {});
  });
  await new Promise<void>((ok) => serveur.listen(0, '127.0.0.1', ok));
  const adresse = `http://127.0.0.1:${(serveur.address() as AddressInfo).port}`;
  const signer = (cle: CryptoKey, { audience = 'gestion-essai', emetteur = adresse, fin = '5m' } = {}) =>
    new SignJWT({ email: 'fondateur@exemple.fr' }).setProtectedHeader({ alg: 'RS256', kid: 'essai' }).setIssuer(emetteur).setAudience(audience).setIssuedAt().setExpirationTime(fin).sign(cle);
  return {
    adresse, brevo, turnstile, arreter: () => serveur.close(),
    jeton: (o?: Parameters<typeof signer>[1]) => signer(privateKey, o),
    fauxJeton: () => signer(autre.privateKey),
  };
}
