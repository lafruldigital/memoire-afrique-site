# Site de Mémoire d'Afrique

Le site est construit à partir de fichiers texte : un fichier par épisode. Rien n'est en ligne pour l'instant.

## Ajouter un épisode

1. Dans `src/content/episodes/`, copiez le modèle ci-dessous dans un nouveau fichier. Le nom du fichier devient l'adresse de la page : `empire-du-mali.md` donne `/episodes/empire-du-mali/`. Lettres sans accent, chiffres et tirets seulement.
2. Remplissez les champs. Laissez vide ce que vous n'avez pas.
3. Écrivez la transcription complète sous la deuxième ligne `---`.
4. Passez `statut: bientot` à `statut: publie` quand l'épisode est sorti.

```yaml
---
titre: "Titre de l'épisode"          # pour une idée reçue, sans guillemets « » : le site les ajoute
serie: empires-oublies               # ou mythe-ou-realite
numero: 3
statut: bientot                      # puis publie
date_publication: 2027-01-04         # année-mois-jour
periode: { debut: -2500, fin: 350, libelle: "Ce qui s'affiche sur le carreau" }
reperes: []                          # facultatif, pour plusieurs dates : - { annee: 350, libelle: "IVᵉ siècle", lieu: "Aksoum" }
lieux:
  - { nom: "Nom du lieu", lat: 0.00, lon: 0.00 }          # ajoutez conteste: true si le lieu est discuté
personnes: []
resume: "Trois ou quatre lignes."
verdict:                             # série Mythe ou réalité : mythe, realite ou plus-complique
image:
  fichier: ./images/nom.jpg
  alt: "Ce que montre l'image, pour les personnes qui ne la voient pas"
  legende: "Titre du document, auteur, date"
  credit: "Auteur ou institution, date"
  licence: "Domaine public, CC0, CC BY 4.0, ou autorisation écrite"
  source: "https://… la page où l'on peut vérifier l'image et sa licence"
  retouche: "Recadrée et teintée pour le site."   # facultatif
  centre: "50% 90%"                                # facultatif : le point à garder quand l'image est coupée
video: { type: tiktok, url: "https://www.tiktok.com/@compte/video/1234567890" }   # tiktok, youtube, fichier ou aucune
reseaux: { tiktok: , instagram: , facebook: }
sources:
  - titre: "Titre de la source"
    auteur: "Auteur"
    annee: 2020
    url: "https://…"
    appuie: "Le fait que cette source permet de vérifier."
corrections: []                      # après publication : - { date: 2027-02-01, avant: "…", apres: "…" }
---

La transcription complète.
```

Le nouveau fichier suffit : le carreau, la page de la série, la frise, la carte et la recherche se mettent à jour à la construction.

L'image de partage de l'épisode (WhatsApp, Facebook) et le plan du site se créent tout seuls. Pour une idée reçue, l'image montre toujours le verdict.

### Ce qui bloque la construction du site

Le site refuse de se construire, avec un message en français qui donne le fichier et le champ, si :

- un épisode publié n'a pas de source, de date, de lieu, de vidéo (ou `type: aucune`), ou si sa transcription est trop courte ;
- un épisode publié contient encore « Texte de démonstration » ou « [À COMPLÉTER] » dans son résumé ;
- une idée reçue publiée n'a pas de verdict ;
- une image n'a pas de légende, de crédit, de licence, de source ou de description ;
- l'adresse TikTok est l'adresse courte : il faut la longue, avec `/video/` et des chiffres ;
- deux épisodes d'une même série portent le même numéro.

## Ajouter un récit long

Un récit long raconte l'histoire complète d'un épisode de la série « Empires oubliés ». Il s'ouvre depuis la page de l'épisode, avec le bouton « Lire l'histoire complète ».

1. Dans `src/content/recits/`, copiez `demonstration-empires.md`. Donnez au nouveau fichier **le même nom que l'épisode** : `empire-du-mali.md`.
2. Effacez la ligne `demonstration: true` et laissez `statut: brouillon`.
3. En haut du fichier, remplissez la région, le chapeau, les lieux, les chapitres et les sources.
4. Dessous, écrivez le texte. Chaque ligne `## Titre` ouvre un chapitre, avec le même titre qu'en haut.
5. Lancez `npm run dev` et ouvrez la page. En haut, une liste dit ce qu'il reste à faire.
6. Quand tout est relu, écrivez `statut: valide`. Le récit paraît avec son épisode, s'il est publié.

