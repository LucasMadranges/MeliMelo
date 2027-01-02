# Calendrier - Plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Voir et modifier son calendrier iCloud dans Méli Mélo, avec les anniversaires, les rendez-vous des chats et les repas prévus au même endroit.

**Architecture:** iCloud reste la seule source des événements : l'API les lit et les écrit en direct par CalDAV, sans les copier dans la base. La base garde seulement la connexion de chaque personne et ses calendriers affichés. Les données de Méli Mélo sont ajoutées à la réponse, en lecture seule.

**Tech Stack:** NestJS 11, Drizzle, `tsdav` (CalDAV, MIT), `ical.js` (lecture et écriture des événements, MPL-2.0), `node:crypto`, Vitest, Nuxt 4.

**Spec:** la section « Règles » ci-dessous, reprise dans un ticket GitHub après validation des maquettes.

## Règles

- Chacun connecte son compte iCloud avec un mot de passe d'app et choisit les calendriers à afficher
- On voit si un calendrier est partagé. On peut en créer un et inviter une personne en choisissant son compte dans l'app (`MKCALENDAR`, puis `POST` de `CS:share`, essayés avec succès). Si son iCloud n'est pas relié, on demande son e-mail iCloud. L'identifiant Apple d'une personne n'est jamais montré à l'autre
- Chacun ne voit que ses calendriers. Un calendrier partagé dans iCloud apparaît donc chez les deux
- Ajouter, modifier ou supprimer dans Méli Mélo agit aussitôt dans iCloud. Si iCloud refuse, rien ne change et un message s'affiche
- Un événement a un titre, un calendrier, des dates, et si on veut des heures, un lieu, des notes et une alerte
- L'alerte est envoyée par l'iPhone, pas par Méli Mélo
- Un événement répété s'affiche, mais se modifie depuis l'iPhone
- Anniversaires, rendez-vous des chats et repas s'affichent sans être envoyés à iCloud, et mènent à leur page
- Un rendez-vous de chat a un bouton « Ajouter au calendrier », qui ouvre le formulaire prérempli
- Sans iCloud, ou s'il ne répond pas, la page affiche quand même les données de Méli Mélo

## Global Constraints

- Style : 4 espaces, pas de point-virgule, guillemets simples. Vue : `<template>`, `<script setup lang="ts">`, `<style scoped>` avec les variables de `global.css`
- Dates en `AAAA-MM-JJ`, heures en `HH:MM`, toujours affichées dans le fuseau `Europe/Paris`
- Le mot de passe d'app est chiffré dans la base (AES-256-GCM), jamais renvoyé par l'API ni écrit dans les journaux
- Toute requête filtre sur `userId`. Le calendrier d'une autre personne répond 404
- Les tests automatiques n'appellent jamais iCloud : ils utilisent un faux client
- Aucun identifiant Apple, nom de calendrier ou événement réel dans le dépôt, qui est public
- Maquette Figma validée par Lucas avant les tâches 2 à 7
- `pnpm format:check`, `pnpm lint` et `pnpm typecheck` passent avant chaque commit

## Review Focus

1. Événement modifié sur l'iPhone pendant que le formulaire est ouvert : refusé avec un message, rien n'est écrasé (tâche 4)
2. Modifier un événement créé sur l'iPhone garde ce que Méli Mélo n'affiche pas : invités, lien, pièces jointes (tâche 4)
3. Événement sur plusieurs jours ou après minuit : présent chaque jour concerné, pas un de trop (tâche 2)
4. Événement répété au passage à l'heure d'été : garde son heure (tâche 2)
5. Mot de passe d'app révoqué : message « Reconnecte ton compte iCloud », le reste de la page s'affiche (tâche 3)

---

### Task 0: Essai avec un vrai compte iCloud

Aucun code gardé. Cette étape décide si la suite du plan tient.

- [ ] **Step 1:** Lucas crée dans iCloud un calendrier vide « Test » partagé avec sa copine, et un mot de passe d'app
- [ ] **Step 2:** Script temporaire, hors du dépôt, que Lucas lance dans son terminal. Il demande l'identifiant et le mot de passe sans les afficher ni les enregistrer, puis n'agit que dans « Test » : lister les calendriers, créer un événement avec alerte, le relire, le modifier, le supprimer

