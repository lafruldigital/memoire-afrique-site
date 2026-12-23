# Décisions

Plan validé par le fondateur le 22 décembre 2026. Le cahier des charges reste la référence ; c'est un document interne, gardé hors du dépôt.

| Sujet | Décision |
| --- | --- |
| Titres des idées reçues | Toujours entre guillemets « », avec l'étiquette « Idée reçue » et le verdict : Mythe, Réalité ou C'est plus compliqué. |
| Bandes de longueur inégale | Carreaux « Empires oubliés » plus hauts, puis fils non tissés en bout de bande. |
| Dates des carreaux | Celles des fiches Notion vérifiées. |
| Champs ajoutés aux épisodes | `verdict`, `reperes`, `image.alt`, `lieux.conteste`, `sources.appuie`. |
| Polices | Lora pour les titres, Source Sans 3 pour les textes (demande du fondateur, 22 décembre 2026). Elles remplacent Ojuju et Gentium Plus. |
| Carte | Aucune frontière, même en option. Projection azimutale équivalente de Lambert, centrée sur l'Afrique : les surfaces sont respectées. |
| Périodes de la frise | Des bornes en années et en siècles, sans nom de période, pour ne pas plaquer un découpage européen sur l'histoire africaine. |
| Lieux discutés | Point en pointillé et mention dans la liste (`conteste: true`). Kirina est dans ce cas. |
| Recherche | Écrite pour le site, dans le navigateur. Pagefind n'indexe que les pages existantes, donc pas les épisodes à venir, et ne comprend pas « XIVᵉ siècle ». |
| Bibliothèques | Aucune dans les pages. d3-geo, topojson et world-atlas servent seulement à dessiner la carte (`npm run carte`). |
| Hébergement | Cloudflare Workers. |
| Lettre | Brevo, avec double confirmation. L'adresse n'est jamais enregistrée chez nous. |
| Propositions de sujets | Jamais affichées en public, sans nom ni e-mail. Le fondateur choisit les sujets soumis au vote ; le résultat s'affiche après le vote. |
| Un vote par personne | Un numéro au hasard gardé dans le navigateur, plus Turnstile. Pas de blocage par adresse IP : sur mobile, de nombreux visiteurs partagent la même. Le vote guide le choix, il ne le remplace pas. |
| Page de gestion | Protégée par Cloudflare Access, fermée par défaut. |
| Quiz | Questions tirées des fiches, validées une à une par le fondateur, ouvert à partir de 5 questions sur des épisodes publiés. Aucun compte, aucun score enregistré. Les questions sur des épisodes non annoncés restent hors du dépôt tant qu'il est public. |
| Mises en avant | Un fichier par date, vérifiée dans le navigateur à l'heure de Paris. |
| Statistiques | Cloudflare Web Analytics, après accord. |
| Images BnF / Gallica | À éviter. |
| Animations | Un bouton « Arrêter les animations », près de la Toile et en pied de page, en plus du réglage du téléphone. |

## Textes à valider par le fondateur

Écrits à l'étape 4 à partir de la ligne éditoriale. Ils engagent le média.

- Sources : la méthode en quatre étapes, et la partie sur l'intelligence artificielle.
- Partenariats : les quatre formes proposées et les trois règles.
- Mentions légales : les messages reçus sont gardés un an au plus après réponse ; aucun journal des visites (ne pas activer les journaux du Worker sans mettre cette page à jour).

## Sécurité et partage (étape 7)

