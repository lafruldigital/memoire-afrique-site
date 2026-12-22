# Remplacer les textures et les motifs

Tout ce qui se trouve dans les dossiers `provisoires/` a été dessiné par calcul pour ce site (`outils/tisser.mjs`). Aucun motif traditionnel ou royal n'a été copié. Ces fichiers attendent les motifs définitifs.

## Les motifs des carreaux

- Emplacement : `motifs/provisoires/`, nommés `<série>-<numéro>.svg`, par exemple `empires-oublies-1.svg`.
- Le carreau n° 1 prend le motif 1, le n° 2 le motif 2, puis on recommence au début. Ajouter `empires-oublies-5.svg` suffit pour qu'il soit utilisé.
- Un motif se répète vers la droite : son bord gauche doit continuer son bord droit. Fond transparent, 240 × 180.

## Les textures

Leurs adresses sont toutes dans `src/styles/textures.css`. Remplacez le fichier, ou changez l'adresse à cet endroit.

## Avant d'utiliser un motif existant

Notez dans `docs/decisions.md` son origine, sa signification, et qui a donné l'autorisation.

Attention : `npm run textures` réécrit les dossiers `provisoires/`. Rangez les fichiers définitifs dans un autre dossier.