Expected: chaque action répond OK, l'événement et son alerte apparaissent sur les deux iPhone, puis disparaissent

- [ ] **Step 3:** Relire un événement répété créé depuis l'iPhone et vérifier que les 2 dates attendues sont trouvées
- [ ] **Step 4:** Si une action échoue, revoir le plan avec Lucas avant de continuer

### Task 1: Maquettes

- [ ] **Step 1:** Dans Figma, page « Pages », nouvelle section « 14 · Calendrier » : le mois avec la liste du jour choisi, un jour vide, le détail d'un événement, ajouter, modifier, un événement répété, connecter iCloud, choisir les calendriers, iCloud indisponible
- [ ] **Step 2:** Le bouton « Ajouter au calendrier » dans la section Animaux
- [ ] **Step 3:** Validation de Lucas, puis ticket GitHub « Page Calendrier » avec les règles

### Task 2: Lire et écrire un événement

**Files:** Create `apps/api/src/modules/calendrier/ics.ts`, `calendrier.type.ts`. Test `ics.spec.ts`

**Interfaces:** Produces

```ts
interface Evenement {
    url: string
    etag: string
    title: string
    start: string // AAAA-MM-JJ
    end: string // dernier jour inclus
    startTime: string | null // null : toute la journée
    endTime: string | null
    place: string | null
    notes: string | null
    alert: number | null // minutes avant le début
    isRecurring: boolean
}
type EvenementFields = Omit<Evenement, 'url' | 'etag' | 'isRecurring'>

readEvents(ics: string, url: string, etag: string, from: string, to: string): Evenement[]
createIcs(uid: string, fields: EvenementFields): string
updateIcs(ics: string, fields: EvenementFields): string
```

- [ ] **Step 1:** Tests qui échouent : événement à heure fixe ; toute la journée (fin iCloud exclue, `end` incluse) ; sur 3 jours ; de 22:00 à 01:00 ; chaque semaine autour du dernier dimanche de mars, toujours à 09:00 ; date annulée et date déplacée d'une série ; `createIcs` puis `readEvents` redonne les mêmes champs ; `updateIcs` garde `ATTENDEE`, `URL` et `ATTACH`
- [ ] **Step 2:** `pnpm test ics` : FAIL, module absent
- [ ] **Step 3:** Implémenter avec `ical.js`. Les heures sont écrites en UTC, ce qui suffit sans répétition
- [ ] **Step 4:** `pnpm test ics` : PASS, puis commit `feat(api): lecture et écriture des événements iCloud`

### Task 3: Connexion à iCloud et lecture

**Files:** Create `apps/api/src/database/calendrier.schema.ts`, migration `0014_calendrier`, et dans `modules/calendrier/` : `secret.ts`, `icloud.client.ts`, `icloud.service.ts`, `calendrier.service.ts`, `calendrier.controller.ts`, `calendrier.dto.ts`, `calendrier.module.ts`. Modify `app.module.ts`, `schema.ts`, `.env.example`, la CI. Test `secret.spec.ts`, `calendrier.spec.ts`

**Interfaces:**

- Consumes: `readEvents`
- Tables : `icloud_comptes` (`userId` clé primaire, `appleId`, `password` chiffré) et `icloud_calendriers` (`id`, `userId`, `url`, `name`, `color`, `isShown`, `isReadOnly`), effacées avec le compte
- Variable `ICLOUD_ENCRYPTION_KEY` : 32 octets en base64
- Produces

```ts
encrypt(text: string): string
decrypt(secret: string): string

class IcloudClient { // remplacé par un faux dans les tests
    listCalendars(login): Promise<{ url; name; color; isReadOnly }[]>
    listEvents(login, calendarUrl, from, to): Promise<{ url; etag; ics }[]>
    getEvent(login, url): Promise<{ etag; ics }>
    create(login, calendarUrl, uid, ics): Promise<void>
    update(login, url, etag, ics): Promise<void>
    remove(login, url, etag): Promise<void>
}
```

- Routes : `GET`, `PUT { appleId, password }` et `DELETE /api/calendrier/icloud` ; `PUT /api/calendrier/calendriers/:id { isShown }` ; `GET /api/calendrier?from&to` (62 jours au plus) renvoie `{ evenements, autres, icloud: 'ok' | 'absent' | 'refuse' | 'indisponible' }`
- `autres` : `{ kind: 'anniversaire' | 'chat' | 'repas', title, date, time, path }`

