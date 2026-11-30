/**
 * CONFIG du site : la section 0 du brief (docs/BRIEF.md).
 *
 * Règle : une valeur à `null` (ou une liste vide) = pas encore fournie.
 * Elle s'affiche alors « ⚠ À COMPLÉTER » sur le site : on n'invente rien.
 * `npm run config:check` liste tout ce qui manque.
 *
 * Aucun secret ici : les jetons passent par les variables d'environnement
 * Netlify (voir .env.example).
 */

export interface Partenaire {
  nom: string;
  siret: string;
  /** N° de qualification RGE, ou null si le partenaire n'en a pas. */
  rge: string | null;
}

export interface Avis {
  auteur: string;
  note: number;
  texte: string;
  /** Source vérifiable, ex. « Google, avril 2026 ». */
  source: string;
}

export interface Photo {
  /** Chemin sous /public/photos. Uniquement des photos réelles, avec autorisation. */
  src: string;
  alt: string;
  legende: string;
}

export type TrancheSurface = 'lt80' | '80_120' | '120_160' | 'gt160';

export const site = {
  /** Nom neutre et régional. Pas de Marianne, de bleu-blanc-rouge, de « .gouv », rien qui imite l'État ou EDF. */
  marque: 'Nord Devis Énergie' as string | null,
  /** ex. chauffage-nord-conseil.fr */
  domaine: null as string | null,

  /** Mentions légales obligatoires. */
  editeur: {
    raison_sociale: null as string | null,
    forme_capital: null as string | null,
    siret: null as string | null,
    adresse: null as string | null,
    directeur_publication: null as string | null,
    email_contact: null as string | null,
  },

  /**
   * Qui rappelle le prospect. Repris mot pour mot dans la case de consentement.
   * ex. « Chauffage Nord Conseil et l'installateur RGE partenaire de votre secteur : Technitoit (SIRET …) »
   */
  qui_rappelle_le_prospect: null as string | null,

  /** Affichés sur /partenaires et cités dans la politique de confidentialité. */
  partenaires_destinataires: [] as Partenaire[],

  /** Numéro suivi (renvoi d'appel), au format affiché : « 03 20 00 00 00 ». */
  telephone_affiche: '07 86 50 55 80' as string | null,
  /** Valeur donnée dans le brief, marquée « à ajuster ». */
  horaires_rappel: 'lun-ven 9h-19h, sam 9h-12h',
  /** ex. « sous 24 h ouvrées » */
  delai_rappel_promis: null as string | null,

  zone: {
    departement: '59',
    /**
     * Liste de codes postaux, ou motifs se terminant par « * » (ex. « 59* »).
     * null = pas encore fourni : on contrôle alors sur le département (59*).
     */
    codes_postaux_couverts: null as string[] | null,
  },

  /** N'affiche QUE ce qui est vrai. null = pas encore confirmé, donc non affiché. */
  offres_vraies: {
    /** Confirmé par l'éditeur le 30/11/2026 (bouton « Je demande mon étude à domicile gratuite »). */
    etude_gratuite_domicile: true as boolean | null,
    visite_technique_offerte: null as boolean | null,
    prime_cee_deduite_du_devis: null as boolean | null,
    reprise_ancienne_chaudiere: null as string | null,
  },

  /** Fourchettes TTC avant aides, pose comprise. ex. « 11 000 € – 14 000 € ». */
  prix_indicatifs_pac_pose: {
    lt80: null,
    '80_120': null,
    '120_160': null,
    gt160: null,
  } as Record<TrancheSurface, string | null>,

  /**
   * Exemple de devis affiché sur les landings (montants TTC en euros).
   * Champ ajouté au brief : il faut de vrais chiffres, marqués « exemple ».
   */
  exemple_devis: {
    libelle: 'Maison de 110 m², radiateurs à eau, ancienne chaudière fioul',
    fourniture_pose: null as number | null,
    prime_cee: null as number | null,
    maprimerenov: null as number | null,
  },

  preuves: {
    photos_chantiers: [] as Photo[],
    avis: [] as Avis[],
    /**
     * Note moyenne RÉELLE, affichée en pastille sur la photo du haut de page (« 4,5/5 Avis Google »).
     * ex. { note: 4.5, nombre: 37, source: 'Google', lien: 'https://g.page/r/…' } : la fiche Google de
     * l'entreprise ou du partenaire qui rappelle. Une note inventée est une pratique commerciale trompeuse
     * (amende DGCCRF, suspension Google Ads) : ne la remplir qu'avec la note visible sur la fiche.
     */
    note_globale: null as { note: number; nombre?: number; source: string; lien?: string } | null,
    /**
     * MAQUETTE DE PRÉSENTATION CLIENT (30/11/2026) : note d'exemple affichée tant que `demo` est vrai
     * et qu'aucune vraie note n'est renseignée. Mettre `demo: false` AVANT toute campagne ou trafic réel.
     */
    demo: true,
    note_demo: { note: 4.5, source: 'Google' } as { note: number; nombre?: number; source: string; lien?: string },
    /** Seulement celles du partenaire réel, avec son accord. ex. « RGE QualiPAC ». */
    certifications: [] as string[],
    /**
     * Chiffres clés réels de l'entreprise ou du partenaire, affichés dans le haut de page.
     * ex. { valeur: '+250', libelle: 'pompes à chaleur posées dans le Nord', source: 'registre chantiers 2024-2026' }.
     * Vide → on affiche à la place des repères vrais par construction (45 s, 0 €, etc.).
     */
    chiffres: [] as { valeur: string; libelle: string; source: string }[],
  },

  /**
   * Logos affichés sur le site (fichiers à déposer dans /public/logos).
   * UNIQUEMENT des logos dont vous avez le droit d'usage, et notez qui l'a donné dans `autorisation` :
   * - certification : RGE QualiPAC, Qualibat… du partenaire réel, avec son accord (et son n° de qualification) ;
   * - marque : fabricants que le partenaire installe réellement ;
   * - partenaire : programme dont vous êtes vraiment partenaire (ex. « Partenaire économies d'énergie » d'un fournisseur) ;
   * - aide : logo officiel d'une aide (MaPrimeRénov', Coup de pouce…), seulement avec l'autorisation écrite de son titulaire.
   * ex. { type: 'certification', nom: 'RGE QualiPAC', src: '/logos/qualipac.png', largeur: 120, hauteur: 60, autorisation: 'Technitoit, mail du 12/12/2026' }
   */
  logos: [
    {
      type: 'certification',
      nom: 'RGE QualiPAC 2025',
      src: '/logos/rge-qualipac-2025.webp',
      largeur: 981,
      hauteur: 585,
      autorisation: "Fourni par l'éditeur le 29/11/2026. À n'afficher que si l'installateur partenaire détient cette qualification (n° à indiquer dans partenaires_destinataires).",
    },
    {
      type: 'certification',
      nom: 'RGE Qualibat Efficacité énergétique ENR',
      src: '/logos/rge-qualibat.webp',
      largeur: 430,
      hauteur: 625,
      autorisation: "Fourni par l'éditeur le 29/11/2026. À n'afficher que si l'installateur partenaire détient cette qualification.",
    },
    {
      type: 'partenaire',
      nom: "CEE – Les certificats d'économies d'énergie",
      src: '/logos/cee.webp',
      largeur: 518,
      hauteur: 208,
      autorisation: "Fourni par l'éditeur le 29/11/2026. À n'afficher que si le partenaire est signataire d'une offre CEE (convention avec un fournisseur d'énergie).",
    },
    {
      type: 'marque',
      nom: 'Panasonic',
      src: '/logos/panasonic.webp',
      largeur: 600,
      hauteur: 101,
      autorisation: "Fourni par l'éditeur le 29/11/2026. À n'afficher que si le partenaire installe réellement des pompes à chaleur Panasonic.",
    },
  ] as {
    type: 'certification' | 'marque' | 'partenaire' | 'aide';
    nom: string;
    src: string;
    largeur: number;
    hauteur: number;
    autorisation: string;
  }[],

  /**
   * « Un exemple de pompe à chaleur que nous installons » (section produit).
   * Caractéristiques à recopier de la fiche technique du fabricant, jamais estimées.
   * ex. { valeur: '35 dB(A)', libelle: 'à 5 mètres, selon la fiche technique' }
   */
  produit_exemple: {
    nom: 'Panasonic Aquarea Haute Performance' as string | null,
    description:
      "pompe à chaleur air/eau bibloc (génération K, fluide R32) pour le chauffage et l'eau chaude sanitaire. Elle garde une eau à 60 °C même par −10 °C dehors : adaptée aux radiateurs des maisons du Nord." as
        | string
        | null,
    /*
     * Source : fiche officielle Panasonic « Aquarea Haute Performance Bi-bloc Génération K · R32 »
     * (A2W_LeafletAquareaHPKBB4P_FR_202307, panasonicproclub.com), lue le 30/11/2026.
     * À revoir si le partenaire pose une autre génération ou la version monobloc / All in One.
     */
    caracteristiques: [
      { valeur: '34 dB(A)', libelle: 'à 5 mètres pour le modèle 5 kW (pression sonore). Le calme d’une chambre à coucher.' },
      { valeur: '60 °C', libelle: 'd’eau en sortie, maintenus même par −10 °C dehors : de quoi chauffer vos radiateurs.' },
      { valeur: '−20 °C', libelle: 'chauffage assuré jusqu’à −20 °C extérieur (−25 °C selon la puissance du modèle).' },
      { valeur: 'A++', libelle: 'classe énergétique pour les radiateurs (eau à 55 °C), A+++ en plancher chauffant (35 °C).' },
      { valeur: '5 ans', libelle: 'de garantie Panasonic sur le compresseur.' },
    ] as { valeur: string; libelle: string }[],
    /**
     * Photo tirée de la fiche Panasonic. Usage réservé aux revendeurs / installateurs Panasonic :
     * le partenaire doit être installateur Panasonic (Pro Club). À remplacer par une photo de chantier réelle.
     */
    photo: '/img/pac-produit.webp',
    photo_credit: 'Photo : Panasonic',
  },

  /**
   * Pastille promotionnelle sur la photo du haut de page. Uniquement une information vraie.
   * La TVA à 5,5 % s'applique sous conditions (logement de plus de 2 ans, pose par un professionnel).
   */
  promo: {
    label: 'TVA réduite',
    valeur: '5,5 % au lieu de 20 %*',
    note: "* TVA à 5,5 % sur l'équipement et la pose par un professionnel, pour une résidence achevée depuis plus de 2 ans, sous conditions.",
  },

  /** Photo d'ambiance du haut de page (remplaçable par une vraie photo de chantier). */
  photo_hero: {
    mobile: '/img/hero-pac-800.webp',
    desktop: '/img/hero-pac-1600.webp',
    credit: "Photos d'illustration : Unsplash (alpha innotec, Immo Wegmann, Julian Hochgesang, Vitaly Gariev, Joel Muniz)",
  },

  notifications: {
    /** Adresse qui reçoit l'alerte « nouveau lead ». Peut aussi venir de l'env ALERT_EMAIL. */
    email_alerte: null as string | null,
  },

  google_ads: {
    conversion_id: null as string | null,
    conversion_label_lead: null as string | null,
  },

  formulaire: {
    /** Brief : « email optionnel ou obligatoire selon la CONFIG ». */
    email_obligatoire: false,
  },

  /** Durée de conservation des leads après le dernier contact (brief : 3 ans par défaut). */
  conservation_annees: 3,

  /** Identité visuelle proposée (le brief laisse le choix : sobre, chaleureuse, rassurante). */
  couleurs: {
    primaire: '#1f4e4a',
    accent: '#c8602a',
  },
};

export type SiteConfig = typeof site;
