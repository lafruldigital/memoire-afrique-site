# Rapport de contrôle, étape 7

Mesuré le 22 décembre 2026, sur un ordinateur de test, avec le site construit comme pour la mise en ligne. Les chiffres seront refaits sur la vraie adresse à l'étape 8.

## Couleurs, typographie et cartes à thèmes (version adoptée)

Mesuré le 22 décembre 2026, une mesure par page (Lighthouse mobile, 90 demandés). Les notices ont été validées dans la copie de mesure seulement.

| Page | Vitesse sans la 3D | Contenu principal | Poids |
| --- | --- | --- | --- |
| Accueil | 99 | 2,0 s | 290 Ko |
| Carte des royaumes | 99 | 2,0 s | 284 Ko |
| Carte des écritures | 100 | 1,8 s | 203 Ko |
| Carte des routes | 100 | 1,7 s | 202 Ko |
| Carte des épisodes | 99 | 2,0 s | 310 Ko |
| Épisode | 99 | 2,0 s | 251 Ko |
| Frise | 100 | 1,6 s | 241 Ko |
| Quiz | 100 | 0,9 s | 130 Ko |

- Avec la 3D : accueil, carte des épisodes et épisode 99, routes 100 (une mesure chacune).
- Carte des royaumes avec la 3D : une première mesure donnait 95. Quatre essais de plus : 94 en médiane, 81 au pire, un essai raté. Les territoires sont maintenant calculés par petits morceaux : 99 en médiane, 97 au pire, sur quatre mesures.
- Formats : dix tailles, de 320 × 568 à 2560 × 1300, debout et couché. Aucun débordement. Deux défauts trouvés et corrigés : un titre coupé au milieu d'un mot sur tablette (page épisode), une frise trop serrée sur tablette couchée.
- Accessibilité : 128 contrôles automatiques à 320, 360, 768 et 1440 px, aucun défaut.
- Contraste des textes sur le tissu : 4,7 au plus bas pour 4,5 demandés. Noms de lieux sur les cartes : 6,9 au plus bas.
- Cartes : souris, doigt, clavier, Échap, adresse directe, sans JavaScript et animations réduites, vérifiés.
- Défauts trouvés à la relecture et corrigés : une recherche sans résultat ouverte par un lien affichait tous les épisodes ; sur téléphone, « retour » quittait la carte au lieu de fermer la notice.
- La version sans maquette n'affiche aucune notice non validée. Vérifié sur une construction complète.
- Pas encore vérifié : un vrai téléphone, une vraie tablette, Safari, Firefox.

## Le même niveau partout (version adoptée)

Mesuré le 22 décembre 2026, une mesure par page (Lighthouse mobile, 90 demandés).

| Page | Vitesse sans la 3D | Avec la 3D | Contenu principal | Poids |
| --- | --- | --- | --- | --- |
| Accueil | 99 | non remesuré | 2,0 s | 350 Ko |
| Épisode | 99 | non remesuré | 2,3 s | 311 Ko |
| Séries | 95 | 94 | 1,9 s | 266 Ko |
| Une série | 98 | 94 | 2,0 s | 312 Ko |
| Frise | 99 | 98 | 2,1 s | 360 Ko |
| Carte | 99 | 92 | 2,1 s | 362 Ko |
| Quiz | 100 | 93 | 0,9 s | 215 Ko |
| Recherche | 100 | sans objet | 1,9 s | 255 Ko |
| Proposez un sujet | 100 | sans objet | 1,8 s | 178 Ko |
| Lettre | 100 | sans objet | 1,5 s | 156 Ko |
| Sources, À propos, Partenariats | 100 | sans objet | 1,7 s au plus | 194 Ko au plus |

- JavaScript : 42 Ko au plus, pour 100 Ko permis. Saut de page : 0,001 au plus.
- Accessibilité : 96 contrôles automatiques à 320, 360, 768 et 1440 px, aucun défaut. Clavier et version sans JavaScript vérifiés sur les 18 pages.
- Contraste des textes sur le tissu : 4,64 au plus bas pour 4,5 demandés. Noms de lieux de la carte : 8,3 au plus bas.
- Lettre : refus, panne puis envoi réussi, vérifiés avec un serveur simulé, sur ordinateur et téléphone.
- Pas encore vérifié : un vrai téléphone, Safari, Firefox, et les légendes par le Vérificateur.