- [ ] **Step 1:** Tests qui échouent : 401 sans connexion ; mauvais mot de passe refusé et rien d'enregistré ; mot de passe absent des réponses et illisible dans la base ; Bob ne voit ni la connexion ni les calendriers d'Alice ; un calendrier masqué n'est pas lu ; anniversaires, chats et repas présents sans iCloud ; iCloud en panne ou mot de passe révoqué donne 200 avec le bon `icloud`
- [ ] **Step 2:** `pnpm test calendrier secret` : FAIL
- [ ] **Step 3:** Implémenter. Les événements lus restent 5 minutes en mémoire, par personne et par période, et sont oubliés après chaque écriture. Délai maximal de 10 secondes par appel à iCloud
- [ ] **Step 4:** Toute la suite : PASS, puis commit `feat(api): connexion au calendrier iCloud`

### Task 4: Ajouter, modifier, supprimer

**Files:** Modify les fichiers de `modules/calendrier/`. Test `calendrier.spec.ts`

**Interfaces:** Consumes `createIcs`, `updateIcs`, `IcloudClient`. Produces `POST /api/calendrier/evenements { calendrierId, ...EvenementFields }`, `PUT` et `DELETE /api/calendrier/evenements { calendrierId, url, etag, ... }`

- [ ] **Step 1:** Tests qui échouent : création dans le bon calendrier ; fin avant le début 400 ; calendrier d'une autre personne 404 ; `url` hors du calendrier choisi 404 ; calendrier en lecture seule 403 ; événement répété 409 ; `etag` périmé 409 « Cet événement a changé, recharge la page » ; iCloud en panne 502 ; changer de calendrier crée dans le nouveau avant de supprimer l'ancien
- [ ] **Step 2:** FAIL, implémenter, PASS. Chaque modification relit l'événement et envoie `If-Match` avec son `etag`
- [ ] **Step 3:** Commit `feat(api): ajout et modification des événements iCloud`

### Task 5: La page Calendrier

**Files:** Create `apps/web/app/utils/calendrier.ts`, `calendrier.type.ts`, `composables/useCalendrier.ts`, `pages/calendrier/index.vue`, `components/calendrier/*`. Test `utils/calendrier.spec.ts`

**Interfaces:** Produces `getMonthDays(month: string): string[]` (semaines complètes, du lundi au dimanche) et `groupByDay(evenements, autres, days): Map<string, Item[]>` (toute la journée d'abord, puis par heure)

- [ ] **Step 1:** Tests qui échouent : février commençant un lundi, mois sur 6 semaines, événement à cheval sur deux mois, ordre dans la journée
- [ ] **Step 2:** FAIL, implémenter, PASS
- [ ] **Step 3:** Page selon la maquette, rechargée toutes les 5 minutes et au retour sur l'app, comme la météo
- [ ] **Step 4:** Commit `feat(web): page Calendrier`

### Task 6: Formulaires, connexion et rendez-vous des chats

**Files:** Create les panneaux de `components/calendrier/`, `pages/calendrier/parametres.vue`. Modify la page Rendez-vous d'Animaux

- [ ] **Step 1:** Panneau d'événement, connexion à iCloud avec les étapes pour créer le mot de passe d'app, choix des calendriers
- [ ] **Step 2:** « Ajouter au calendrier » ouvre le panneau avec le motif, la date, l'heure et l'adresse du rendez-vous
- [ ] **Step 3:** Commit `feat(web): événements et connexion iCloud`

### Task 7: Vérification et livraison

- [ ] **Step 1:** Format, lint, types, tests et builds des deux apps
- [ ] **Step 2:** Parcours dans un navigateur à 320, 390 et 1280 px, avec deux comptes et un faux serveur CalDAV local
- [ ] **Step 3:** Lucas refait l'essai de la tâche 0 depuis l'app, dans le calendrier « Test »
- [ ] **Step 4:** Ajouter `ICLOUD_ENCRYPTION_KEY` au ticket #17, puis pull request vers `develop` avec `Closes` du ticket

## Plus tard

- Modifier les événements répétés
- Lire le calendrier de l'iPhone sans mot de passe d'app, avec l'app native (#35)
