import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Un épisode = un fichier Markdown dans src/content/episodes/.
// Un fichier mal rempli arrête la construction du site, avec un message en français.

const texte = (champ: string) => z.string({ error: `« ${champ} » est vide : écrivez un texte entre guillemets.` }).trim().min(1, `« ${champ} » est vide.`);
const texteOuVide = z.string().trim().nullish().transform((v) => v || null);
const nombreOuVide = z.union([z.number(), z.string()]).nullish().transform((v) => (v === null || v === undefined || v === '' ? null : String(v)));

const adresse = z.string().trim().nullish().transform((v) => v || null)
  .refine((v) => v === null || /^https:\/\/[^\s]+$/.test(v), 'l’adresse doit commencer par https://');

/** Retire les lignes laissées vides dans le modèle, par exemple « sources: [ { titre: , auteur: } ] ». */
const sansLignesVides = <T extends z.ZodType>(ligne: T) =>
  z.preprocess(
    (v) => (Array.isArray(v) ? v.filter((l) => l && typeof l === 'object' && Object.values(l).some((x) => x !== null && x !== '')) : (v ?? [])),
    z.array(ligne),
  );

/** Un champ mal orthographié bloque, avec son nom. */
const champs = <T extends z.ZodRawShape>(forme: T) =>
  z.strictObject(forme, {
    error: (e) => (e.code === 'unrecognized_keys' ? `champ inconnu : « ${(e.keys as string[]).join(' », « ')} ». Vérifiez son orthographe.` : undefined),
  });

const A_REMPLIR = /\[À COMPLÉTER\]|texte de démonstration/i;

const centre = z.string().regex(/^\d{1,3}% \d{1,3}%$/, '« centre » s’écrit « 50% 90% ».').nullish().or(z.literal('')).transform((v) => v || '50% 50%');

/** Un document affiché : jamais sans légende, crédit, licence ni source. */
const document = <T extends z.ZodType>(fichier: T) => ({
  fichier, alt: texte('alt'), legende: texte('legende'), credit: texte('credit'), licence: texte('licence'),
  source: z.url({ error: 'donnez l’adresse de la page où l’on peut vérifier l’image.' }), retouche: texteOuVide, centre,
});

// Les archives des autres pages : une fiche par document, avec les mêmes obligations que pour un épisode.
const archives = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/archives' }),
  schema: ({ image }) => champs({
    ...document(image()),
    pages: texte('pages'), // où le document paraît, pour la liste des images
  }),
});

