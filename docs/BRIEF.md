# Prompt Claude Code : site de réception du trafic (PAC air/eau, isolation, toiture) + dashboard

> **Mode d'emploi.** Remplis d'abord le bloc « CONFIG » (tout ce qui est marqué `[À REMPLIR]`). Crée un dossier vide, lance Claude Code dedans et colle tout ce fichier. Mets aussi ce fichier dans le dépôt, sous `docs/BRIEF.md`.

---

## 0. CONFIG (à remplir avant de lancer)

```yaml
marque: "[À REMPLIR] nom neutre et régional, ex. « Chauffage Nord Conseil ». Pas de Marianne, de bleu-blanc-rouge ni de « .gouv », et rien qui imite l'État ou EDF"
domaine: "[À REMPLIR] ex. chauffage-nord-conseil.fr"
editeur:            # mentions légales obligatoires
  raison_sociale: "[À REMPLIR]"
  forme_capital: "[À REMPLIR] ex. SASU au capital de 1 000 €"
  siret: "[À REMPLIR]"
  adresse: "[À REMPLIR]"
  directeur_publication: "[À REMPLIR]"
  email_contact: "[À REMPLIR]"
qui_rappelle_le_prospect: "[À REMPLIR] ex. « [marque] et l'installateur RGE partenaire de votre secteur : Technitoit (SIRET …) »"
partenaires_destinataires:   # affichés sur /partenaires et cités dans le consentement
  - nom: "[À REMPLIR]"
    siret: "[À REMPLIR]"
    rge: "[À REMPLIR] n° de qualification, ou vide"
telephone_affiche: "[À REMPLIR] numéro suivi (renvoi d'appel)"
horaires_rappel: "lun-ven 9h-19h, sam 9h-12h [À AJUSTER]"
delai_rappel_promis: "[À REMPLIR] ex. sous 24 h ouvrées"
zone:
  departement: "59"
  codes_postaux_couverts: "[À REMPLIR] liste, ou « 59* »"
offres_vraies:      # n'affiche QUE ce qui est vrai
  etude_gratuite_domicile: [À REMPLIR true/false]
  visite_technique_offerte: [À REMPLIR true/false]
  prime_cee_deduite_du_devis: [À REMPLIR true/false]
  reprise_ancienne_chaudiere: "[À REMPLIR] ou vide"
prix_indicatifs_pac_pose:   # page « prix » ; fourchettes TTC avant aides
  "< 80 m²": "[À REMPLIR]"
  "80-120 m²": "[À REMPLIR]"
  "120-160 m²": "[À REMPLIR]"
  "> 160 m²": "[À REMPLIR]"
preuves:
  photos_chantiers: "[À REMPLIR] dossier /public/photos, uniquement des photos réelles avec autorisation"
  avis: "[À REMPLIR] vrais avis avec source (Google, etc.), ou vide : la section se masque"
  logos_certifications: "[À REMPLIR] seulement ceux du partenaire réel, avec son accord"
notifications:
  telegram_bot_token: "env TELEGRAM_BOT_TOKEN"
  telegram_chat_id: "env TELEGRAM_CHAT_ID"
  email_alerte: "[À REMPLIR]"
google_ads:
  conversion_id: "[À REMPLIR] AW-XXXXXXXXX"
  conversion_label_lead: "[À REMPLIR]"
couleurs_logo: "[À REMPLIR] ou « propose une identité sobre, chaleureuse, rassurante »"
```

---

## 1. Ce que tu construis

Tu es mon développeur. Construis un **site de génération de leads** pour la rénovation énergétique et la toiture dans le **Nord (59)**, hébergé sur **Netlify**, avec :

1. **Des landing pages par intention de recherche.** Chaque groupe d'annonces Google Ads arrive sur sa propre page, avec un titre qui reprend la recherche et la ville du prospect.
2. **Un formulaire en plusieurs étapes** qui qualifie le prospect, garde une preuve de son consentement et enregistre le lead en base.
3. **Un tableau de bord privé `/admin`**, dans l'esprit de l'accueil Shopify : visiteurs, sessions, leads, taux de conversion, coût par lead, par page, par campagne, par mot-clé, plus un entonnoir étape par étape, les visiteurs en direct et la gestion des leads.

Trois niches partagent le même site et le même moteur : `pac` (pompe à chaleur air/eau, prioritaire, données prêtes), `isolation` (soufflage des combles) et `toiture` (rénovation, démoussage, hydrofuge). Pour isolation et toiture : moteur prêt, contenu provisoire, pages désactivées par défaut.

