# Déploiement local avec PostgreSQL

Cette version remplace le SDK Base44 côté frontend par une petite API locale Express connectée à PostgreSQL.

## 1. Prérequis

- Node.js 20+
- PostgreSQL 14+
- npm

## 2. Créer la base PostgreSQL

```bash
createdb accurate_geo_track
```

Ou avec `psql` :

```sql
CREATE DATABASE accurate_geo_track;
```

## 3. Configurer les variables d'environnement

```bash
cp .env.example .env
cp .env.local.example .env.local
```

Modifie `.env` si ton user/mot de passe PostgreSQL n'est pas `postgres:postgres`.

Exemple :

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/accurate_geo_track
```

## 4. Installer les dépendances

```bash
npm install
```

## 5. Initialiser les tables

```bash
npm run db:init
```

Si `DATABASE_URL` n'est pas exportée dans ton shell :

```bash
export DATABASE_URL=postgresql://postgres:postgres@localhost:5432/accurate_geo_track
npm run db:init
```

## 6. Lancer en local

```bash
npm run dev:local
```

- Frontend : http://localhost:5173
- API locale : http://localhost:3001
- Healthcheck API : http://localhost:3001/health

## Notes importantes

- L'authentification Base44 est remplacée par un utilisateur local défini dans `.env` : `DEV_USER_EMAIL`, `DEV_USER_NAME`, `DEV_USER_ROLE`.
- Les uploads sont stockés dans le dossier `uploads/`.
- Les fonctions Base44, par exemple `notifyAdminsNewTicket`, sont stubées : elles retournent `{ ok: true }` mais n'envoient pas d'email.
- Le modèle PostgreSQL fourni est volontairement générique : une table `base44_records` avec `entity` + `data jsonb`. C'est le chemin le plus rapide pour faire tourner l'app localement sans réécrire toutes les pages React.
- Pour une production sérieuse, il faudra remplacer ce modèle générique par des tables relationnelles normalisées, une vraie auth, des permissions et une stratégie de migration.
