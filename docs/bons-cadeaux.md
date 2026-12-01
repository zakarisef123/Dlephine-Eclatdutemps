# Bons cadeaux : mode d'emploi

## Activer l'espace privé (une seule fois)
> Fait le 1er décembre 2026 : la variable `VOUCHER_ADMIN_KEY` est définie dans Netlify (contexte production, fonctions).
> Pour changer le mot de passe : modifier sa valeur dans Netlify, puis redéployer le site.

1. Netlify > le site eclatdutemps.com > **Site configuration > Environment variables > Add a variable**.
2. Nom : `VOUCHER_ADMIN_KEY` ; valeur : un mot de passe long, gardé secret.
3. Redéployer le site (Deploys > Trigger deploy).
4. Ouvrir https://eclatdutemps.com/espace-bons-cadeaux.html et se connecter avec ce mot de passe.

Sans cette variable, les clientes peuvent déjà commander des bons (Delphine reçoit un e-mail à chaque commande),
mais l'espace privé affiche « pas encore activé ».

## Parcours
1. La cliente commande sur /bons-cadeaux.html : elle reçoit un e-mail de confirmation, Delphine un e-mail avec le détail.
2. Delphine encaisse le règlement (espèces ou TWINT).
3. Dans l'espace privé : « Paiement reçu : émettre et envoyer ». Le bon devient valable 12 mois et la cliente reçoit
   automatiquement un e-mail avec le lien du bon (téléchargement PDF et impression).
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