## 2. Stack imposée

- **Astro** (dernière version stable), sortie hybride : landings statiques et ultra-rapides, rendu à la demande pour `/admin` et `/api`. Adapter `@astrojs/netlify`.
- **TypeScript strict** partout.
- **Netlify Functions** pour l'API (`/api/*`).
- **Netlify Database** (Postgres managé, package `@netlify/database`, variable `NETLIFY_DB_URL`), avec **Drizzle ORM** et migrations dans `netlify/database/migrations/`. N'utilise **pas** l'ancien `@netlify/neon` (déprécié).
- **Netlify Identity** via le package `@netlify/identity` (pas `netlify-identity-widget` ni `gotrue-js`, dépréciés) pour protéger `/admin`, avec un rôle `admin`, inscriptions fermées et invitation seulement.
- CSS : ce que tu juges le plus léger et maintenable (CSS natif avec variables, ou Tailwind). Polices auto-hébergées. **Aucun framework JS lourd sur les landings** : JS vanilla ou une petite île (Preact) pour le formulaire.
- Graphiques du dashboard : une librairie légère (uPlot ou Chart.js), chargée seulement dans `/admin`.
- Tests : Vitest (logique) + Playwright (parcours formulaire, mobile et desktop).
- Avant de coder, lis les docs Netlify à jour sur Netlify Database, Identity et Functions : ces produits ont changé en 2025-2026.

## 3. Architecture des contenus

Une landing = un **gabarit commun** + un **fichier de contenu** (collection Astro `src/content/landings/*.json` ou `.md`). Je dois pouvoir créer une nouvelle page en dupliquant un fichier, sans toucher au code.

Champs d'un fichier landing :

```ts
{
  slug: "pac/radiateurs",          // URL finale : /pac/radiateurs
  niche: "pac" | "isolation" | "toiture",
  enabled: true,
  noindex: true,                   // landings Ads non indexées par défaut
  h1: "Une pompe à chaleur sur vos radiateurs {ville}",  // {ville} → "à Lille" ou "dans le Nord"
  sousTitre: "...",
  puces: ["...", "...", "..."],
  formFlow: "pac-v1",              // quel questionnaire
  sections: ["preuves", "avantApres", "solutions", "aides", "exempleDevis", "etapes", "realisations", "avis", "faq", "ctaFinal"],
  faq: [{ q: "...", r: "..." }],
  variantes: [{ id: "B", h1: "...", poids: 50 }]   // A/B test simple
}
```

### Insertion de la ville (ne jamais injecter un paramètre brut)

Les annonces envoient ce suffixe d'URL finale :

```
utm_source=google&utm_medium=cpc&utm_campaign={campaignid}&utm_content={adgroupid}&utm_term={keyword}&mt={matchtype}&loc={loc_physical_ms}&dev={device}
```

plus le `gclid` de l'auto-marquage.

- `loc` est un **identifiant de zone Google** (Geo Target ID), pas un nom de ville. Crée `data/geo-nord.json` (ID → nom de commune) et un script `scripts/build-geo.ts` qui le génère à partir du fichier CSV officiel des zones Google Ads (je le télécharge et le dépose dans `data/raw/`), filtré sur le Nord.
- Le `{ville}` affiché vient **uniquement** de cette liste blanche, ou d'un paramètre `?ville=` comparé à la même liste. Sinon : « dans le Nord ».
- `utm_term` n'est **jamais** affiché à l'écran. On l'enregistre seulement (on ne fait pas confiance au texte d'un mot-clé).
- Le remplacement se fait côté client après chargement, sans décalage visuel : le texte par défaut est déjà rendu, la ville le remplace juste après.

### Pages de départ

| URL | Niche | Intention (groupe Google Ads) | H1 proposé |
|---|---|---|---|
| `/pac/prix` | pac | prix PAC air/eau (+ marques + prix) | Prix d'une pompe à chaleur air/eau posée {ville} |
| `/pac/radiateurs` | pac | PAC sur radiateurs, maison ancienne, haute température | Une pompe à chaleur sur vos radiateurs existants {ville} |
| `/pac/fioul` | pac | sortir du fioul, chaudière ou PAC | Remplacer votre chaudière fioul par une pompe à chaleur {ville} |
| `/pac/installateur` | pac | installateur, pose, à proximité | Installation de pompe à chaleur air/eau {ville} |
| `/pac/surface` | pac | prix selon la surface (100, 150, 200 m²) | Le prix d'une pompe à chaleur selon la surface de votre maison |
| `/pac/economies` | pac | consommation, économies | Combien allez-vous économiser avec une pompe à chaleur ? |
| `/isolation/combles` | isolation | provisoire, `enabled:false` | Isolation des combles par soufflage {ville} |
| `/toiture/renovation` | toiture | provisoire, `enabled:false` | Rénovation de toiture {ville} |
| `/toiture/demoussage` | toiture | provisoire, `enabled:false` | Démoussage et traitement hydrofuge {ville} |

