# PostgreSQL, Drizzle et connexion - Plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Se connecter à l'application avec un compte personnel, et bloquer toutes les pages et routes sans connexion.

**Architecture:** Le navigateur ne parle qu'à Nuxt, qui relaie `/api/**` vers Nest. Better Auth tourne dans Nest, sous `/api/auth`, et range comptes et sessions dans PostgreSQL avec Drizzle. Une garde globale protège toutes les routes Nest, et un middleware global protège toutes les pages Nuxt.

**Tech Stack:** Nuxt 4, NestJS 11, PostgreSQL 17, Drizzle ORM 0.45, Better Auth 1.7, `@thallesp/nestjs-better-auth` 2.8, Jest 30.

**Spec:** tickets GitHub #16 (Connexion) et #2 (Docker, uniquement la partie PostgreSQL).

> **Mise à jour :** les tests de l'API utilisent uniquement **Vitest**. Les passages sur Jest ci-dessous sont remplacés par `apps/api/vitest.config.mts`.

## Global Constraints

- Style : 4 espaces, pas de point-virgule, guillemets simples (`.prettierrc`)
- Vue : `<template>`, puis `<script setup lang="ts">`, puis `<style scoped>` avec CSS imbriqué et variables de `global.css`. Pas de librairie d'interface
- Types dans des fichiers `*.type.ts`, icônes `@lucide/vue`, URLs des pages en français
- Nest : un dossier par module dans `apps/api/src/modules/`
- Commits : `feat(portée): message`. Travailler sur la branche `feat/connexion`, pas sur `main`
- Dépôt public : aucun vrai e-mail, mot de passe ou secret dans le code, les tests ou les commits
- L'inscription est désactivée dans l'application
- Ports : web 3000, API 4000, PostgreSQL 5432, publiés sur `127.0.0.1` pour PostgreSQL

## Review Focus

1. Appel direct à `POST /api/auth/sign-up/email` : refusé, aucun compte créé (tâche 2)
2. Connexion depuis un téléphone sur le réseau local : l'adresse doit être acceptée si elle est dans `TRUSTED_ORIGINS`, refusée sinon (tâche 2)
3. Session supprimée côté serveur alors que le cookie existe encore : `/api/me` répond 401 (tâche 2)
4. Création d'un compte avec un e-mail déjà utilisé : message clair, compte existant intact (tâche 3)
5. API arrêtée : la page d'accueil affiche une erreur, elle ne renvoie pas vers la connexion comme si la session avait expiré (tâche 4)

## Fichiers

| Fichier                                           | Rôle                             |
| ------------------------------------------------- | -------------------------------- |
| `docker-compose.dev-local.yml`                    | PostgreSQL en local              |
| `docker/postgres/init.sql`                        | Crée la base de test             |
| `apps/api/src/env.ts`                             | Charge le `.env` de la racine    |
| `apps/api/src/database/database.ts`               | Connexion `db`                   |
| `apps/api/src/database/schema.ts`                 | Réexporte toutes les tables      |
| `apps/api/src/database/auth.schema.ts`            | Tables de Better Auth (générées) |
| `apps/api/drizzle.config.ts`, `apps/api/drizzle/` | Configuration et migrations SQL  |
| `apps/api/src/modules/auth/auth.ts`               | Configuration de Better Auth     |
| `apps/api/src/modules/me/`                        | Route `/api/me`                  |
| `apps/api/src/scripts/create-user.ts`             | Création d'un compte             |
| `apps/api/test/`                                  | Préparation de Jest              |
| `apps/web/app/middleware/auth.global.ts`          | Protège les pages                |
| `apps/web/app/pages/connexion.vue`                | Page de connexion                |

---

### Task 1: PostgreSQL et Drizzle

**Files:**

- Create: `docker-compose.dev-local.yml`, `docker/postgres/init.sql`, `apps/api/src/env.ts`, `apps/api/src/database/database.ts`, `apps/api/src/database/schema.ts`, `apps/api/drizzle.config.ts`, `apps/api/test/setup-env.ts`
- Modify: `.env.example`, `apps/api/package.json`, `apps/api/tsconfig.build.json`
- Test: `apps/api/src/database/database.spec.ts`

**Interfaces:**

- Produces: `db` exporté par `src/database/database.ts` ; `db.$client.end()` ferme la connexion

- [ ] **Step 1: Ajouter PostgreSQL**

`docker-compose.dev-local.yml` : un service `db`, image `postgres:17-alpine`, `POSTGRES_USER`, `POSTGRES_PASSWORD` et `POSTGRES_DB` lus dans `.env`, port `127.0.0.1:5432:5432`, volume nommé `db-data` sur `/var/lib/postgresql/data`, `./docker/postgres` monté sur `/docker-entrypoint-initdb.d`, healthcheck `pg_isready`.

