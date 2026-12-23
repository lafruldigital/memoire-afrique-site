---
# Récit factice : le modèle à copier. Il n'est visible qu'avec « npm run dev ».
# Le nom du fichier est celui de l'épisode : demonstration-empires.md → /episodes/demonstration-empires/recit/
statut: brouillon                    # puis valide, quand vous avez tout relu
demonstration: true                  # à effacer dans un vrai récit

region: "Région factice"
chapeau: "Texte factice. Deux ou trois phrases annoncent l'histoire, sans tout dire. Elles donnent envie de tourner la page."
periode:                             # facultatif : sinon, celle de l'épisode

video_longue: { type: aucune, url: } # facultatif : youtube ou fichier. Rien ne s'affiche sans vidéo.

# Tous les lieux du récit, une seule fois. Les lieux de l'épisode sont déjà connus.
lieux:
  - { nom: "Lieu factice C", lat: 23.4, lon: -2.6, conteste: true }   # emplacement discuté
  - { nom: "Lieu factice D", lat: 25.2, lon: 14.6 }
  - { nom: "Lieu factice E", lat: 29.6, lon: 30.6 }

# Un bloc par chapitre, avec le même titre que dans le texte.
chapitres:
  - titre: "Un premier chapitre factice"
    periode: { debut: 100, fin: 190, libelle: "Date factice n° 1" }
    lieux: ["Lieu factice A"]
  - titre: "La carte et la frise changent"
    periode: { debut: 180, fin: 270, libelle: "Date factice n° 2" }
    lieux: ["Lieu factice A", "Lieu factice B"]
    images:
      - fichier: ../episodes/images/djingareyber-caillie.jpg
        alt: "Gravure : le long mur crénelé d'une mosquée, une tour ronde et un minaret. Devant, un cavalier, un homme et son dromadaire, des huttes rondes."
        legende: "« Esquisse du plan de la grande mosquée de Temboctou et vue prise à l'est-nord-est », détail. Gravure du Journal d'un voyage à Temboctou de René Caillié, 1830. Rijksmuseum."
        credit: "Rijksmuseum, 1830"
        licence: "CC0, domaine public"
        source: "https://commons.wikimedia.org/wiki/File:Gezicht_op_en_plattegrond_van_de_Djinguereber-moskee_te_Timboektoe,_RP-P-2018-3756.jpg"
        retouche: "Recadrée et teintée pour le site."
        centre: "78% 60%"
  - titre: "Un fait débattu, un fait incertain"
    periode: { debut: 290, fin: 370, libelle: "Date factice n° 3" }
    lieux: ["Lieu factice B", "Lieu factice C", "Lieu factice D"]
  - titre: "Le dernier chapitre factice"
    periode: { debut: 390, fin: 460, libelle: "Date factice n° 4" }
    lieux: ["Lieu factice D", "Lieu factice E"]
    images:
      - fichier: ../archives/images/tables-tombouctou.jpg
        alt: "Deux feuillets de manuscrit aux bords usés : des tableaux de signes en écriture arabe, à l'encre noire et rouge."
        legende: "Tables d'astronomie. Manuscrit 2163 de l'Institut Ahmed-Baba, Tombouctou, photographié en 2007."
        credit: "Mission EurAstro, 2007"
        licence: "Domaine public"
        source: "https://commons.wikimedia.org/wiki/File:Timbuktu-manuscripts-astronomy-tables.jpg"
        retouche: "Recadrée pour le site."
        centre: "25% 30%"

# Les sources, dans l'ordre de leurs numéros : la première est [1], la deuxième [2].
sources:
  - titre: "Source factice n° 1"
    auteur: "Auteur factice"
    annee: "Année"
    url: "https://example.org/source-1"
    appuie: "Texte factice : le fait précis que cette source permet de vérifier."
  - titre: "Source factice n° 2, avec un titre plus long pour voir le retour à la ligne"
    auteur: "Autre auteur factice"
    annee: "Année"
    url: "https://example.org/source-2"
    appuie: "Texte factice : un second fait vérifiable."
  - titre: "Source factice n° 3"
    auteur: "Institution factice"
    annee: "Année"
    url: "https://example.org/source-3"
corrections: []                      # après publication : - { date: 2027-02-01, avant: "…", apres: "…" }
---

## Un premier chapitre factice

Texte factice. Voici l'ouverture d'un récit. Un chapitre court tient en trois à six paragraphes. Il pose un lieu, une personne ou une question, puis il avance. La première lettre est plus grande, comme dans un livre ancien.

Texte factice. Un fait important renvoie à sa source : le petit numéro, à la fin de cette phrase, s'ouvre sur place [1]. Quand deux sources disent la même chose, les deux numéros se suivent [1, 2]. Touchez-les : la source paraît sans quitter la page.

Texte factice. Ce paragraphe plus long sert à juger du confort de lecture. Les lignes font environ soixante-cinq signes sur un ordinateur, et une quarantaine sur un téléphone. L'interligne laisse respirer le texte. Les lettres des langues africaines s'affichent aussi : ɛ, ɔ, ɖ, ŋ, Ɛ, Ɔ, Ɖ, Ŋ. Le fond de coton repose les yeux, et rien ne bouge pendant que vous lisez.

## La carte et la frise changent

Texte factice. En changeant de chapitre, la carte glisse vers les nouveaux lieux, et la frise avance. Sur un téléphone, chaque chapitre s'ouvre sur sa propre carte. Un fil relie les lieux, dans l'ordre où ils sont écrits [2].

[image 1]

Texte factice. L'image prend la place que vous lui donnez dans le texte. Sa légende, son crédit et sa licence sont toujours écrits dessous. L'image ci-dessus est une vraie archive, avec sa vraie légende : elle n'a aucun lien avec ce texte.

Texte factice. Une citation se présente ainsi :

> Citation factice. Une vraie citation renvoie toujours à sa source [3].

## Un fait débattu, un fait incertain

Texte factice. Certains faits ne sont pas sûrs, et le récit le dit. Voici un fait discuté [débattu : texte factice, qui explique en une phrase pourquoi les historiens ne sont pas d'accord] [2]. La mention s'ouvre comme une source.

Texte factice. Voici un autre fait, moins sûr encore [incertain]. Sans explication, une phrase générale s'affiche. Sur la carte, un lieu dont l'emplacement est discuté porte un cercle de points [1].

Texte factice. Un paragraphe de plus, pour garder une longueur réaliste. Les chapitres courts aident à reprendre la lecture : le sommaire reste à portée du pouce, et le fil d'or montre le chemin déjà parcouru.

## Le dernier chapitre factice

Texte factice. Le récit s'achève. Le dernier chapitre rappelle la question du début, puis il y répond [3].

[image 1]

Texte factice. Sous ce paragraphe viennent les sources, puis l'épisode suivant et la lettre.