const episodes = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/episodes' }),
  schema: ({ image }) =>
    champs({
      titre: texte('titre'),
      serie: texte('serie'),
      numero: z.number({ error: '« numero » doit être un nombre, par exemple 1.' }).int().min(0),
      statut: z.enum(['bientot', 'publie'], { error: '« statut » doit être « bientot » ou « publie ».' }),
      date_publication: z.coerce.date({ error: '« date_publication » doit s’écrire 2027-01-04.' }).nullish().or(z.literal('')).transform((v) => v || null),
      periode: champs({
        debut: z.number({ error: '« debut » doit être une année ; négative avant notre ère, par exemple -2500.' }),
        fin: z.number({ error: '« fin » doit être une année ; négative avant notre ère.' }),
        libelle: texte('periode › libelle'),
      }).refine((p) => p.debut <= p.fin, 'la période commence après sa fin.'),
      // Facultatif : plusieurs dates sur la frise au lieu d'une seule période.
      reperes: sansLignesVides(champs({ annee: z.number(), libelle: texte('reperes › libelle'), lieu: texteOuVide })),
      lieux: sansLignesVides(champs({
        nom: texte('lieux › nom'),
        lat: z.number({ error: '« lat » doit être un nombre.' }).min(-90).max(90),
        lon: z.number({ error: '« lon » doit être un nombre.' }).min(-180).max(180),
        conteste: z.boolean().default(false),
      })),
      personnes: z.array(z.string()).nullish().transform((v) => v ?? []),
      resume: texte('resume'),
      verdict: z.enum(['mythe', 'realite', 'plus-complique'], { error: '« verdict » doit être « mythe », « realite » ou « plus-complique ».' }).nullish().transform((v) => v ?? null),
      image: champs({
        fichier: z.preprocess((v) => v || undefined, image().optional()),
        alt: texteOuVide,
        credit: texteOuVide,
        licence: texteOuVide,
        // Ce que montre le document, avec son titre et sa date.
        legende: texteOuVide,
        // La page où l'on peut vérifier l'image et sa licence.
        source: adresse,
        // Ce que nous avons changé : recadrage, teinte.
        retouche: texteOuVide,
        // Le point à garder quand l'image est coupée, par exemple « 50% 90% ».
        centre,
        // Épisode à plusieurs dates : le lieu du document. L'image ne paraît qu'à ce point de la frise.
        repere: texteOuVide,
      }).nullish(),
      video: champs({
        type: z.enum(['tiktok', 'youtube', 'fichier', 'aucune'], { error: '« video › type » doit être tiktok, youtube, fichier ou aucune.' }),
        url: texteOuVide,
      }).default({ type: 'aucune', url: null }),
      reseaux: champs({ tiktok: adresse, instagram: adresse, facebook: adresse }).partial().nullish(),
      sources: sansLignesVides(champs({
        titre: texte('sources › titre'),
        auteur: texteOuVide,
        annee: nombreOuVide,
        url: adresse,
        appuie: texteOuVide,
      })),
      corrections: sansLignesVides(champs({
        date: z.coerce.date({ error: '« corrections › date » doit s’écrire 2027-01-04.' }),
        avant: texte('corrections › avant'),
        apres: texte('corrections › apres'),
      })),
      // Réservé à l'épisode fictif de test : jamais affiché sur le site en ligne.
      demonstration: z.boolean().default(false),
    }).superRefine((e, ctx) => {
      const bloque = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message });
      if (e.image?.fichier) {
        if (!e.image.credit) bloque(['image', 'credit'], 'une image sans crédit ne peut pas être affichée.');
        if (!e.image.licence) bloque(['image', 'licence'], 'indiquez la licence de l’image ou l’autorisation écrite.');
        if (!e.image.source) bloque(['image', 'source'], 'donnez l’adresse de la page où l’on peut vérifier l’image et sa licence.');
        if (!e.image.legende) bloque(['image', 'legende'], 'dites ce que montre l’image : titre du document, auteur, date.');
        if (!e.image.alt) bloque(['image', 'alt'], 'décrivez l’image en une phrase, pour les personnes qui ne la voient pas.');
      }
      if (e.video.type === 'tiktok' && e.video.url && !/tiktok\.com\/.*\/video\/\d+/.test(e.video.url)) {
        bloque(['video', 'url'], 'collez l’adresse longue de la vidéo TikTok, celle qui contient /video/ suivi de chiffres.');
      }
      if (e.statut !== 'publie' || e.demonstration) return;
      if (!e.date_publication) bloque(['date_publication'], 'un épisode publié a besoin de sa date, par exemple 2027-01-04.');
      if (A_REMPLIR.test(e.periode.libelle)) bloque(['periode', 'libelle'], 'il reste un texte à compléter.');
      if (A_REMPLIR.test(e.resume)) bloque(['resume'], 'il reste un texte de démonstration.');
      if (e.sources.length === 0) bloque(['sources'], 'un épisode publié a besoin d’au moins une source.');
      if (e.lieux.length === 0) bloque(['lieux'], 'un épisode publié a besoin d’au moins un lieu, pour la carte.');
      if (e.video.type !== 'aucune' && !e.video.url) bloque(['video', 'url'], 'l’adresse de la vidéo manque. Sans vidéo, écrivez « type: aucune ».');
    }),
});

const series = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/series' }),
  schema: champs({
    nom: texte('nom'),
    ordre: z.number(),
    presentation: texte('presentation'),
    // Vrai si le titre d'un épisode est une idée reçue : il s'affiche alors entre guillemets.
    idee_recue: z.boolean().default(false),
    // Nombre de motifs superposés sur un carreau : 2 donne un carreau plus haut.
    motifs: z.number().int().min(1).max(3).default(1),
    // Vrai si les épisodes de la série peuvent avoir un récit long.
    recits_longs: z.boolean().default(false),
  }),
});

// Les informations du média : une adresse valable, ou « [À COMPLÉTER] » en attendant.
const aVenir = '[À COMPLÉTER]';
const lien = z.string().trim().nullish().transform((v) => v || null)
  .refine((v) => v === null || v === aVenir || /^https:\/\/[^\s]+$/.test(v), 'l’adresse doit commencer par https://');
const media = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/media' }),
  schema: champs({
    nom: texte('nom'),
    editeur: texte('editeur'),
    directeur_publication: texte('directeur_publication'),
    adresse: texte('adresse'),
    telephone: texteOuVide,
    siret: nombreOuVide,
    email: texte('email').refine((v) => v === aVenir || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), '« email » n’est pas une adresse e-mail.'),
    reseaux: champs({ tiktok: lien, instagram: lien, facebook: lien }),
    turnstile: texteOuVide,
    hebergeur: champs({ nom: texte('hebergeur › nom'), adresse: texte('hebergeur › adresse'), telephone: texte('hebergeur › telephone'), site: lien }),
  }),
});