`docker/postgres/init.sql` : `CREATE DATABASE melimelo_test;`

Ajouter à `.env.example`, puis copier dans `.env` avec de vraies valeurs (`openssl rand -base64 32` pour le secret) :

```
POSTGRES_USER=melimelo
POSTGRES_PASSWORD=change-moi
POSTGRES_DB=melimelo
DATABASE_URL=postgres://melimelo:change-moi@127.0.0.1:5432/melimelo
TEST_DATABASE_URL=postgres://melimelo:change-moi@127.0.0.1:5432/melimelo_test
BETTER_AUTH_SECRET=change-moi
BETTER_AUTH_URL=http://localhost:3000
TRUSTED_ORIGINS=
API_URL=http://127.0.0.1:4000
```

Run: `docker compose -f docker-compose.dev-local.yml up -d --wait && docker compose -f docker-compose.dev-local.yml exec db psql -U melimelo -lqt`
Expected: `melimelo` et `melimelo_test` dans la liste

- [ ] **Step 2: Installer Drizzle**

Run: `cd apps/api && pnpm add drizzle-orm pg && pnpm add -D drizzle-kit @types/pg`

- [ ] **Step 3: Préparer Jest**

`test/setup-env.ts` : importe `../src/env`, puis `process.env.DATABASE_URL = process.env.TEST_DATABASE_URL`. Lever une erreur si `TEST_DATABASE_URL` est vide, pour ne jamais tester sur la vraie base.

Dans `package.json` : `setupFiles: ['<rootDir>/../test/setup-env.ts']` dans `jest`, et `"test": "NODE_OPTIONS=--experimental-vm-modules jest --runInBand"` (Better Auth est en ESM, Jest ne le charge pas sans la première option ; les tests partagent une seule base, donc ils passent un par un).

- [ ] **Step 4: Écrire le test**

```ts
import { sql } from 'drizzle-orm'
import { db } from './database'

describe('database', () => {
    afterAll(() => db.$client.end())

    it('se connecte à la base de test', async () => {
        const result = await db.execute(sql`select current_database() as name`)
        expect(result.rows[0].name).toBe('melimelo_test')
    })
})
```

Run: `pnpm test database`
Expected: FAIL, `Cannot find module './database'`

- [ ] **Step 5: Écrire la connexion**

- `src/env.ts` : si `resolve(process.cwd(), '../../.env')` existe, `process.loadEnvFile()` dessus. Cette fonction ne remplace pas les variables déjà définies
- `src/database/database.ts` : importe `../env` en premier, puis `export const db = drizzle(process.env.DATABASE_URL!, { schema })` avec `drizzle-orm/node-postgres`
- `src/database/schema.ts` : `export {}` pour l'instant
- `drizzle.config.ts` : importe `./src/env`, `dialect: 'postgresql'`, `schema: './src/database/schema.ts'`, `out: './drizzle'`

Run: `pnpm test database`
Expected: PASS

- [ ] **Step 6: Scripts et compilation**

- `package.json` : `"db:generate": "drizzle-kit generate"`, `"db:migrate": "drizzle-kit migrate"`
- `package.json` : corriger `start:prod` en `node dist/src/main` (la compilation sort dans `dist/src`, le script actuel ne démarre pas)
- `tsconfig.build.json` : ajouter `drizzle.config.ts` à `exclude`

Run: `pnpm build && ls dist`
Expected: `src` et `tsconfig.build.tsbuildinfo`, sans `drizzle.config.js`

- [ ] **Step 7: Commit**

`feat(api): add postgres and drizzle`

---

### Task 2: Better Auth dans l'API

**Files:**

- Create: `apps/api/src/modules/auth/auth.ts`, `apps/api/src/database/auth.schema.ts`, `apps/api/drizzle/`, `apps/api/src/modules/me/me.controller.ts`, `apps/api/src/modules/me/me.module.ts`, `apps/api/test/global-setup.ts`
- Modify: `apps/api/src/app.module.ts`, `apps/api/src/main.ts`, `apps/api/src/database/schema.ts`, `apps/api/package.json`
- Test: `apps/api/src/modules/me/me.spec.ts`

**Interfaces:**

- Consumes: `db`
- Produces:
    - `createAuth(disableSignUp: boolean)` et `auth = createAuth(true)` dans `modules/auth/auth.ts`
    - `GET /api/me` → `{ id: string, name: string }`, ou 401
    - `POST /api/auth/sign-in/email` avec `{ email, password }`, `POST /api/auth/sign-out`
    - Dans un contrôleur : `@Session() session: UserSession`, puis `session.user.id`

