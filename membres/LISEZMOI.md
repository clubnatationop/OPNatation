# Espace membres (prototype) — Club de natation Opti-Plus

Annonces du CA, canaux (Général, CA…) avec messages et fichiers, gestion des membres.
Le site reste sur GitHub Pages : la base de données, les comptes et les fichiers sont chez **Supabase** (forfait gratuit).

## 1. Essayer la démo (aucun compte requis)

`config.js` vide = **mode démo** : données fictives, gardées dans votre navigateur seulement.

Depuis le dossier racine du site (celui qui contient `index.html` et `static/`) :

```
python -m http.server 8000
```

Puis ouvrez <http://localhost:8000/membres/>. La barre jaune « Voir en tant que » permet de passer d'une
administratrice à un parent pour montrer ce que chacun voit. « Réinitialiser » remet la démo à zéro.

(Ouvrir `index.html` en double-cliquant ne fonctionne pas bien : il faut un petit serveur comme ci-dessus.)

## 2. Brancher le vrai projet Supabase

Suivez **`GUIDE-SUPABASE.md`** (pas à pas, avec dépannage).

## Comment c'est protégé

- On ne peut créer un compte **que si un administrateur a invité l'adresse**.
- Les règles sont dans la base de données elle-même (Row Level Security) : un parent ne peut pas lire le canal du CA,
  même en bricolant le code du site. Les fichiers suivent les mêmes règles.
- Les courriels des membres ne sont visibles que par les administrateurs.

## Limites à connaître avant un vrai lancement

- **Courriels de connexion** : le service d'envoi intégré à Supabase est limité à quelques courriels par heure.
  Avant d'inviter tout le club, branchez un service d'envoi (*Authentication → Emails → SMTP Settings*), par exemple
  le forfait gratuit d'un service comme Resend ou Brevo.
- **Pause du forfait gratuit** : un projet sans activité pendant une semaine est mis en pause (l'été!). On peut le
  réveiller d'un clic dans Supabase, ou ajouter une petite tâche automatique GitHub qui le garde éveillé.
- **Annonces importantes par courriel** : pour l'instant, le bouton ouvre le logiciel de courriel de l'administrateur
  avec toutes les adresses en copie cachée. L'envoi automatique et les notifications sur téléphone sont l'étape 2.
- **Loi 25** : mettre à jour la politique de confidentialité (comptes, messages et fichiers hébergés chez Supabase)
  avant d'inviter les familles.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | La page |
| `app.js` | L'application (moteur démo + moteur Supabase) |
| `membres.css` | Le style (s'appuie sur `../static/site.css`) |
| `config.js` | Les clés Supabase (vide = démo) |
| `donnees-demo.js` | Les données fictives de la démo |
| `supabase/schema.sql` | La base de données et ses règles de sécurité (installation neuve) |
| `supabase/migration-2-dossiers.sql` | Mise à jour : explorateur de fichiers avec dossiers |
| `GUIDE-SUPABASE.md` | Le guide de branchement à Supabase |
| `../.github/workflows/garder-supabase-eveille.yml` | Garde le projet gratuit éveillé |