## Version adoptée : archives et geste signature

Le geste « l'archive se tisse » et les cinq changements, mesurés le 22 décembre 2026 sur l'ordinateur de test, sans carte graphique.

| Page | Vitesse sans la 3D | Vitesse avec la 3D | Au plus bas avec la 3D | Contenu principal | Poids |
| --- | --- | --- | --- | --- | --- |
| Accueil | 99 (6 mesures) | 93 (8 mesures) | 85 | 2,3 s au plus | 344 Ko |
| Épisode | 98 (2) | 95 (3) | 95 | 2,2 s au plus | 308 Ko |
| Carte, Frise, Séries | 100 (1 chacune) | non remesuré | | 1,7 s au plus | 327 Ko au plus |

| Point | Avant | Après |
| --- | --- | --- |
| Vraies images sur l'accueil | 0 | 3 archives |
| Bouton « Lire la vidéo » sans défiler | non | oui, aux 8 tailles, de 360 × 640 à 1920 × 1080 |
| Éléments cousus sur l'accueil | 15 | 2 |
| Éléments cousus sur la frise | 19 | 1 |

- Accessibilité : 96 contrôles automatiques, aucun défaut. Contraste des textes : 4,64 au plus bas pour 4,5 demandés.
- Le geste marche avec et sans 3D. Sans JavaScript ou avec les animations réduites, l'image est nette tout de suite.
- Le dessin de l'accueil demande plus à la carte graphique qu'avant : environ 30 % de plus par image sur l'ordinateur de test. Au repos, l'archive se redessine une image sur deux. À vérifier sur un vrai téléphone.

## Pages en 3D

Sept pages sont passées en 3D après ce rapport, puis tout le site a reçu une nouvelle navigation, des boutons animés et une entrée avec le sceau. Mesures refaites le même jour sur la dernière version (Lighthouse mobile, 90 demandés) :

| Page | Vitesse avec la 3D | Au plus bas | Vitesse sans la 3D | Contenu principal | Saut de page |
| --- | --- | --- | --- | --- | --- |
| Accueil (10 mesures) | 93 | 82 | 99 | 0,9 s, 2,7 s dans 3 mesures sur 10 | 0,003 |
| Carte (2) | 93 | 92 | 100 | 2,0 s au plus | 0,002 |
| Frise (1) | 94 | 94 | 100 | 0,9 s | 0,001 |
| Épisode (5) | 95 | 88 | 100 | 1,9 s au plus | 0,001 |
| Séries (2) | 94 | 93 | non remesuré | 0,8 s | 0 |
| Une série (2) | 95 | 94 | non remesuré | 0,9 s | 0 |
| Quiz (6) | 93 | 86 | 100 | 1,8 s au plus | 0,001 |

« Vitesse » est la note médiane. Les notes « avec la 3D » varient d'un essai à l'autre, car l'ordinateur de test doit simuler la carte graphique. Un appareil sans carte graphique, comme les serveurs de test, reçoit la version sans 3D.

- JavaScript compressé : de 19 à 22 Ko sur les pages en 3D, pour 100 Ko permis.
- Contraste des textes sur le tissu : 4,55 au plus bas pour 4,5 demandés. Noms de lieux de la carte : 11,7 au plus bas.
- Animations aux trois tailles : A1 1,1 s, A2 400 ms, A3 200 ms, A5 suit le défilement, A6 800 ms.

**Limite importante.** L'ordinateur de test n'a pas de carte graphique. La note « avec la 3D » compte tout le travail de la page, mais pas le dessin fait par la carte graphique. La fluidité et la batterie sont à mesurer sur de vrais téléphones.

**Entrée, menu et boutons.** Le sceau arrive au bon endroit dans le menu aux trois tailles. Un clic ou une touche termine l'entrée. Elle ne se joue qu'une fois par session, jamais si les animations sont réduites ni sans JavaScript. Les 51 boutons des 12 pages testées réagissent au survol. Le menu se ferme au clavier et rend sa place au bouton. Envoi refusé, en attente et réussi : vérifiés avec un serveur simulé.