- [ ] **Step 1: Installer et configurer**

Run: `pnpm add better-auth @better-auth/drizzle-adapter @thallesp/nestjs-better-auth && pnpm add -D auth`

`auth.ts`, avec `betterAuth({...})` :

- `baseURL: process.env.BETTER_AUTH_URL`, `secret: process.env.BETTER_AUTH_SECRET`
- `trustedOrigins` : `TRUSTED_ORIGINS` découpé sur les virgules, sans valeur vide
- `database: drizzleAdapter(db, { provider: 'pg' })`
- `emailAndPassword: { enabled: true, disableSignUp }`
- `session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 }` (30 jours, prolongés à l'usage)

- [ ] **Step 2: Générer les tables et la migration**

Run: `pnpm exec auth generate --config src/modules/auth/auth.ts --output src/database/auth.schema.ts -y`
Puis `schema.ts` devient `export * from './auth.schema'`, et `pnpm exec prettier --write src/database`.

Run: `pnpm db:generate --name connexion && pnpm db:migrate`
Expected: `migrations applied successfully!`, tables `user`, `session`, `account`, `verification`

`test/global-setup.ts` : importe `../src/env` (il s'exécute avant `setup-env.ts`), applique `./drizzle` sur `TEST_DATABASE_URL` avec `migrate` de `drizzle-orm/node-postgres/migrator`, puis ferme la connexion. L'ajouter à `globalSetup` dans la config Jest.

- [ ] **Step 3: Écrire les tests**

`beforeAll` : créer l'app avec `Test.createTestingModule({ imports: [AppModule] })`, `createNestApplication({ bodyParser: false })`, `setGlobalPrefix('api')`, vider la table `user`, puis `createAuth(false).api.signUpEmail(...)` pour `alice@test.fr` / `motdepasse-test`. `afterAll` : fermer l'app et `db.$client.end()`. Envoyer l'en-tête `Origin: http://localhost:3000` sur les POST.

```ts
it('refuse /api/me sans connexion', ...)              // 401
it('refuse un mauvais mot de passe', ...)             // 401, code INVALID_EMAIL_OR_PASSWORD
it("refuse l'inscription", ...)                       // 400, code EMAIL_PASSWORD_SIGN_UP_DISABLED, et 1 seule ligne dans user
it('refuse une origine inconnue', ...)                // Origin http://evil.test + un cookie : 403
it('accepte une origine de TRUSTED_ORIGINS', ...)     // Origin http://192.168.1.10:3000 : 200
it('renvoie la personne connectée', ...)              // 200, { id, name: 'Alice' }, sans e-mail
it('refuse après la déconnexion', ...)                // sign-out 200, puis /api/me 401
it('refuse une session supprimée en base', ...)       // delete from session, puis /api/me 401
```

Dans `setup-env.ts`, fixer `BETTER_AUTH_URL=http://localhost:3000` et `TRUSTED_ORIGINS=http://192.168.1.10:3000` pour que les tests ne dépendent pas du `.env`.

Run: `pnpm test me`
Expected: FAIL, `/api/me` répond 404

- [ ] **Step 4: Brancher le module**

- `app.module.ts` : ajouter `AuthModule.forRoot({ auth })` et `MeModule`
- `me.controller.ts` : `getMe(@Session() session: UserSession)` renvoie `{ id, name }`. Importer `UserSession` avec `import type`, sinon la compilation échoue
- `main.ts` : `bodyParser: false`, retirer `cors: true` (tout passe par Nuxt), `app.setGlobalPrefix('api')`, et Swagger sur `docs` au lieu de `api`, qui entre en conflit avec `/api/auth`

Run: `pnpm test && pnpm build`
Expected: PASS, 9 tests

- [ ] **Step 5: Commit**

`feat(api): add authentication with better auth`

---

### Task 3: Script de création de compte

**Files:**

- Create: `apps/api/src/scripts/create-user.ts`
- Modify: `apps/api/package.json`
- Test: `apps/api/src/scripts/create-user.spec.ts`

**Interfaces:**

- Consumes: `createAuth(false)`, `db`
- Produces: `createUser(email: string, name: string, password: string): Promise<void>` ; commande `pnpm user:create`

- [ ] **Step 1: Écrire les tests**

```ts
it('crée un compte qui peut se connecter', ...)
// createUser('bob@test.fr', 'Bob', 'motdepasse-test'), puis auth.api.signInEmail réussit
it('refuse un e-mail déjà utilisé', ...)
// 2e appel avec un autre mot de passe : rejects.toThrow('Un compte existe déjà avec cet e-mail')
// et l'ancien mot de passe fonctionne toujours
it('refuse un mot de passe de moins de 8 caractères', ...)
// rejects.toThrow('Le mot de passe doit faire au moins 8 caractères'), aucun compte créé
```

Run: `pnpm test create-user`
Expected: FAIL, module introuvable

- [ ] **Step 2: Écrire le script**

`createUser` appelle `createAuth(false).api.signUpEmail` et traduit les codes d'erreur `USER_ALREADY_EXISTS*` et `PASSWORD_TOO_SHORT`. Toute autre erreur est relancée telle quelle.

Si le fichier est lancé directement (`require.main === module`), demander e-mail, nom et mot de passe avec `node:readline/promises`, pour que le mot de passe ne reste pas dans l'historique du terminal. Afficher `Compte créé pour <nom>` ou le message d'erreur avec un code de sortie 1, puis fermer `db`.

`package.json` : `"user:create": "nest build && node dist/src/scripts/create-user"`

Run: `pnpm test`
Expected: PASS, 12 tests

- [ ] **Step 3: Essayer la commande**

Run: `pnpm user:create`
Expected: `Compte créé pour ...`, puis `Un compte existe déjà avec cet e-mail` au second essai

- [ ] **Step 4: Commit**

`feat(api): add script to create users`

---

### Task 4: Connexion dans l'application

**Files:**

- Create: `apps/web/app/utils/auth.ts`, `apps/web/app/composables/me.type.ts`, `apps/web/app/composables/useMe.ts`, `apps/web/app/middleware/auth.global.ts`, `apps/web/app/pages/connexion.vue`
- Modify: `apps/web/nuxt.config.ts`, `apps/web/app/pages/index.vue`, `apps/web/app/components/ui/Button.vue`, `apps/web/package.json`

**Interfaces:**

- Consumes: `GET /api/me`, `/api/auth/*`
- Produces: `useMe(): Ref<Me | null>` avec `interface Me { id: string; name: string }` ; `authClient`

- [ ] **Step 1: Relais vers l'API**

`nuxt.config.ts`, dans `routeRules` : `'/api/**'` avec `proxy: ${process.env.API_URL ?? 'http://127.0.0.1:4000'}/api/**`

Run (les deux apps lancées) : `curl -i http://localhost:3000/api/me`
Expected: 401

- [ ] **Step 2: Protéger les pages**

Run: `cd apps/web && pnpm add better-auth`

- `utils/auth.ts` : `export const authClient = createAuthClient()` depuis `better-auth/vue`
- `useMe.ts` : `useState<Me | null>('me', () => null)`
- `auth.global.ts` : si `me` est vide, le charger avec `useRequestFetch()('/api/me')`, qui transmet le cookie pendant le rendu serveur. Une erreur 401 donne `null`, **toute autre erreur est relancée**. Sans session, aller sur `/connexion` ; avec une session, `/connexion` renvoie sur `/`

Run: `curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' http://localhost:3000/budgets/suivi`
Expected: `302 http://localhost:3000/connexion`

Run, API arrêtée : même commande
Expected: `502`, sans redirection

- [ ] **Step 3: Page de connexion**

- `ui/Button.vue` : `href` devient facultatif (`href?: string`)
- `connexion.vue` : titre `Notre bulle`, champs `E-mail` (`type="email"`, `autocomplete="email"`) et `Mot de passe` (`type="password"`, `autocomplete="current-password"`), chacun avec son `<label>`, bouton `Se connecter` désactivé pendant l'envoi
- Envoi avec `authClient.signIn.email({ email, password })`, puis `navigateTo('/')`
- Erreur 401 : `E-mail ou mot de passe incorrect`. Autre erreur : `Connexion impossible, réessaie plus tard`. Message dans un élément `role="alert"`

- [ ] **Step 4: Accueil**

`index.vue` : remplacer les deux noms écrits en dur par `me.name`, et ajouter un `UiButton` `Se déconnecter` avec l'icône `LogOut`. Il appelle `authClient.signOut()`, vide `me`, puis va sur `/connexion`.

- [ ] **Step 5: Vérifier dans le navigateur**

Avec un compte de test créé à la tâche 3, en largeur téléphone (390 px) :

1. `/budgets/suivi` sans connexion renvoie sur `/connexion`
2. Un mauvais mot de passe affiche `E-mail ou mot de passe incorrect`
3. La connexion mène à l'accueil, avec le bon nom
4. Recharger la page garde la connexion
5. Se déconnecter renvoie sur `/connexion`, et le bouton retour ne redonne pas accès aux données

Run: `pnpm build`
Expected: `Build complete`

- [ ] **Step 6: Commit**

`feat(web): add login page and protect pages`
