# NOWEB — site vitrine et demandes clients

Site responsive en français pour présenter NOWEB, recevoir des briefs de création de sites, des menus et des fichiers d'inspiration, et recueillir des demandes de rendez-vous.

## Fonctionnalités

- Présentation des services NOWEB.
- Formulaire de brief avec nom, coordonnées, description, fonctionnalités, notes de design et menu.
- Téléversement de 8 fichiers maximum, 10 Mo chacun (PNG, JPG, WEBP, PDF, DOC, DOCX, TXT).
- Formulaire de demande de rendez-vous (jours ouvrables, 9 h–17 h), avec blocage des créneaux déjà demandés.
- Stockage des demandes dans `data/submissions.json` et fichiers dans `uploads/`.
- Interface d'administration JSON protégée par mot de passe, endpoints décrits ci-dessous.

## Lancer en local

Prérequis : Node.js 20 ou plus récent.

```bash
npm install
cp .env.example .env
```

Modifiez `ADMIN_PASSWORD` dans `.env` avec un mot de passe long et unique. Puis chargez les variables d'environnement (par exemple avec `node --env-file=.env server.js`) :

```bash
node --env-file=.env server.js
```

Ouvrez http://localhost:3000.

## Administration

Lire les demandes (ne pas exposer cette route publiquement sans authentification) :

```bash
curl -H "x-admin-password: VOTRE_MOT_DE_PASSE" http://localhost:3000/api/admin/data
```

Confirmer une demande de rendez-vous :

```bash
curl -X PATCH -H "Content-Type: application/json" \
  -H "x-admin-password: VOTRE_MOT_DE_PASSE" \
  -d '{"status":"confirmed"}' \
  http://localhost:3000/api/admin/bookings/ID_DU_RENDEZ_VOUS
```

Statuts autorisés : `pending`, `confirmed`, `cancelled`.

## Avant une mise en ligne réelle

1. Déployer le serveur sur un hébergeur Node.js qui conserve les fichiers (disque persistant requis). Un hébergement serverless simple peut effacer les fichiers locaux.
2. Configurer `ADMIN_PASSWORD` comme variable secrète sur l'hébergeur.
3. Utiliser HTTPS et un nom de domaine que le parent/tuteur a acheté et contrôle.
4. Mettre en place des sauvegardes, une politique de confidentialité et une durée de conservation des données.
5. Ajouter un vrai système d'e-mails (SMTP ou fournisseur transactionnel) si vous souhaitez des confirmations automatiques. Cette version ne prétend pas envoyer d'e-mail : elle enregistre la demande et affiche une confirmation à l'écran.
6. Tester les réservations, les uploads, les limites et l'accès admin avant d'accepter de vrais clients.

## Limites de cette première version

- Les réservations sont des demandes de rendez-vous avec NOWEB, pas des réservations de tables dans les restaurants clients.
- Les rendez-vous restent en attente jusqu'à validation manuelle.
- Pas de paiement en ligne.
- Le stockage JSON convient à un prototype à faible trafic, pas à un service à grande échelle.
- Les fichiers téléchargés sont stockés sur le serveur. Il faut configurer sauvegarde, contrôle d'accès et suppression régulière.
- Le domaine `noweb.com` n'est pas acheté ou réservé par ce projet. Vérifier sa disponibilité auprès d'un registrar avant tout achat.

## Structure

- `server.js` : API et serveur.
- `public/index.html` : pages et formulaires.
- `public/styles.css` : design responsive.
- `public/app.js` : interactions et envoi des formulaires.