// Un vote = un fichier. Le fondateur choisit les sujets.
const jour = (champ: string) => z.coerce.date({ error: `« ${champ} » doit s’écrire 2027-01-10.` }).transform((d) => d.toISOString().slice(0, 10));
const votes = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/votes' }),
  schema: champs({
    question: texte('question'),
    ouverture: jour('ouverture'),
    fermeture: jour('fermeture'),
    choix: z.array(champs({ id: z.string().regex(/^[a-z0-9-]{1,40}$/, '« choix › id » : lettres minuscules sans accent, chiffres et tirets.'), titre: texte('choix › titre') }))
      .min(2, 'un vote a besoin d’au moins deux sujets.').max(6, 'six sujets au plus, pour rester lisible.')
      .refine((c) => new Set(c.map((x) => x.id)).size === c.length, 'deux sujets portent le même « id ».'),
    demonstration: z.boolean().default(false),
  }).refine((v) => v.ouverture <= v.fermeture, 'le vote ferme avant d’ouvrir.'),
});

// Le quiz : des affirmations tirées des épisodes, validées une à une par le fondateur.
const ouiNon = z.union([z.boolean(), z.enum(['oui', 'non'])], { error: '« valide » doit être oui ou non.' }).transform((v) => v === true || v === 'oui');
const quiz = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/quiz' }),
  schema: champs({
    demonstration: z.boolean().default(false),
    questions: z.array(champs({
      id: z.string().regex(/^[a-z0-9-]{1,60}$/, '« id » : lettres minuscules sans accent, chiffres et tirets.'),
      episode: texte('episode'),
      affirmation: texte('affirmation').max(140, '« affirmation » : 140 caractères au plus.'),
      reponse: z.enum(['mythe', 'realite', 'plus-complique'], { error: '« reponse » doit être mythe, realite ou plus-complique.' }),
      explication: texte('explication').max(420, '« explication » : 420 caractères au plus.'),
      sources: z.array(champs({ titre: texte('sources › titre'), url: adresse })).min(1, 'chaque question a besoin d’au moins une source.'),
      valide: ouiNon.default(false),
      // « image: oui » : le document de l'épisode paraît après la réponse, s'il parle bien de la question.
      image: ouiNon.default(false),
    })),
  }),
});

// Une mise en avant sur l'accueil, programmée entre deux dates.
const misesEnAvant = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/mises-en-avant' }),
  schema: champs({
    titre: texte('titre'),
    texte: texte('texte'),
    du: jour('du'),
    au: jour('au'),
    lien: z.string().regex(/^(\/|https:\/\/)/, '« lien » commence par / pour une page du site, ou par https://').nullish().transform((v) => v || null),
    libelle: texteOuVide,
    brouillon: ouiNon.default(false),
    demonstration: z.boolean().default(false),
  }).refine((m) => m.du <= m.au, 'la mise en avant finit avant de commencer.').refine((m) => !m.lien || m.libelle, 'écrivez aussi « libelle », le texte du lien.'),
});