Vérifié aussi : clavier, partie de quiz complète au clavier, réponse invisible avant le choix, clic sur un lieu, sans JavaScript, animations réduites, « Voir en liste », 48 épisodes, accueil sans aucun épisode publié.

La suite décrit les mesures de l'étape 7, avec les anciennes versions de ces pages.

## Résultat

| Exigence | Seuil | Mesuré | Atteint |
| --- | --- | --- | --- |
| Vitesse, Lighthouse mobile | 90 ou plus | 96 au plus bas, 100 sur 13 pages sur 14 | Oui |
| Affichage du contenu principal | moins de 2,5 s | 1,9 s au plus | Oui |
| Saut de mise en page | aucun | 0,005 au plus (limite recommandée : 0,1) | Oui |
| JavaScript de l'accueil, compressé | moins de 100 Ko | 2,8 Ko | Oui |
| Accessibilité, règles WCAG A et AA | aucun défaut | aucun défaut détecté sur 96 contrôles | Oui |
| Les 8 animations à 360, 768 et 1440 px | toutes | 8 sur 8, aux trois tailles | Oui |
| Images par seconde | 60 | de 51 à 57, processeur ralenti 4 fois | Presque |
| Une image de partage et une adresse par épisode, plan du site | présents | présents | Oui |
| Cookies et requêtes extérieures avant un geste du visiteur | aucun | aucun | Oui |

## Vitesse, page par page

Lighthouse 13.9.1, téléphone et réseau 4G lent simulés. Quand une page est mesurée plusieurs fois, le tableau donne le moins bon résultat.

| Page | Mesures | Vitesse | Accessibilité | Bonnes pratiques | Référencement | Contenu principal | Saut de page | Poids |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Accueil | 6 | 96 | 100 | 100 | 100 | 1,9 s | 0,000 | 227 Ko |
| Page d’épisode | 2 | 100 | 100 | 100 | 100 | 1,7 s | 0,001 | 227 Ko |
| Séries | 1 | 100 | 100 | 100 | 100 | 1,2 s | 0,000 | 101 Ko |
| Une série | 1 | 100 | 100 | 100 | 100 | 1,4 s | 0,000 | 149 Ko |
| Frise | 1 | 100 | 100 | 100 | 100 | 0,8 s | 0,001 | 297 Ko |
| Carte | 1 | 100 | 100 | 100 | 100 | 1,7 s | 0,002 | 233 Ko |
| Recherche | 1 | 100 | 100 | 100 | 100 | 1,8 s | 0,001 | 225 Ko |
| Quiz | 3 | 100 | 100 | 100 | 100 | 0,9 s | 0,001 | 103 Ko |
| Sources et corrections | 1 | 100 | 100 | 100 | 100 | 0,8 s | 0,000 | 96 Ko |
| Lettre | 1 | 100 | 100 | 100 | 100 | 0,8 s | 0,000 | 95 Ko |
| Proposez un sujet | 1 | 100 | 100 | 100 | 100 | 1,2 s | 0,001 | 106 Ko |
| À propos | 1 | 100 | 100 | 100 | 100 | 1,1 s | 0,002 | 99 Ko |
| Partenariats | 1 | 100 | 100 | 100 | 100 | 0,8 s | 0,000 | 95 Ko |
| Mentions légales | 1 | 100 | 100 | 100 | 100 | 0,8 s | 0,000 | 96 Ko |

## Animations

| N° | Durée demandée | Durée mesurée |
| --- | --- | --- |
| A1, première visite | 1,2 s au plus, une fois par session | 0,93 s, absente à la deuxième visite |
| A2, défilement | 400 ms | 400 ms |
| A3, survol ou carreau au centre | 200 ms | 200 ms |
| A4, ouverture d'un épisode | 450 ms | 450 ms |
| A5, frise | suit le défilement | suit le défilement |
| A6, carte | 800 ms | 800 ms |
| A7, recherche | 300 ms | 300 ms |
| A8, carreaux « Bientôt » | boucle lente | active, à l'écran seulement |

Fluidité pendant 4 secondes de défilement, processeur ralenti 4 fois, sans carte graphique : accueil 57 images par seconde, frise avec 48 épisodes 57, Toile avec 48 épisodes 51. Un vrai téléphone a une carte graphique : à confirmer dessus.

## Accès pour tous

