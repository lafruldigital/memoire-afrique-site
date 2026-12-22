import { defineConfig } from 'astro/config';
import apresConstruction from './outils/apres-construction.mjs';

export default defineConfig({
  // Adresse définitive : à indiquer au moment de la mise en ligne.
  site: process.env.ADRESSE_DU_SITE ?? 'https://adresse-a-completer.example',
  output: 'static',
  trailingSlash: 'always',
  prefetch: { prefetchAll: false, defaultStrategy: 'tap' },
  integrations: [apresConstruction()],
  devToolbar: { enabled: false },
  vite: {
    build: {
      // Les textures restent des fichiers à part : le navigateur les garde en mémoire.
      assetsInlineLimit: (fichier) => (fichier.endsWith('.svg') ? false : undefined),
    },
  },
});
