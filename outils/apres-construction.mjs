// À la fin de chaque construction : plan du site, robots.txt et en-têtes de sécurité, à partir des pages réellement construites.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export default function apresConstruction() {
  let site = '';
  return {
    name: 'apres-construction',
    hooks: {
      'astro:config:done': ({ config }) => { site = config.site ?? ''; },
      'astro:build:done': ({ dir, logger }) => {
        const dossier = fileURLToPath(dir);
        const pages = readdirSync(dossier, { recursive: true }).filter((f) => f.endsWith('.html')).sort().map((f) => readFileSync(join(dossier, f), 'utf8'));

        // Plan du site : toutes les pages, sauf celles qui demandent à ne pas être indexées.
        const vues = new Set(); // une page à deux adresses n'est annoncée qu'une fois
        const urls = pages.filter((h) => !/<meta name="robots" content="noindex"/.test(h)).map((h) => ({
          adresse: h.match(/<link rel="canonical" href="([^"]+)"/)?.[1],
          modifie: h.match(/<meta property="article:modified_time" content="([^"]{10})/)?.[1],
        })).filter((u) => u.adresse && !vues.has(u.adresse) && vues.add(u.adresse));
        writeFileSync(join(dossier, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u.adresse}</loc>${u.modifie ? `<lastmod>${u.modifie}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
        writeFileSync(join(dossier, 'robots.txt'), `User-agent: *\nDisallow: /api/\nDisallow: /gestion/\n\nSitemap: ${new URL('/sitemap.xml', site)}\n`);

        // Politique de sécurité : seuls les scripts écrits dans nos pages ont le droit de s'exécuter (empreintes SHA-256).
        const empreintes = new Set();
        for (const h of pages) for (const [, attributs, code] of h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
          if (code && !/\bsrc=/.test(attributs) && !/application\/(ld\+)?json/.test(attributs)) empreintes.add(`'sha256-${createHash('sha256').update(code).digest('base64')}'`);
        }
        const csp = [
          "default-src 'none'", `script-src 'self' https://challenges.cloudflare.com ${[...empreintes].sort().join(' ')}`,
          "style-src 'self' 'unsafe-inline'", "img-src 'self' data:", "font-src 'self'", "connect-src 'self'", "media-src 'self'", "manifest-src 'self'",
          'frame-src https://www.tiktok.com https://www.youtube-nocookie.com https://challenges.cloudflare.com',
          "form-action 'self'", "base-uri 'none'", "frame-ancestors 'none'", 'upgrade-insecure-requests',
        ].join('; ');
        if (csp.length > 1900) throw new Error(`La politique de sécurité dépasse la limite de Cloudflare (${csp.length} caractères sur 2000).`);
        writeFileSync(join(dossier, '_headers'), `/*
  Content-Security-Policy: ${csp}
  Strict-Transport-Security: max-age=31536000
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  Cross-Origin-Opener-Policy: same-origin-allow-popups

/_astro/*
  Cache-Control: public, max-age=31536000, immutable

/polices/*
  Cache-Control: public, max-age=31536000

/sceau.svg
  Cache-Control: public, max-age=604800
`);
        logger.info(`${urls.length} pages dans le plan du site, ${empreintes.size} scripts autorisés, politique de sécurité de ${csp.length} caractères.`);
      },
    },
  };
}