- 18 pages contrôlées à 320, 360, 768 et 1440 px, au repos et après une action (réponse au quiz, erreur de formulaire, choix sur la carte) : aucun défaut détecté, aucun débordement, aucun texte sous 16 px.
- Contrastes mesurés sur l'image affichée, neuf pages : 4,69 au plus bas pour 4,5 demandés.
- Clavier : tous les éléments s'atteignent, avec un contour visible.
- Sans JavaScript : toutes les pages se lisent, les épisodes s'ouvrent et aucun bouton sans effet n'est affiché.
- Avec « réduire les animations » : aucune animation ne joue.
- L'outil automatique ne détecte pas tout. Une lecture par une personne qui utilise un lecteur d'écran reste utile.

## Formulaires et sécurité

- Inscription, proposition, vote et page de gestion : 12 tests sur 12, sur le moteur de Cloudflare en local. Brevo, Turnstile et la connexion du fondateur sont remplacés par des imitations. La confirmation et la désinscription passent par Brevo : elles restent à tester avec le vrai compte.
- Quiz : partie complète jouée jusqu'au score et au partage.
- En-têtes de sécurité : seuls les scripts du site s'exécutent ; le site ne peut pas être affiché dans une autre page.
- Dépendances : aucune faille connue au 22 décembre 2026 (`npm audit`).
- Aucun secret dans le code.

## Ajouter un épisode

Un seul fichier ajouté : l'épisode apparaît sur l'accueil, dans sa série, sur la frise, sur la carte, dans la recherche et dans le plan du site. Son image de partage se crée toute seule.

## Défauts trouvés et corrigés

1. Le quiz sautait au chargement : vitesse 77, puis 100 après correction. Vérifié pour chaque question possible.
2. La frise saccadait avec 48 épisodes : 27 images par seconde, puis 57.
3. Les pages n'avaient ni image de partage, ni plan du site, ni en-têtes de sécurité.
4. Un outil de construction avait une faille connue, sans effet pour les visiteurs : version corrigée installée.

## Pas encore vérifié

- Un vrai téléphone, et les navigateurs Safari et Firefox.
- La lecture d'une vraie vidéo TikTok.
- L'envoi réel d'un e-mail par Brevo et le vrai contrôle Turnstile.
- Le test des 5 personnes : trouver un épisode en moins de 30 secondes.
- La double authentification sur les comptes Cloudflare et GitHub, à activer par le fondateur.

## Récits longs (23 décembre 2026)

Mesures faites en local, sur un récit factice.

| Contrôle | Résultat |
| --- | --- |
| Vitesse sur téléphone (Lighthouse) | 100 sur les trois dernières mesures, 98 sur les quatre premières ; accessibilité, bonnes pratiques et référencement 100 |
| Contenu principal | de 1,1 à 2,3 s, pour 2,5 s au plus |
| Poids | 41 Ko de JavaScript, 321 Ko au total |
| Défilement, processeur ralenti 4 fois | 59 images par seconde sur téléphone, 54 sur ordinateur |
| Accès (axe, 320 à 1440 px, source ouverte ou fermée) | aucun défaut, aucun débordement, aucun texte sous 16 px |
| Contrastes calculés | 5,24 au plus bas pour 4,5 demandés |
| Gestes | 23 contrôles sur 23 : source, mention, sommaire, frise, carte, Échap, Tab |
| Sans JavaScript | tout se lit ; chaque chapitre a sa carte ; un numéro mène à la liste des sources |
| Animations réduites | aucune animation, aucun voile |
| Liens internes et ancres | aucun en défaut |
| Formats | dix, de 320 × 568 à 2560 × 1300 |
| Récit exigeant | neuf chapitres, titres longs, dates avant notre ère, vidéo longue, correction : mise en page tenue |

**Publication.** Quatre constructions d'essai :

- un vrai brouillon dont l'épisode est publié : ni page, ni texte, ni image dans la version en ligne ;
- un récit validé mais mal rempli : bloqué, avec six messages qui donnent le chapitre ;
- un récit pour « Mythe ou réalité ? » : bloqué ;
- un récit validé dont l'épisode est à venir : il attend, sans rien bloquer.

**Pas encore vérifié** : un vrai téléphone, Safari et Firefox, un lecteur d'écran, une vraie vidéo longue, un vrai récit.
