# Site de leads : PAC air/eau, isolation, toiture (Nord)

Landings Google Ads par intention de recherche, formulaire en plusieurs étapes avec preuve de consentement, et tableau de bord privé `/admin`.
Stack : Astro + Preact (une petite île pour le formulaire), Netlify Functions, Netlify Database (Postgres) avec Drizzle ORM, Netlify Identity.

Le cahier des charges complet est dans [`docs/BRIEF.md`](docs/BRIEF.md).

## Où en est le projet

| Étape | Contenu | État |
|---|---|---|
| 1. Socle | Gabarit landing, `/pac/radiateurs`, formulaire `pac-v1`, lead en base, preuve de consentement, Telegram, `/merci`, pages légales, admin minimal | ✅ fait |
| 2. Landings PAC | Les 5 autres landings, insertion de la ville, mesure d'audience complète (pages vues, scroll), bannière cookies, tag Google Ads | à faire |
| 3. Dashboard | Accueil, pages, sources, entonnoir, leads, export CSV | à faire |
| 4. Coûts et conversions | `/api/costs`, script Google Ads, export conversions hors ligne | à faire |
| 5. A/B, acheteurs, isolation, toiture | | à faire |

## Marque

Nom proposé : **Nord Devis Énergie** (nom neutre, sans « aides » ni code de l'État). Logo : `src/components/Logo.astro`, favicon : `public/favicon.svg`. Le nom se change dans `src/config/site.ts` (`marque`) ; vérifiez la disponibilité du nom (INPI) et du domaine avant de le déposer.

**Mascotte** : Calo, une petite pompe à chaleur souriante (`src/components/Mascotte.astro`), dans le haut de page, la section « étude » et la page merci.

## 1. Remplir la CONFIG

Tout ce qui décrit l'entreprise est dans **`src/config/site.ts`** : marque, éditeur (mentions légales), qui rappelle le prospect, partenaires, téléphone, zone, offres, prix, preuves.

Un champ vide s'affiche sur le site en **« ⚠ À COMPLÉTER »** : rien n'est inventé. Les blocs de preuves (note d'avis, chiffres clés, avis, photos de chantiers, certifications) restent masqués ou remplacés par des repères vrais par construction tant qu'ils ne sont pas remplis avec des données réelles et sourcées.

Les photos de `public/img/` sont des photos libres d'Unsplash (crédit en pied de page), présentées comme illustrations : remplacez-les dès que possible par de vraies photos de chantier (champs `photo_hero`, `produit_exemple.photo`, ou les fichiers eux-mêmes).

**Logos** (champ `logos`, fichiers dans `public/logos/`) : uniquement des logos dont vous avez le droit d'usage, en notant qui l'a donné. Certifications RGE / QualiPAC / Qualibat du partenaire réel avec son accord ; marques que le partenaire installe vraiment ; programme dont vous êtes réellement partenaire ; logos officiels d'aides (MaPrimeRénov', Coup de pouce) seulement avec l'autorisation écrite de leur titulaire. Sans logo, l'emplacement affiche « ⚠ À COMPLÉTER ». Pour lister ce qui manque :

```bash
npm run config:check
```

La liste apparaît aussi en haut de `/admin`. Les champs marqués `[LÉGAL]` sont à remplir avant toute mise en ligne publique, en particulier `qui_rappelle_le_prospect`, qui est repris mot pour mot dans la case de consentement.

## 2. Installation en local

Prérequis : Node 22.

```bash
npm install
```

```bash
cp .env.example .env
```

Le plus simple pour développer est la CLI Netlify, qui charge les variables d'environnement et démarre une base Postgres locale (dans `.netlify/db`) :

```bash
npx netlify-cli dev
```

Appliquer les migrations à cette base locale :

```bash
npx netlify-cli database migrations apply
```

Sans la CLI, `npm run dev` lance Astro seul (la base locale de Netlify démarre aussi) ; exportez alors les variables de `.env` dans votre terminal. Avec `ADMIN_DEV_BYPASS=1`, `/admin` s'ouvre sans connexion **en local uniquement**.

## 3. Mise en ligne sur Netlify

1. Créer le site Netlify depuis ce dépôt GitHub. La commande de build (`npm run build`) et le dossier publié (`dist`) sont déjà dans `netlify.toml`.
2. **Base de données** : activer Netlify Database pour le site (onglet Database, ou `npx netlify-cli database init`). Netlify fournit `NETLIFY_DB_URL` et **applique automatiquement les migrations** de `netlify/database/migrations/` à chaque déploiement. Chaque Deploy Preview a sa propre branche de base.
3. **Variables d'environnement** : créer celles de `.env.example` (au minimum `IP_HASH_SALT`, puis Telegram et email).
4. **Identity** (accès à `/admin`) :
   - activer Netlify Identity ;
   - inscriptions : **Invite only** ;
   - inviter votre email, puis dans la fiche de l'utilisateur ajouter le rôle **`admin`** ;
   - le lien d'invitation ouvre `/admin/connexion`, où vous choisissez votre mot de passe.
5. Domaine : brancher le domaine de la CONFIG.

## 4. Ajouter une landing

1. Dupliquer un fichier de `src/content/landings/pac/`, par exemple `radiateurs.json` → `fioul.json`.
2. Changer `slug` (l'URL : `pac/fioul` → `/pac/fioul`), `nom`, `title`, `h1`, `sousTitre`, `puces`, `faq`…
3. Le `h1`, la première puce et le `title` reprennent les mots des annonces du groupe (meilleur niveau de qualité Google, clic moins cher).
4. `{ville}` dans le `h1` devient « dans le Nord » (puis le nom de la commune, à l'étape 2). Le texte entre astérisques (`*sur vos radiateurs*`) s'affiche en vert.
5. `sections` choisit les blocs et leur ordre : `schema`, `avantApres`, `atouts`, `pourVous`, `solutions`, `aides`, `exempleDevis`, `prix`, `etapes`, `realisations`, `avis`, `identite`, `faq`, `ctaFinal`. Dans les titres, `*texte*` s'affiche en vert.
6. `enabled: false` désactive la page ; `noindex: true` (par défaut) la garde hors de Google.

Aucun code à modifier : la page est générée au prochain build. Le schéma des champs est dans `src/content.config.ts`.

## 5. Ajouter une niche

1. Créer le questionnaire `src/forms/<niche>-v1.json` (même format que `pac-v1.json` : étapes `choice`, `postal`, `optional`, `contact`).
2. L'enregistrer dans `src/forms/index.ts`.
3. Ajouter la niche à l'énumération `niche` de `src/content.config.ts` et `src/forms/types.ts`.
4. Adapter le score si besoin (`src/lib/score.ts`, avec ses tests).
5. Créer les landings avec `formFlow: "<niche>-v1"`.

Le texte de consentement reprend le champ `projet` du questionnaire et sa version change automatiquement.

## 6. Base de données et migrations

Le schéma est écrit en TypeScript dans `src/lib/db/schema.ts`. Après une modification :

```bash
npm run db:generate -- --name description-du-changement
```

La migration SQL est créée dans `netlify/database/migrations/` ; vérifiez-la, commitez-la, et Netlify l'applique au déploiement.

Les données personnelles ne sont jamais dans la table `events` (mesure d'audience). Les IP ne sont jamais stockées en clair : seulement une empreinte HMAC avec le sel `IP_HASH_SALT`.

## 7. Consentement et cadre légal

- Le formulaire recueille une **demande de rappel à l'initiative du prospect, pour son projet** (jamais un « accord pour recevoir des offres ») ; la case n'est jamais pré-cochée.
- Chaque demande enregistre une preuve dans `consents` : texte exact, version, horodatage, URL, version de la landing, empreinte IP, navigateur, historique des étapes. Affichage et export : `/admin/leads/<id>/preuve` (bouton « Imprimer / PDF », ou `?format=json`).
- Retrait : lien dans l'email de confirmation (`/retrait`) ou bouton dans la fiche admin. Le lead passe en `opposition`.
- Doublons : même téléphone sous 30 jours → fusion dans le même lead, une preuve par demande, notification « 🔁 Relance ».
- Conservation : 3 ans après le dernier contact (`conservation_annees` dans la CONFIG). La fonction planifiée `netlify/functions/purge.mts` anonymise chaque nuit les leads expirés, efface les limites de débit de plus de 24 h et les statistiques de plus de 25 mois.

## 8. Tests

Tests unitaires et d'intégration (Vitest). Ceux qui touchent la base demandent une base PostgreSQL **jetable** (elle est vidée) ; sans `TEST_DATABASE_URL`, ils sont ignorés :

```bash
TEST_DATABASE_URL=postgres://postgres@localhost:5432/leadgen_test npm test
```

Parcours du formulaire sur mobile et desktop (Playwright). Le serveur de dev démarre la base locale Netlify ; les tests la vident :

```bash
npm run test:e2e
```

Vérification des types :

```bash
npm run check
```

## 9. Brancher le script Google Ads

Arrive à l'étape 4 (endpoint `/api/costs` et script à coller dans Google Ads > Outils > Scripts).
