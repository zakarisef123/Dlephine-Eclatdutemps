# Bons cadeaux : mode d'emploi

## Activer l'espace privé (une seule fois)
> Fait le 1er décembre 2026 : la variable `VOUCHER_ADMIN_KEY` est définie dans Netlify (contexte production, fonctions).
> Pour changer le mot de passe : modifier sa valeur dans Netlify, puis redéployer le site (dernier changement : 1er décembre 2026).

1. Netlify > le site eclatdutemps.com > **Site configuration > Environment variables > Add a variable**.
2. Nom : `VOUCHER_ADMIN_KEY` ; valeur : un mot de passe long, gardé secret.
3. Redéployer le site (Deploys > Trigger deploy).
4. Ouvrir https://eclatdutemps.com/espace-bons-cadeaux.html et se connecter avec ce mot de passe.

Sans cette variable, les clientes peuvent déjà commander des bons (Delphine reçoit un e-mail à chaque commande),
mais l'espace privé affiche « pas encore activé ».

## Envoi du bon en PDF par e-mail (pièce jointe)
Quand Delphine émet un bon, l'espace privé génère le PDF et la fonction l'envoie à l'acheteur en pièce jointe
(copie cachée à Eclatdutemps@hotmail.com, réponses adressées à cette même adresse).
Cet envoi passe par Resend. Pour l'activer (une seule fois) :
1. Créer un compte gratuit sur https://resend.com (3 000 e-mails / mois gratuits).
2. Domains > Add domain > `eclatdutemps.com` > « Sign in to Cloudflare » pour ajouter automatiquement les
   enregistrements DNS (ou les copier à la main dans Cloudflare > DNS). Attendre le statut « Verified ».
3. API Keys > Create API key (permission « Sending access »), copier la clé `re_...`.
4. Netlify > Environment variables : ajouter `RESEND_API_KEY` = cette clé (contexte Production, scope Functions), puis redéployer.
Tant que ce n'est pas fait, l'acheteur reçoit un e-mail avec le lien du bon (PDF téléchargeable depuis la page du bon).
Adresse d'expédition par défaut : bons-cadeaux@eclatdutemps.com (modifiable avec la variable `MAIL_FROM`).

## Parcours
1. La cliente commande sur /bons-cadeaux.html : elle reçoit un e-mail de confirmation, Delphine un e-mail avec le détail.
2. Delphine encaisse le règlement (espèces ou TWINT).
3. Dans l'espace privé : « Paiement reçu : émettre et envoyer ». Le bon devient valable 12 mois et la cliente reçoit
   automatiquement le bon en PDF en pièce jointe (ou le lien du bon tant que Resend n'est pas activé).
4. Le jour du soin : « Marquer comme utilisé ».
5. Bon vendu sur place : formulaire « Créer un bon » en bas de l'espace privé.

## Modifier
- Prix des bons : `CATALOG` dans `netlify/functions/vouchers.mjs` et dans `gift.js` (garder les deux identiques).
- Durée de validité : `VALIDITY_MONTHS` dans ces deux mêmes fichiers.
- Conditions affichées : section « Conditions » de `bons-cadeaux.html` et `gift-vouchers.html`
  (les lignes `hidden data-a-completer` sont à compléter puis à rendre visibles).

## Paiement en ligne (plus tard)
Pour encaisser en ligne (carte et TWINT) : créer un compte Stripe, puis brancher Stripe Checkout sur la commande
(la fonction `vouchers.mjs` passerait le bon en « émis » à la réception du paiement). À faire seulement une fois le compte créé.

## E-mail de confirmation des rendez-vous
Quand une cliente réserve un créneau sur le site, elle reçoit automatiquement un e-mail
« Votre rendez-vous est confirmé » (soin, date, heure, paiement cash/TWINT, WhatsApp) avec le rendez-vous
en pièce jointe (.ics) à ajouter à son agenda. Les réponses à cet e-mail arrivent sur Eclatdutemps@hotmail.com.
Envoi par Resend avec la même variable `RESEND_API_KEY` que les bons cadeaux, depuis rendez-vous@eclatdutemps.com
(modifiable avec la variable `BOOKING_MAIL_FROM`). Tant que `RESEND_API_KEY` n'est pas configurée, c'est la réponse
automatique de FormSubmit (texte simple) qui est envoyée à la place. Code : `netlify/functions/slots.mjs`.

## Suivi Google Ads des commandes de bons cadeaux
Chaque commande envoyée depuis /bons-cadeaux.html ou /gift-vouchers.html déclenche la conversion
« Bon cadeau - Commande en ligne » (valeur = prix du bon, n° du bon en identifiant de transaction,
e-mail et téléphone pour les conversions améliorées si les cookies marketing sont acceptés).
Le libellé (label) de cette action est à renseigner dans `ADS_CONVERSIONS.giftVoucher` (script.js) :
tant qu'il est vide, les commandes de bons cadeaux ne remontent pas dans Google Ads.
Avant décembre 2026, seule une commande de rendez-vous était suivie : les bons cadeaux n'envoyaient
qu'un événement « gift_voucher_request » qui n'est rattaché à aucune action de conversion Ads.
Le clic Ads d'origine (gclid / gbraid / wbraid, gardé 90 jours dans le navigateur) est enregistré avec la commande
et figure dans l'e-mail reçu par Delphine (ligne « Clic Google Ads ») : en cas de besoin, la vente peut être
importée à la main dans Google Ads (Conversions > Importations) avec ce gclid.

## Bon émis : téléchargement et prise de rendez-vous
L'e-mail envoyé à l'acheteur contient un bouton « Télécharger le bon cadeau (PDF) » (lien `bon-cadeau.html?code=…&download=1`
qui lance le téléchargement) en plus de la pièce jointe. Le bon et l'e-mail indiquent :
« Pour convenir du rendez-vous, appelez Delphine au +41 78 265 49 25 (téléphone / WhatsApp) ».
