# Déploiement GeoTrack sur Azure App Service F1 + PostgreSQL OVH

Ce package est préparé pour un déploiement simple :

- Frontend React/Vite compilé dans `dist/`
- Backend Node/Express dans `backend/server.js`
- Base PostgreSQL externe OVH/Aiven
- Un seul App Service Azure F1 gratuit

## 1. Informations PostgreSQL OVH utilisées

D'après ta capture pgAdmin :

```txt
Host: postgresql-d1be9bc3-oe2bccb52.database.cloud.ovh.net
Port: 20184
Database: defaultdb
Username: avnadmin
SSL: requis
```

La chaîne de connexion à utiliser est :

```txt
postgresql://avnadmin:<MOT_DE_PASSE_OVH>@postgresql-d1be9bc3-oe2bccb52.database.cloud.ovh.net:20184/defaultdb?sslmode=require
```

Remplace `<MOT_DE_PASSE_OVH>` par le vrai mot de passe. Ne mets pas ce mot de passe dans GitHub.

## 2. Initialiser le schéma sur la base OVH

Depuis ton PC, dans le dossier du projet :

```cmd
psql "postgresql://avnadmin:<MOT_DE_PASSE_OVH>@postgresql-d1be9bc3-oe2bccb52.database.cloud.ovh.net:20184/defaultdb?sslmode=require" -f backend/schema.sql
```

Si `psql` ouvre seulement le prompt sans exécuter le fichier, fais :

```sql
\i backend/schema.sql
```

Tu dois voir :

```txt
CREATE EXTENSION
CREATE TABLE
CREATE INDEX
INSERT 0 4
```

## 3. Tester en local avec la base OVH

Crée `.env` à partir de `.env.azure-ovh.example`, puis remplace le mot de passe.

En local, garde `.env.local` avec :

```env
VITE_LOCAL_API_URL=http://localhost:3001
```

Puis lance :

```cmd
npm install
npm run dev:local
```

Ouvre :

```txt
http://localhost:5173
```

## 4. Préparer le repo GitHub

Ne commite pas `.env`. Le fichier `.gitignore` l'exclut normalement.

Commande typique :

```cmd
git init
git add .
git commit -m "Prepare GeoTrack for Azure F1 OVH deployment"
git branch -M main
git remote add origin https://github.com/<TON-COMPTE>/<TON-REPO>.git
git push -u origin main
```

## 5. Créer Azure App Service F1

Dans Azure Portal :

1. Crée une ressource **App Service**.
2. Runtime : **Node.js 20 LTS** si disponible.
3. Système : **Windows** si tu veux utiliser le plan F1 affiché dans ta capture, ou Linux si F1 est disponible dans ta région.
4. Plan : **F1 Gratuit**.
5. Déploiement : connecte ton dépôt GitHub.

## 6. Configuration Azure App Service

Dans Azure Portal > ton App Service > **Configuration** > **Paramètres d'application**, ajoute :

```env
NODE_ENV=production
DATABASE_URL=postgresql://avnadmin:<MOT_DE_PASSE_OVH>@postgresql-d1be9bc3-oe2bccb52.database.cloud.ovh.net:20184/defaultdb?sslmode=require
DATABASE_SSL=true
PUBLIC_BASE_URL=https://<NOM-DE-TON-APP>.azurewebsites.net
APP_URL=https://<NOM-DE-TON-APP>.azurewebsites.net
CORS_ORIGIN=https://<NOM-DE-TON-APP>.azurewebsites.net
DEV_USER_EMAIL=admin@local.test
DEV_USER_NAME=Admin Local
DEV_USER_FIRST_NAME=Admin
DEV_USER_LAST_NAME=Local
DEV_USER_ROLE=super_admin
SCM_DO_BUILD_DURING_DEPLOYMENT=true
```

Remplace `<NOM-DE-TON-APP>` et `<MOT_DE_PASSE_OVH>`.

Dans **Configuration générale** ou **Startup Command**, mets si nécessaire :

```txt
npm start
```

## 7. Build et démarrage

Le package contient :

```json
"build": "vite build",
"start": "node backend/server.js"
```

Le serveur Express sert automatiquement le frontend compilé depuis `dist/` quand ce dossier existe.

## 8. Point important sur les limites du plan F1

Le plan F1 est adapté pour test/démo. Il est limité en CPU, RAM et stockage. Pour une exploitation réelle avec plusieurs utilisateurs, il faudra prévoir une montée en gamme ou une autre architecture.

## 9. Uploads et emails

- Les uploads utilisent encore le dossier local `uploads/`. C'est acceptable pour test, pas idéal en production.
- Les invitations email sont encore simulées. Pour envoyer vraiment les emails, il faudra ajouter SMTP, SendGrid, Brevo ou Azure Communication Services Email.
