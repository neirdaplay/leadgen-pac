/**
 * Icônes colorées (48×48) des réponses du questionnaire, dessinées en SVG :
 * même rendu sur tous les téléphones, contrairement aux émojis.
 */
export const COLOR_ICONS: Record<string, string> = {
  // Propriétaire : clé dorée
  proprietaire:
    '<circle cx="16" cy="30" r="10" fill="#f5b700"/><circle cx="16" cy="30" r="4" fill="#fff6d6"/><path d="M23 23 39 7l4 4-3 3 3 3-3 3-3-3-2 2-3-3-5 5z" fill="#e0a100"/><circle cx="16" cy="30" r="10" fill="none" stroke="#b98500" stroke-width="2"/>',
  // Locataire : porte d'immeuble
  locataire:
    '<rect x="11" y="5" width="26" height="38" rx="2" fill="#c8874a"/><rect x="15" y="9" width="18" height="30" rx="1" fill="#e0a76b"/><circle cx="29" cy="25" r="2.2" fill="#f5b700"/><rect x="7" y="42" width="34" height="3" rx="1.5" fill="#8a5a2b"/>',
  // Maison : toit rouge, murs crème
  maison:
    '<path d="M24 6 4 22h6v20h28V22h6z" fill="#fff1dc"/><path d="M24 4 2 22l3 3L24 9l19 16 3-3z" fill="#e4572e"/><rect x="20" y="29" width="9" height="13" rx="1" fill="#9a6235"/><rect x="12" y="25" width="7" height="7" rx="1" fill="#7ec8e3"/><rect x="30" y="25" width="7" height="7" rx="1" fill="#7ec8e3"/><rect x="33" y="8" width="5" height="9" fill="#b23a1b"/>',
  // Appartement : immeuble bleu
  appartement:
    '<rect x="10" y="4" width="28" height="40" rx="2" fill="#5b8def"/><g fill="#ffe08a"><rect x="14" y="9" width="6" height="5" rx="1"/><rect x="28" y="9" width="6" height="5" rx="1"/><rect x="14" y="18" width="6" height="5" rx="1"/><rect x="28" y="18" width="6" height="5" rx="1"/><rect x="14" y="27" width="6" height="5" rx="1"/><rect x="28" y="27" width="6" height="5" rx="1"/></g><rect x="20" y="35" width="8" height="9" fill="#2f5fc4"/>',
  // Fioul : bidon orange + goutte noire
  fioul:
    '<rect x="9" y="12" width="26" height="32" rx="4" fill="#ff9f1c"/><rect x="9" y="20" width="26" height="3" fill="#d97706"/><rect x="9" y="33" width="26" height="3" fill="#d97706"/><rect x="14" y="7" width="10" height="6" rx="1.5" fill="#d97706"/><path d="M38 14s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z" fill="#263238"/>',
  // Gaz : flamme bleue
  gaz:
    '<path d="M24 3c3 8 14 13 14 25a14 14 0 0 1-28 0c0-7 4-11 7-14 1 5 4 8 7 8-3-8 0-14 0-19z" fill="#2f80ed"/><path d="M24 24c2 4 7 6 7 11a7 7 0 0 1-14 0c0-3 2-5 3-6 1 2 2 3 4 3-1-3 0-5 0-8z" fill="#9ed0ff"/>',
  // Électrique : éclair jaune
  electrique:
    '<circle cx="24" cy="24" r="21" fill="#fff4c2"/><path d="M27 4 10 27h11l-4 17 19-25H25z" fill="#ffc107" stroke="#f08c00" stroke-width="2" stroke-linejoin="round"/>',
  // Bois : bûches
  bois:
    '<rect x="6" y="26" width="34" height="12" rx="6" fill="#a0522d"/><rect x="10" y="12" width="32" height="12" rx="6" fill="#b5653a"/><circle cx="12" cy="32" r="6" fill="#deb887"/><circle cx="12" cy="32" r="3" fill="#c39566"/><circle cx="36" cy="18" r="6" fill="#deb887"/><circle cx="36" cy="18" r="3" fill="#c39566"/>',
  // Autre
  autre:
    '<circle cx="24" cy="24" r="20" fill="#ede7fb"/><circle cx="14" cy="24" r="4" fill="#7c5cd6"/><circle cx="24" cy="24" r="4" fill="#7c5cd6"/><circle cx="34" cy="24" r="4" fill="#7c5cd6"/>',
  // Radiateurs à eau : radiateur + ondes de chaleur + goutte
  radiateurs_eau:
    '<g fill="#e6ebf0" stroke="#90a4ae" stroke-width="1.5"><rect x="6" y="18" width="7" height="24" rx="3.5"/><rect x="14" y="18" width="7" height="24" rx="3.5"/><rect x="22" y="18" width="7" height="24" rx="3.5"/><rect x="30" y="18" width="7" height="24" rx="3.5"/></g><rect x="3" y="38" width="38" height="3" rx="1.5" fill="#90a4ae"/><g fill="none" stroke="#f0643c" stroke-width="2.4" stroke-linecap="round"><path d="M11 13c-2-2 2-4 0-7M19 13c-2-2 2-4 0-7M27 13c-2-2 2-4 0-7"/></g><path d="M41 4s5 6 5 9a5 5 0 0 1-10 0c0-3 5-9 5-9z" fill="#2f80ed"/>',
  // Plancher chauffant : lames de parquet + serpentin rouge
  plancher:
    '<rect x="4" y="30" width="40" height="12" rx="2" fill="#d9a066"/><path d="M4 36h40M17 30v6M31 36v6M24 30v6" stroke="#b07a45" stroke-width="1.5"/><path d="M8 25c4-4 8 4 12 0s8 4 12 0 6 2 8 2" fill="none" stroke="#e4572e" stroke-width="3" stroke-linecap="round"/><g fill="none" stroke="#f0643c" stroke-width="2.2" stroke-linecap="round"><path d="M14 17c-2-2 2-4 0-7M24 17c-2-2 2-4 0-7M34 17c-2-2 2-4 0-7"/></g>',
  // Radiateurs électriques : panneau + éclair
  radiateurs_electriques:
    '<rect x="5" y="14" width="34" height="26" rx="3" fill="#eef1f4" stroke="#90a4ae" stroke-width="1.5"/><path d="M10 20v14M15 20v14M20 20v14M25 20v14M30 20v14" stroke="#cfd8dc" stroke-width="2"/><circle cx="38" cy="12" r="9" fill="#ffc107"/><path d="M39 5 34 13h4l-1 6 5-8h-4z" fill="#fff"/>',
  // Je ne sais pas
  ne_sait_pas:
    '<circle cx="24" cy="24" r="20" fill="#ede7fb"/><path d="M18 18a6 6 0 1 1 8.5 5.5c-1.7.8-2.5 2-2.5 3.5v1.5" fill="none" stroke="#7c5cd6" stroke-width="3.5" stroke-linecap="round"/><circle cx="24" cy="35" r="2.3" fill="#7c5cd6"/>',
  // Surfaces : une maison qui grandit
  lt80: '<path d="M24 18 13 27v13h22V27z" fill="#bfe8d3"/><path d="M24 15 11 27l2 2 11-10 11 10 2-2z" fill="#10b96a"/><rect x="21" y="32" width="6" height="8" fill="#0b7a4b"/>',
  '80_120':
    '<path d="M24 13 9 25v16h30V25z" fill="#bfe8d3"/><path d="M24 9 6 25l2.5 2.5L24 14l15.5 13.5L42 25z" fill="#10b96a"/><rect x="20" y="31" width="8" height="10" fill="#0b7a4b"/>',
  '120_160':
    '<path d="M24 9 6 23v19h36V23z" fill="#bfe8d3"/><path d="M24 5 2 23l3 3L24 10l19 16 3-3z" fill="#10b96a"/><rect x="20" y="31" width="8" height="11" fill="#0b7a4b"/><rect x="10" y="27" width="6" height="6" fill="#fff"/><rect x="32" y="27" width="6" height="6" fill="#fff"/>',
  gt160:
    '<path d="M24 7 3 22v21h42V22z" fill="#bfe8d3"/><path d="M24 3 0 22l3 3L24 8l21 17 3-3z" fill="#10b96a"/><rect x="20" y="31" width="8" height="12" fill="#0b7a4b"/><rect x="8" y="26" width="7" height="6" fill="#fff"/><rect x="33" y="26" width="7" height="6" fill="#fff"/><rect x="8" y="35" width="7" height="5" fill="#fff"/><rect x="33" y="35" width="7" height="5" fill="#fff"/>',
};