Plus : `/` (accueil de la marque, sobre), `/merci`, `/mentions-legales`, `/confidentialite`, `/cookies`, `/partenaires`.

**Correspondance annonce → page.** Le H1, la première puce et le titre de la page doivent reprendre les mots de l'annonce du groupe. C'est ce qui fait monter le niveau de qualité Google et baisser le coût du clic.

## 4. Structure d'une landing PAC (ordre et contenu)

Inspiré de ce qui marche chez les concurrents, en gardant seulement les éléments honnêtes.

1. **En-tête minimal** : logo + numéro cliquable. Pas de menu (une landing = une seule action).
2. **Hero** :
   - H1 avec la ville, sous-titre, 3 puces bénéfices.
   - **Première question du formulaire visible sans scroller sur mobile** (« Vous êtes : propriétaire / locataire »), à la manière d'Isolation Française ou Mon Chauffagiste Privé.
   - Petite ligne de réassurance : « Gratuit · sans engagement · 45 secondes ».
3. **Bandeau de preuves** : seulement les preuves vraies de la CONFIG (RGE du partenaire, note d'avis réelle avec sa source). Si la CONFIG est vide, le bandeau ne s'affiche pas.
4. **Avant / après** : « votre chaudière aujourd'hui » face à « la PAC demain », même circuit et mêmes radiateurs. Très fort pour l'angle radiateurs.
5. **Quelle solution chez vous** : 3 cartes (remplacement de chaudière, chauffage + eau chaude, hybride).
6. **Les aides, sans promesse** : 4 cartes (MaPrimeRénov' selon les revenus, prime CEE, TVA 5,5 %, éco-PTZ). Chacune dit « sous conditions ». Jamais « 1 € », « 100 % financé » ni « aides de l'État » en gros titre.
7. **Exemple de devis transparent**, sur le modèle de Mon Chauffagiste Privé : lignes fourniture et pose / prime CEE / MaPrimeRénov' / reste à charge, avec la mention « exemple, calculé lors de l'étude ». Sur `/pac/prix` et `/pac/surface` : tableau des fourchettes `prix_indicatifs_pac_pose`.
8. **4 étapes** : demande → rappel → étude à domicile → installation et mise en service.
9. **Réalisations** : photos réelles, sinon section masquée.
10. **Avis** : réels, sinon section masquée.
11. **FAQ** : accordéon, avec les vraies questions trouvées dans Semrush :
    - Combien coûte une pompe à chaleur (et son installation) ?
    - Peut-on garder ses radiateurs avec une pompe à chaleur ?
    - Est-ce que la PAC est économique, combien consomme-t-elle ?
    - Faut-il une autorisation pour installer une pompe à chaleur ?
    - Faut-il l'éteindre l'été ?
    - Fonctionne-t-elle quand il fait très froid ?
    - Quelles aides, et sous quelles conditions ?
    - Qui va me rappeler ?
12. **CTA final**, qui renvoie au formulaire.
13. **Bloc France Rénov' obligatoire**, avec la phrase exacte et le lien :
    « Avant de vous engager, le service public vous informe gratuitement pour préparer et sécuriser votre projet : www.france-renov.gouv.fr »
14. **Pied de page** : éditeur, liens légaux, partenaires, phrase « [marque] est une entreprise privée, sans lien avec l'administration ».
15. **Barre fixe en bas sur mobile** : « Appeler » + « Faire ma demande ».

Ton : clair, local (Nord), chaleureux, chiffres sourcés ou marqués « exemple ». Interdits : faux compteurs (« 12 000 PAC installées »), faux reportages TV, logos d'État, promesses chiffrées d'économies non sourcées (« -70 % »), avis inventés.

## 5. Le formulaire (cœur du système)

Composant unique piloté par une définition JSON (`src/forms/pac-v1.json`), réutilisable par niche. Une question par écran, gros boutons tactiles, barre de progression, bouton Retour, sauvegarde de l'avancement dans `sessionStorage`.

### Parcours `pac-v1`

1. **Vous êtes** : Propriétaire / Locataire.
   Locataire → écran poli « les aides et travaux concernent le propriétaire », lien France Rénov', fin. On enregistre l'événement mais pas de lead.
2. **Votre logement** : Maison / Appartement.
   Appartement → on continue, mais lead noté C.
3. **Chauffage actuel** : Fioul / Gaz / Électrique / Bois / Autre.
4. **Vous chauffez avec** : radiateurs à eau / plancher chauffant / radiateurs électriques / je ne sais pas.
5. **Surface chauffée** : < 80 / 80-120 / 120-160 / > 160 m².
6. **Code postal**, avec la commune déduite via l'API Géo (`geo.api.gouv.fr`) et le contrôle de zone. Hors zone → on enregistre quand même, avec `hors_zone=true`.
7. **Optionnel, « pour estimer vos aides »** : personnes dans le foyer + tranche de revenus, avec « je préfère ne pas répondre ».
8. **Coordonnées** :
   - prénom, nom, téléphone (validation française avec `libphonenumber-js`), email (optionnel ou obligatoire selon la CONFIG) ;
   - créneau de rappel préféré ;
   - **case de consentement non cochée par défaut**.

Champs cachés envoyés : `landing_slug`, `variant`, `utm_*`, `gclid`, `gbraid`, `wbraid`, `mt`, `loc`, `dev`, `referrer`, `session_id`, timestamps de chaque étape.

### Consentement et cadre légal (important : à respecter à la lettre)

- Le démarchage téléphonique en rénovation énergétique est **interdit, même avec accord**. Le site doit donc recueillir une **demande de rappel à l'initiative du prospect, pour son projet**, jamais un « accord pour recevoir des offres ».
- Texte de la case (versionné) :
  « Je demande à être rappelé(e) par [qui_rappelle_le_prospect] au sujet de mon projet de pompe à chaleur, aux coordonnées indiquées. Mes données sont traitées selon la [politique de confidentialité]. »
  Pas de case pré-cochée. Pas de partage à des tiers non nommés.
- **Preuve de consentement**, stockée avec chaque lead :
  - texte exact affiché + `consent_version` ;
  - horodatage, URL de la page et version de la landing ;
  - hash de l'IP (sel secret), user-agent ;
  - historique des étapes.
  Prévois `/admin/leads/:id/preuve`, qui affiche et exporte cette preuve en PDF ou JSON.
- **Retrait du consentement** : lien dans l'email de confirmation + bouton dans l'admin. Le lead passe en `opposition`.
- **Durée de conservation** paramétrable (3 ans après le dernier contact par défaut) + tâche planifiée de purge ou anonymisation.
- Pages `/confidentialite` et `/partenaires` générées depuis la CONFIG : finalités, base légale, destinataires nommés, durée, droits, contact.

### Anti-spam et qualité

- Champ piège (honeypot) + temps minimum de remplissage + limite de débit par hash d'IP.
- Option **Cloudflare Turnstile**, désactivée par défaut.
- Option **vérification du téléphone par SMS** (code à 4 chiffres), désactivée par défaut, avec un fournisseur interchangeable (Brevo ou Twilio).
- Détection des doublons (même téléphone sous 30 jours) : on fusionne et on notifie « relance ».

### Score du lead (A / B / C)

Fonction pure testée.
- **A** = propriétaire + maison + fioul/gaz/électrique + radiateurs à eau ou plancher + surface ≥ 80 m² + dans la zone.
- **C** = appartement, ou radiateurs électriques sans réseau d'eau, ou hors zone.
- **B** = le reste.

Le score est affiché dans l'admin et envoyé dans la notification.

### Après l'envoi

- Page `/merci` : prénom, « [qui rappelle] vous appelle [délai_rappel_promis] depuis le [telephone_affiche] », les 3 prochaines étapes, rappel France Rénov'.
- Option plus tard : prise de RDV directe (Cal.com).
- Email de confirmation au prospect (Resend ou Brevo), avec le lien de retrait.
- Notification **Telegram** immédiate. Format :
  `🔥 Lead A · PAC radiateurs · Lille · fioul · 120-160 m² · 06… · créneau matin`
  + lien vers la fiche admin. Plus un email d'alerte.

## 6. Mesure d'audience maison (sans cookie) + Google Ads

### Tracker interne

- Script < 2 ko, sans cookie, sans `localStorage` d'identifiant durable.
- `session_id` aléatoire dans `sessionStorage`.
- Visiteur unique : hash quotidien côté serveur de (sel du jour + IP + user-agent). On ne stocke jamais l'IP en clair.
- Événements :
  - `pageview`, `scroll_50`, `form_start`, `form_step` (n° et réponse non personnelle), `form_submit`, `click_call`, `click_cta`, `exit_locataire`, `variant_assigned` ;
  - avec `landing_slug`, `variant`, `utm_*`, `gclid` présent oui/non, `device`, `referrer`, `loc`.
- But : rester dans le cadre de l'**exemption de consentement de la CNIL pour la mesure d'audience**. Finalité limitée aux statistiques du site, données non réutilisées, information dans `/cookies` et lien d'opposition. Documente-le dans `/cookies`.

### Google Ads (soumis au consentement)

- Bannière de consentement légère (Accepter / Refuser / Personnaliser, refuser aussi visible qu'accepter) + **Consent Mode v2**. Le tag Google n'est chargé qu'après accord.
- Conversion « lead » sur `/merci`, plus **conversions améliorées pour les leads** (email et téléphone hachés en SHA-256), seulement si consentement.
- Le `gclid` (et `gbraid` / `wbraid`) est **toujours** stocké avec le lead : c'est une donnée du lead, pas un traceur. Il sert pour l'import hors ligne.
- **Import des conversions hors ligne** : bouton admin « Export conversions Google Ads ». C'est un CSV au format du modèle Google, avec gclid, nom de conversion, date et heure avec fuseau, valeur. Statuts exportables : `rdv`, `signe`. Prévois l'interface pour brancher plus tard l'API Google Ads.
- **Coûts** : endpoint `POST /api/costs`, protégé par un jeton secret, qui reçoit chaque jour les coûts par campagne, groupe d'annonces et date. Fournis le **script Google Ads** (JavaScript, `UrlFetchApp`) à coller dans Google Ads > Outils > Scripts, programmé chaque jour. Le dashboard calcule ensuite coût par lead et coût par lead A, par page et par groupe.

## 7. Le tableau de bord `/admin` (style Shopify)

Protégé par Netlify Identity (rôle `admin`). Mobile d'abord : je le consulte surtout sur téléphone.

1. **Accueil**
   - Sélecteur de période : aujourd'hui / hier / 7 j / 30 j / personnalisé, avec comparaison à la période précédente (flèche + %).
   - Cartes : Visiteurs · Sessions · Leads · Taux de conversion · Leads A · Dépense · Coût par lead · Coût par lead A.
   - Courbe des visiteurs et courbe des leads dans **deux petits graphiques séparés** (jamais de double axe).
   - « **En direct** » : visiteurs des 5 dernières minutes et pages vues, rafraîchi toutes les 15 s.
2. **Pages** : tableau par landing et variante. Sessions, démarrages de formulaire, leads, taux de conversion, coût par lead. Un clic → détail.
3. **Sources** : par campagne, groupe d'annonces, mot-clé (`utm_term`), type de correspondance, appareil, commune (`loc`).
4. **Entonnoir** : pour chaque formulaire, pourcentage de visiteurs qui passent chaque étape, abandon par étape, temps moyen. C'est là que je vois quelle question fait fuir.
5. **Leads** :
   - Liste filtrable : niche, score, statut, période, page, recherche par nom ou téléphone.
   - Fiche en panneau latéral : réponses, score, source, preuve de consentement, historique, notes, bouton Appeler (`tel:`), bouton WhatsApp.
   - Statuts : `nouveau` → `injoignable` → `qualifie` → `rdv` → `devis` → `signe` / `perdu` / `revendu` / `opposition`.
   - Champs `montant_signe`, `prix_revente`, `acheteur`.
   - Export CSV.
6. **Tests A/B** : variantes par landing, trafic réparti, conversion par variante, écart avec un indicateur simple (« pas encore assez de données » sous 100 visites par variante).
7. **Réglages** :
   - activer ou désactiver une landing ;
   - destinataires des notifications ;
   - acheteurs : nom, webhook, codes postaux, niches, prix. Envoi du lead en `POST` JSON signé HMAC, désactivé par défaut ;
   - durée de conservation ;
   - jetons (API coûts).

Style : sobre, lisible, grands chiffres, sans gadgets. Tableaux qui se transforment en cartes sur mobile.

## 8. Base de données (proposition, adapte si besoin)

- `landings_versions` (slug, version, hash du contenu, date)
- `sessions` (id, started_at, landing_slug, variant, utm_*, gclid_present, device, loc, referrer, visitor_hash_day)
- `events` (id, ts, session_id, type, landing_slug, variant, step, value, meta jsonb). Index sur (ts), (landing_slug, ts), (type, ts).
- `leads` (id, created_at, niche, landing_slug, variant, answers jsonb, score, hors_zone, prenom, nom, telephone, telephone_verifie, email, code_postal, commune, creneau, statut, notes, montant_signe, acheteur_id, prix_revente, gclid, gbraid, wbraid, utm_*, session_id, doublon_de)
- `consents` (lead_id, texte, version, ts, page_url, landing_version, ip_hash, user_agent, steps jsonb, retire_le)
- `lead_events` (lead_id, ts, type, detail) : historique des statuts et appels
- `costs` (date, campaign_id, adgroup_id, cout, clics, impressions)
- `buyers`, `deliveries` (envoi du lead à un acheteur, réponse, statut)

Les données personnelles ne sont jamais dans `events`. Les requêtes du dashboard passent par des vues ou fonctions SQL agrégées.

## 9. Performance, accessibilité, SEO

- Landings : **LCP < 2 s en 4G**, Lighthouse mobile ≥ 95 (performance, accessibilité, bonnes pratiques). Images en AVIF/WebP via `astro:assets`, dimensions fixées, pas de vidéo en hero.
- Zéro script tiers avant consentement. Formulaire utilisable au clavier, libellés reliés, contrastes AA, zones tactiles ≥ 44 px.
- `noindex` sur les landings Ads ; `/` et pages légales indexables ; `sitemap.xml` et `robots.txt` cohérents.
- En-têtes de sécurité dans `netlify.toml` : CSP stricte, HSTS, Referrer-Policy, Permissions-Policy.

## 10. Livraison par étapes (montre-moi le résultat à chaque étape)

1. **Socle** : projet Astro + Netlify + base + Identity + gabarit landing + `/pac/radiateurs` complète + formulaire `pac-v1` + enregistrement du lead + preuve de consentement + Telegram + `/merci` + pages légales. Tests Playwright du parcours complet sur mobile.
2. **Les 6 landings PAC** + insertion de la ville (`geo-nord.json`) + tracker interne + bannière de consentement + tag Google Ads.
3. **Dashboard** : accueil, pages, sources, entonnoir, leads, export CSV.
4. **Coûts et conversions** : `/api/costs` + script Google Ads + export des conversions hors ligne + coût par lead dans le dashboard.
5. **A/B tests, acheteurs (webhook), isolation et toiture** (contenu provisoire, désactivé).

À chaque étape :
- lance les tests ;
- déploie une **Deploy Preview** Netlify ;
- donne-moi l'URL et une liste de vérification de 5 lignes.

Ne mets jamais de secret dans le code : tout passe par les variables d'environnement Netlify, liste-les dans `.env.example`. Écris un `README.md` en français : installation, déploiement, ajouter une landing, ajouter une niche, brancher le script Google Ads.

## 11. Données de départ (issues de mon analyse Semrush, France)

| Groupe | Recherches/mois FR | Nord estimé | CPC moyen | Page |
|---|---|---|---|---|
| Prix PAC air/eau | 55 320 | ≈ 2 100 | 1,09 € | `/pac/prix` |
| Installateur, pose | 36 940 | ≈ 1 400 | 1,64 € | `/pac/installateur` |
| PAC sur radiateurs, maison ancienne | 13 510 | ≈ 510 | 0,76 € | `/pac/radiateurs` |
| Sortir du fioul, remplacer la chaudière | 9 380 | ≈ 360 | 1,30 € | `/pac/fioul` |
| Économies, consommation | 8 940 | ≈ 340 | 0,35 € | `/pac/economies` |
| Marques + prix | 3 930 | ≈ 150 | 0,71 € | `/pac/prix` |
| Prix selon la surface | 3 720 | ≈ 140 | 1,22 € | `/pac/surface` |

Ces chiffres servent à prioriser : soigne d'abord `/pac/prix`, `/pac/radiateurs` et `/pac/fioul`.

## 12. Ce que tu dois me demander avant de commencer

Si un champ `[À REMPLIR]` de la CONFIG est vide, **ne l'invente pas** : mets un texte de remplacement visible `⚠ À COMPLÉTER`, liste tous les manques à la fin de l'étape 1, et ne masque jamais un manque légal (mentions, éditeur, qui rappelle) derrière un faux contenu.