Dans le texte :

| Vous écrivez | Le lecteur voit |
| --- | --- |
| `[1]` ou `[1, 3]` | le numéro de la source, qui s'ouvre sur place |
| `[débattu]` ou `[incertain]` | la mention, avec une phrase générale |
| `[débattu : la raison en une phrase]` | la mention, avec votre explication |
| `[image 1]`, seul sur sa ligne | la première image du chapitre, avec sa légende, son crédit et sa licence |
| `> Une citation [2]` | une citation |

Le temps de lecture, le sommaire, la carte, la frise et la barre de progression se calculent tout seuls.

**Vidéo longue** : `video_longue: { type: youtube, url: "https://…" }`. Effacez la ligne s'il n'y en a pas : rien ne s'affiche. Avec YouTube, complétez d'abord la partie « Vidéos et cookies » des mentions légales.

**Ce qui bloque un récit validé**, avec un message qui donne le chapitre :

- un numéro sans source, une source sans lien, ou une source jamais citée ;
- un passage qui donne une année ou un siècle sans renvoyer à une source ;
- un chapitre sans aucune source, sans période, ou avec un lieu inconnu ;
- une image sans légende, crédit, licence ou source ;
- un texte factice ou « [À COMPLÉTER] » ;
- une marque mal écrite, par exemple `[debatu]` ;
- un récit pour une série qui n'en a pas (« Mythe ou réalité ? »).

Le site vérifie que les renvois existent. Il ne vérifie pas que la source dit bien ce que vous écrivez : c'est le travail du Vérificateur.

**Dépôt public** : Git ignore les récits, pour qu'un brouillon ne soit jamais visible. Gardez-en une copie. Une fois le récit validé : `git add -f src/content/recits/empire-du-mali.md`, et ses images de la même façon.

## Ajouter des questions au quiz

Les questions sont dans `src/content/quiz/`. Copiez le modèle de `demonstration.yaml` dans un autre fichier, sans la ligne `demonstration: true`.

- Chaque question a une affirmation, une réponse (`mythe`, `realite` ou `plus-complique`), une explication et au moins une source.
- Elle paraît seulement si vous avez écrit `valide: oui` et si son épisode est publié.
- Ajoutez `image: oui` si le document de l'épisode parle bien de la question. Il paraît après la réponse.
- Le quiz ouvre à partir de cinq questions. Une partie en compte dix au plus, tirées au hasard.

## Cartes à thèmes : royaumes, écritures, routes

Une carte = un fichier dans `src/content/cartes/`. Une notice = un royaume, une écriture ou une route. Le modèle est `demonstration.yaml`.

- **Valider une notice** : relisez-la, ouvrez ses sources, puis écrivez `valide: oui`. Sans cela, elle ne paraît que sur la maquette.
- **Lieux** : le premier lieu porte le nom sur la carte. `conteste: true` dessine un cercle de points.
- **Étendue** : `etendue` est une liste de points [longitude, latitude]. `etendue_dit` est obligatoire : la date, et ce qui justifie ce tracé.
- **Route** : `route: true` relie les lieux par un fil, dans l'ordre.
- **Vidéo** : `episode: empire-du-mali` ajoute le lien vers l'épisode dès qu'il est publié.
- **Sources** : deux au moins, sinon le site ne se construit pas.
- **Nouvelle carte** : un nouveau fichier, et son onglet apparaît.
- **Signes d'une écriture** : la police est réduite aux signes montrés (`src/styles/signes.css`). Pour en ajouter, il faut refaire le fichier de police.

## Mettre une date en avant sur l'accueil

Dans `src/content/mises-en-avant/`, un fichier donne le titre, le texte, les dates et un lien. Trois brouillons sont prêts pour 2027 : 10 mai, 25 mai et 23 août. Écrivez le texte, puis effacez la ligne `brouillon: oui`.

## Ouvrir un vote

1. Dans `src/content/votes/`, copiez `demonstration.yaml` sous un autre nom, par exemple `janvier-2027.yaml`, et supprimez la ligne `demonstration: true`.
2. Écrivez la question, les dates et deux à six sujets. Le vote ouvre et ferme à minuit, heure de Paris.

