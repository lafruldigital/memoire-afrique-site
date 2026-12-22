# Préparer la mise en ligne

Rien de ce qui suit n'est fait. Chaque étape demande l'accord du fondateur. Le détail viendra à l'étape 8.

| Service | À faire | Où le résultat s'écrit |
| --- | --- | --- |
| Brevo | Créer le compte, vérifier l'expéditeur et le domaine, activer les e-mails transactionnels. Créer la liste « Lettre » et le modèle de confirmation (étiquette `optin`, lien `{{ params.DOIurl }}` à vérifier dans l'aide de Brevo). Créer une clé d'API. | `BREVO_LISTE` et `BREVO_MODELE` dans `wrangler.jsonc` ; secret `BREVO_CLE` |
| Brevo, vie privée | Couper le suivi des ouvertures et des clics, ou demander un accord séparé. Page de désinscription : `/lettre/desinscription/`. | page de confidentialité si cela change |
| Turnstile | Créer un widget pour le domaine. | clé publique dans `src/content/media/media.yaml` ; secret `TURNSTILE_SECRET` |
| Base D1 | Créer la base en Europe, puis appliquer `migrations/`. | `database_id` dans `wrangler.jsonc` |
| Cloudflare Access | Protéger `/gestion*` et n'autoriser que l'adresse du fondateur. | `ACCES_EQUIPE` et `ACCES_PUBLIC` dans `wrangler.jsonc` |
| Construction chaque nuit | Reconstruire le site pour ouvrir et fermer les votes au bon jour. | réglage du Worker |

`npm run pret` liste ce qui manque encore.