- Politique de sécurité stricte : seuls les scripts écrits dans nos pages s'exécutent. Un nouveau service extérieur (mesure d'audience, vidéo) doit être ajouté dans `outils/apres-construction.mjs`, sinon le navigateur le bloque.
- Images de partage dessinées à la construction avec `satori` et `sharp` (outils de construction : rien n'est envoyé aux visiteurs).
- `css-what` est forcé en 8.1.0 dans `package.json` : la version demandée par Astro a trois failles connues. À retirer quand Astro l'aura mise à jour.

## La Toile en 3D (validée le 22 décembre 2026)

L'accueil est un vrai tissu en trois dimensions, calculé par la carte graphique (`src/scripts/tissu/`).

- Il est placé derrière la page HTML : les textes, les liens et le clavier restent ceux de la page. Aucune bibliothèque.
- Le nom du média est tissé dans un pagne de coton à l'arrivée (A1, 1,1 s, une fois par session). Chaque carreau se tisse en 400 ms (A2) et se soulève en 200 ms (A3).
- Les motifs SVG du site sont relus maille par maille. Un motif dessiné à la main se tissera de la même façon.
- Le dernier épisode reste à côté de la Toile pendant le défilement, sur ordinateur.
- Secours : sans vraie carte graphique, la Toile dessinée s'affiche. Avec « réduire les animations », le tissu est immobile. Sur un appareil lent, le dessin s'allège, puis se fige, puis laisse la place à la Toile dessinée.

## La carte et la frise en relief (22 décembre 2026)

- Même moteur que l'accueil : `theatre.ts` gère le démarrage, le doigt, les appareils lents et le secours pour les trois pages.
- Carte : une tapisserie sombre où les terres sont brodées en coton. Au repos, elle est vue bien en face, pour ne pas fausser les surfaces. Les cordons des épisodes passent au-dessus (A6, 800 ms). Un lieu discuté est un cercle de points, pas une perle.
- Le patron de la broderie est préparé par `npm run carte` (`src/assets/carte/patron*.webp`).
- Frise : une corde d'or suit le défilement (A5), noue un point à chaque épisode, et la pièce de tissu vient à sa place. La mise en page est la même avec ou sans 3D : rien ne bouge au chargement.

## Épisode, séries et quiz en 3D (22 décembre 2026)

Demande du fondateur : garder le style, en plus spectaculaire, sur les pages encore à plat.

- Un seul script, `pieces.ts`. La page dit ce que devient chaque élément avec `data-tissu` : bannière, panneau, question, score, tampon, bouton, fil. `data-grille` coud les carreaux.
- Épisode et série : une bannière se déroule depuis une barre de bois, en 620 ms. Venu d'un carreau, l'en-tête est déjà déplié : c'est la transition A4 (450 ms) qui joue.
- Verdict : un tampon de tissu tombe sur la page, en 300 ms.
- Quiz : chaque question se déroule, une bonne réponse fait courir une vague dans l'étoffe, une mauvaise donne un coup sourd. Le score final est tissé par la navette. La réponse n'est jamais dessinée avant le choix.
- La page Recherche reste à plat : ses carreaux glissent déjà à chaque filtre (A7).

## Navigation, boutons et entrée (22 décembre 2026)

Demandes du fondateur : animer tous les boutons, ranger le site pour que chacun comprenne les pages, et une belle entrée avec le logo.

**Rangement.** Trois groupes : Explorer, Participer, Le média. Une seule liste, `src/donnees/navigation.ts`, nourrit la barre, le menu, le pied de page et la rubrique « Continuez la visite ».

- Ordinateur : une barre tissée avec six pages, huit sur grand écran. L'étiquette d'or glisse d'une page à l'autre.
- Téléphone et tablette : une barre en bas, sous le pouce, avec Toile, Séries, Frise, Carte et Menu.
- Menu : les douze pages, chacune avec une icône et une phrase. Sans JavaScript, le bouton mène au pied de page, qui liste tout.
- Les icônes sont dessinées pour le site.

**Boutons.** `src/styles/boutons.css` et `src/scripts/boutons.ts`. La couture se coud quand le bouton arrive à l'écran, court au survol, et le tissu s'enfonce à l'appui. Un envoi montre une navette qui va et vient : elle ne promet pas de durée. « Réussi » ne s'affiche qu'après la réponse du serveur.

**Entrée.** Sur l'accueil, une fois par session : deux pagnes cousus, le sceau tourne et se pose, la couture se défait, les rideaux s'ouvrent, le sceau rejoint le menu.

- Le cahier des charges limite A1 à 1,2 s. Le tissage de la Toile garde cette durée ; l'entrée s'y ajoute, à la demande du fondateur. Les rideaux commencent à s'ouvrir vers 1 s, et 1,5 s plus tard au maximum si l'étoffe 3D n'est pas prête.
- Un clic, une touche ou un défilement la termine aussitôt. Elle ne se joue pas si les animations sont réduites, ni sans JavaScript.
- Une visite qui commence par une autre page n'a pas de rideau : le sceau se pose dans le menu.
- Le sceau est le fichier fourni, sans retouche. Son dos est un simple disque cousu.

## Archives et geste signature (22 décembre 2026, version adoptée)

Le fondateur a choisi le geste « l'archive se tisse » et cinq changements, après un diagnostic.

**Geste signature.** Le bas du document est tissé à l'arrivée (1,1 s). Ensuite, le défilement mène la navette vers le haut, puis l'étoffe se tend et la vraie image apparaît. Il se joue sur l'accueil et sur chaque page épisode.

- Le calcul est dans `src/scripts/defilement.ts`. La 3D (`tissu/archive.ts`, `dessins-archive.ts`) et la version dessinée (`archive.ts`) l'utilisent toutes les deux.
- Sans JavaScript ou avec les animations réduites, l'image est nette tout de suite et la page ne s'allonge pas.
- Le crédit se lit toujours, avant, pendant et après.

**Images.** Trois archives libres, une par épisode à venir. Licences lues sur Wikimedia Commons le 22 décembre 2026.

| Épisode | Document | Licence |
| --- | --- | --- |
| Le royaume de Kouch | Nouri, « Vue générale des pyramides, prise du sud », F. Cailliaud, 1826 | Domaine public |
| L'Empire du Mali | Grande mosquée de Tombouctou, Journal de R. Caillié, 1830, Rijksmuseum | CC0 |
| « L'Afrique n'avait pas d'écriture » | Manuscrit de Tombouctou, date inconnue selon la notice | Domaine public |

- Une image sans légende, crédit, licence ou source bloque la publication.
- Les gravures sont recadrées et teintées en papier (`outils/archives.mjs`). C'est écrit sous l'image et sur la page Sources.
- Aucune image faite par une IA. L'Atlas catalan attend la décision sur la redevance de la BnF.
- Les légendes viennent des notices et des documents eux-mêmes. Le Vérificateur doit encore les relire.

**Les cinq changements.**

1. De vraies archives sur l'accueil, la Toile et les épisodes. La page Sources les liste toutes.
2. Épisode : le titre et la vidéo tiennent dans le premier écran. Le bouton de lecture se voit sans défiler, de 360 à 1920 px.
3. Accueil : la phrase du média devient le titre, puis vient un récit. Le nom tissé signe la page, en bas.
4. Coutures gardées aux épisodes publiés et aux actions. Ailleurs, un trait fin ou rien.
5. « Bientôt » : un détail d'archive dans la pénombre. La lumière suit la souris ; au doigt, elle vient quand le carreau est au centre.

L'image du récit d'ouverture est celle du dernier épisode publié. S'il n'y en a pas, c'est le premier épisode annoncé qui a une archive.

## Le même niveau partout (22 décembre 2026, version adoptée)

Demande du fondateur : étendre la version premium à toutes les pages. Le sceau, les couleurs et les textes ne changent pas. Le geste « l'archive se tisse » reste réservé à l'accueil et aux épisodes. Chaque autre page a son propre effet.

| Page | Premier écran | Effet |
| --- | --- | --- |
| Séries | deux grands pagnes côte à côte, chacun avec un document | la lumière suit la souris ; au doigt, elle vient au centre de l'écran |
| Une série | la bannière, puis un épisode par rangée, image et texte en alternance | un voile se tire sur chaque document |
| Frise | la corde et ses nœuds | le document sort de la pénombre quand la corde l'atteint |
| Carte | la carte brodée et la liste | choisir un épisode ouvre son document ; plus bas, une loupe se promène sur une carte de 1570 |
| Quiz | la question | le document et sa source paraissent après la réponse, jamais avant |
| Recherche | un grand champ | un fil d'or s'allonge avec les mots |
| À propos, Sources, Partenariats, Proposez un sujet | titre et document sous un voile | le voile se tire une fois ; dans le sommaire, la navette suit la lecture |
| Lettre | une feuille et un manuscrit | la feuille se déplie |
| Page introuvable | une carte ancienne | la loupe |

**Images.** Cinq archives de plus, une fiche par document dans `src/content/archives/`. Licences lues sur Wikimedia Commons le 22 décembre 2026.

| Document | Où | Licence |
| --- | --- | --- |
| « Africae Tabula Nova », A. Ortelius, Anvers, 1570 | Carte, page introuvable | Domaine public |
| Une grande pyramide à Assour, F. Cailliaud, 1826 | À propos | Domaine public |
| Grand Zimbabwe, photographie du CDC, 1975 | Proposez un sujet | Domaine public |
| Tables d'astronomie, manuscrit 2163, Institut Ahmed-Baba | Sources | Domaine public |
| Manuscrit de Tombouctou sur les étoiles, date inconnue selon la notice | Lettre | Domaine public |

- Une fiche incomplète bloque la construction du site. La page Sources les liste toutes.
- Quiz : la ligne `image: oui` montre le document de l'épisode. À mettre seulement si le document parle de la question.
- Sans JavaScript ou avec les animations réduites, il n'y a ni voile, ni pénombre, ni loupe : l'image est nette tout de suite.
- La loupe se tient à la souris, au doigt ou aux flèches du clavier. Sa grande image ne se charge qu'à l'arrivée à l'écran : 211 Ko sur téléphone, 533 Ko sur ordinateur.

**Textes nouveaux, à valider.** « L'Afrique, vue d'Anvers en 1570 », « Promenez la loupe sur la carte. », et les cinq légendes.

## Couleurs, typographie et cartes à thèmes (22 décembre 2026, version adoptée)

Demande du fondateur : un fond brun plus clair, une police plus lisible, des couleurs mieux accordées, une carte des royaumes avec un descriptif au clic, et tous les formats d'écran soignés. Les effets ne changent pas.

**Couleurs.** Une seule liste, en haut de `src/styles/base.css`. La 3D lit les mêmes teintes.

| Rôle | Avant | Maintenant |
| --- | --- | --- |
| Fond de la page | #1A1410 | #563D2D, brun cacao |
| Barres, pied, étoffes | #2B211A | #402B1E |
| Or | #E3A72F | #F0B94E |
| Indigo | #23305C | #32466B |
| Terre | #A4472A | #A4482B |
| Coton | #F6EFE3 | #F8F0E1 |
| Textes sur fond clair | #1A1410 | #2B1B0E, l'encre de la charte vidéo |

**Typographie.** Lora pour les titres : c'est la police des vidéos (charte visuelle, piste A). Source Sans 3 pour les textes. Ojuju et Gentium Plus sont retirées. Les deux nouvelles sont libres (licence OFL) et hébergées sur le site. 60 Ko de moins par page.

**Cartes à thèmes.** Chaque carte a son adresse : `/carte/royaumes/`, `/carte/ecritures/`, `/carte/routes/`, `/carte/episodes/`. `/carte/` ouvre la première carte prête.

- On choisit sur la carte, dans la liste ou au clavier. La carte s'approche, le territoire se tisse depuis son cœur, un fil d'or mène au descriptif.
- Les bords d'un territoire s'effilochent : l'étendue est approximative. C'est la règle de la charte (« zones floues, jamais de frontière inventée »). Sous chaque notice, une phrase dit la date et la base de cette étendue.
- « Remonter le temps » montre les royaumes présents à une date.
- Lien direct vers une notice, à mettre sous une vidéo : `/carte/royaumes/#empire-du-mali`.
- Une notice sans `valide: oui` ne paraît jamais en ligne. Aujourd'hui, aucune n'est validée : la carte en ligne reste celle des épisodes.

**Sources des notices.** Une partie vient des fiches déjà passées par le Vérificateur. Les autres ont été préparées par recherche : les sources ont été lues en extraits, pas en entier. Le Vérificateur doit les rouvrir avant validation.

## À décider

- « L'Afrique n'avait pas d'écriture » : points à placer sur la carte pour l'Égypte et le Cameroun.
- Épisodes prêts pour le 4 janvier 2027.
- Nom, adresse, contact et liens des réseaux : [À COMPLÉTER].

## Récits longs (23 décembre 2026, version adoptée)

Demande du fondateur : la vidéo courte donne l'essentiel, le site raconte l'histoire complète, comme un livre illustré. Plan validé avant le code.

| Sujet | Décision |
| --- | --- |
| Série | « Empires oubliés » seulement (`recits_longs: true` dans la fiche de la série). Un récit pour une autre série bloque la construction. |
| Fichier | Un fichier Markdown par récit, au même nom que l'épisode. |
| Adresse | `/episodes/nom/recit/` |
| Statut | `brouillon` ou `valide`. Un brouillon n'existe que sur l'ordinateur du fondateur : ni page, ni texte, ni image dans la version en ligne. |
| Page épisode | Inchangée, avec sa transcription. Un bouton s'ajoute sous le résumé. |
| Renvois | Chaque passage daté renvoie à une source numérotée, avec un lien. La construction le vérifie. |
| Incertitude | « débattu » en tirets, « incertain » en points : les mêmes traits que sur la page Sources. |
| Lecture | Fond de coton, sans 3D. Seule la bannière de couverture est en tissu 3D, comme sur l'épisode. |
| Menu du haut | Il défile avec la couverture. La barre de lecture le remplace : chapitre, sommaire, temps restant, fil d'or. |
| Carte et frise | Ordinateur : à côté du texte, elles suivent le chapitre. Téléphone et tablette : au début de chaque chapitre. |
| Carte | Les lieux et un fil dans l'ordre du texte. Aucune frontière, aucune étendue. |
| Hors périmètre | Aucun paiement, abonnement, compte ou contenu verrouillé. |

**Textes nouveaux, à valider.** « Comment lire ce récit » et ses quatre lignes, « Les historiens ne sont pas d'accord sur ce point. », « Les sources manquent ou se contredisent sur ce point. »