// Les cartes à thèmes : une carte par fichier, une notice par territoire, écriture ou route.
const point = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)], { error: 'un point s’écrit [longitude, latitude].' });
const cartes = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/cartes' }),
  schema: champs({
    titre: texte('titre'),
    onglet: texte('onglet'), // le nom court, dans les onglets
    ordre: z.number(),
    presentation: texte('presentation'),
    description: texte('description'), // pour les moteurs de recherche
    objet: champs({ un: texte('objet › un'), plusieurs: texte('objet › plusieurs'), feminin: ouiNon.default(false) }), // « royaume », « royaumes »
    moments: z.boolean().default(false), // une date d'apparition plutôt qu'une durée
    note: texte('note'), // ce que la carte montre, et ce qu'elle ne prétend pas montrer
    demonstration: z.boolean().default(false),
    notices: z.array(champs({
      id: z.string().regex(/^[a-z0-9-]+$/, '« id » : lettres minuscules, chiffres et tirets seulement.'),
      nom: texte('nom'),
      court: texteOuVide, // sur la carte, quand le nom est long
      teinte: z.enum(['indigo', 'terre', 'or', 'olive', 'prune', 'sable'], { error: '« teinte » : indigo, terre, or, olive, prune ou sable.' }),
      periode: champs({ debut: z.number(), fin: z.number(), libelle: texte('periode › libelle') }).refine((p) => p.debut <= p.fin, 'la période commence après sa fin.'),
      aujourdhui: texteOuVide, // les pays actuels
      texte: texte('texte').max(620, '« texte » : 620 caractères au plus, environ quatre phrases.'),
      reperes: z.array(champs({ quand: texte('reperes › quand'), quoi: texte('reperes › quoi') })).max(5, 'cinq repères au plus.').default([]),
      debattu: texteOuVide,
      // Quelques signes, pour une écriture. Ils sont affichés avec une police libre, à titre d'illustration (src/styles/signes.css).
      signes: z.object({ texte: z.string(), droite: z.boolean().default(false), legende: texte('signes › legende') }).nullish(),
      // Le premier lieu est le centre : c'est lui qui porte le nom sur la carte.
      lieux: z.array(champs({ nom: texte('lieux › nom'), lon: z.number().min(-180).max(180), lat: z.number().min(-90).max(90), role: texteOuVide, conteste: z.boolean().default(false) })).min(1, 'donnez au moins un lieu.'),
      // Le tour approximatif du territoire. La source qui le justifie est obligatoire.
      etendue: z.array(point).min(4, '« etendue » : quatre points au moins.').nullish(),
      etendue_dit: texteOuVide, // la phrase sous la carte : quand, et d'après quoi
      route: z.boolean().default(false), // relie les lieux dans l'ordre, par un fil
      episode: texteOuVide,
      archive: texteOuVide, // une fiche de src/content/archives/
      sources: z.array(champs({ titre: texte('sources › titre'), url: adresse })).min(2, 'deux sources au moins.'),
      valide: ouiNon.default(false), // rien ne paraît en ligne sans l'accord du fondateur
    }).refine((n) => !n.etendue || n.etendue_dit, 'une étendue doit dire sa date et sa source, dans « etendue_dit ».')).min(1),
  }),
});

// Un récit long = un fichier, au même nom que son épisode. Le texte est sous l'en-tête ; un titre « ## » ouvre un chapitre.
const annees = (champ: string) => champs({
  debut: z.number({ error: `« ${champ} › debut » doit être une année ; négative avant notre ère.` }),
  fin: z.number({ error: `« ${champ} › fin » doit être une année ; négative avant notre ère.` }),
  libelle: texte(`${champ} › libelle`),
}).refine((p) => p.debut <= p.fin, 'la période commence après sa fin.');
const recits = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/recits' }),
  schema: ({ image }) => champs({
    statut: z.enum(['brouillon', 'valide'], { error: '« statut » doit être « brouillon » ou « valide ».' }),
    demonstration: z.boolean().default(false), // jamais en ligne, même validé
    region: texte('region'),
    chapeau: texte('chapeau').max(320, '« chapeau » : 320 caractères au plus, deux ou trois phrases.'),
    periode: annees('periode').nullish(), // vide : celle de l'épisode
    video_longue: champs({
      type: z.enum(['youtube', 'fichier', 'aucune'], { error: '« video_longue › type » doit être youtube, fichier ou aucune.' }),
      url: texteOuVide,
    }).nullish(),
    lieux: sansLignesVides(champs({
      nom: texte('lieux › nom'),
      lat: z.number({ error: '« lat » doit être un nombre.' }).min(-90).max(90),
      lon: z.number({ error: '« lon » doit être un nombre.' }).min(-180).max(180),
      conteste: z.boolean().default(false),
    })),
    chapitres: sansLignesVides(champs({
      titre: texte('chapitres › titre'),
      periode: annees('chapitres › periode'),
      lieux: z.array(z.string()).nullish().transform((v) => v ?? []),
      images: sansLignesVides(champs(document(image()))),
    })),
    sources: sansLignesVides(champs({ titre: texte('sources › titre'), auteur: texteOuVide, annee: nombreOuVide, url: adresse, appuie: texteOuVide })),
    corrections: sansLignesVides(champs({
      date: z.coerce.date({ error: '« corrections › date » doit s’écrire 2027-01-04.' }), avant: texte('corrections › avant'), apres: texte('corrections › apres'),
    })),
  }).refine((r) => !r.video_longue || r.video_longue.type === 'aucune' || r.video_longue.url, 'l’adresse de la vidéo longue manque. Sans vidéo, effacez « video_longue ».'),
});

export const collections = { archives, cartes, episodes, series, media, votes, quiz, misesEnAvant, recits };