Un seul vote peut être ouvert à la fois. Le résultat s'affiche après le choix du visiteur, puis pour tout le monde une fois le vote terminé.

## Lire les propositions

Les propositions n'apparaissent jamais sur le site. Vous les lisez, les retenez ou les écartez à l'adresse `/gestion/`, réservée à votre compte. Les propositions écartées sont effacées après 30 jours, les autres après un an.

## Remplir les informations du média

Votre nom, votre adresse, l'e-mail de contact et les liens des réseaux sont dans un seul fichier : `src/content/media/media.yaml`. Remplacez chaque « [À COMPLÉTER] » : le pied de page et les pages À propos, Partenariats, Sources et Mentions légales se mettent à jour.

Avant la mise en ligne, `npm run pret` liste ce qu'il reste à compléter et les liens sans page.

## Ajouter une archive à une page

1. Trouvez un document libre de droits. Notez sa page, son auteur et sa licence.
2. Placez l'image dans `src/content/archives/images/`.
3. Copiez une fiche de `src/content/archives/` et remplissez-la : `alt`, `legende`, `credit`, `licence`, `source`, `pages`. S'il en manque une, le site ne se construit pas.
4. Le document paraît tout seul dans la liste des images de la page Sources.

La légende dit seulement ce que la notice ou le document dit.

## Voir le site sur un ordinateur

Il faut Node.js 22 ou plus récent.

```bash
npm install
npm run dev
```

L'adresse s'affiche dans le terminal. Cette version montre aussi l'épisode de démonstration et trois essais avec 48 épisodes fictifs : `/essai/toile-48/`, `/essai/frise-48/` et `/essai/carte-48/`.

`npm run build` construit la vraie version dans `dist/`, sans démonstration. `npm test` vérifie la recherche et `npm run test:serveur` vérifie la lettre, les propositions et les votes, avec de faux services : rien n'est envoyé.

Pour essayer les formulaires, copiez `.dev.vars.exemple` en `.dev.vars`, puis lancez `npm run maquette`.

## Où se trouve quoi

| Dossier | Contenu |
| --- | --- |
| `src/content/episodes/` | un fichier par épisode, et leurs images dans `images/` |
| `src/content/series/` | un fichier par série |
| `src/content/votes/` | un fichier par vote |
| `src/content/quiz/` | questions du quiz |
| `src/content/mises-en-avant/` | annonces datées sur l'accueil |
| `worker/` | serveur : lettre, propositions, votes, page de gestion |
| `migrations/` | structure de la base de données |
| `src/content/media/` | nom, adresse, contact et réseaux du média |
| `src/pages/` | textes des pages Sources, À propos, Partenariats et Mentions légales |
| `src/assets/` | textures et motifs provisoires ; pour les remplacer, voir `src/assets/LISEZMOI.md` |
| `src/assets/carte/` | fond de carte et patron de broderie, dessinés par `npm run carte` à partir de Natural Earth |
| `src/donnees/periodes.ts` | grandes périodes de la frise et de la recherche |
| `src/donnees/navigation.ts` | la liste des pages : barre, menu, pied de page |
| `src/components/Ouverture.astro`, `Archive.astro` | le premier écran et l'archive qui se tisse |
| `src/components/Voile.astro`, `Loupe.astro` | le document sous son voile, la carte ancienne et sa loupe |
| `src/content/cartes/` | les notices des cartes à thèmes |
| `src/components/Territoires.astro`, `src/scripts/territoires.ts` | la carte à thème et son comportement |
| `src/content/archives/` | les fiches des documents des autres pages |
| `outils/archives.mjs` | recadre et teinte les images d'archives |
| `src/components/Entree.astro` | l'entrée avec le sceau |
| `src/styles/boutons.css` | l'animation de tous les boutons |
| `src/scripts/tissu/` | la 3D : accueil, carte, frise, et `pieces.ts` pour les épisodes, les séries et le quiz |
| `src/styles/base.css` | couleurs et polices |
| `outils/apres-construction.mjs` | plan du site, `robots.txt` et en-têtes de sécurité, écrits à chaque construction |
| `docs/` | décisions prises, rapport de contrôle, préparation de la mise en ligne |
