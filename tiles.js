/* Mahjong Criollo — the 18 Argentine tile designs.
   Each icon is a compact inline SVG (4–6 simple shapes) in a warm bodegón palette. */
const SVG_OPEN = '<svg viewBox="0 0 64 48" fill="none" stroke="#3d2318" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">';
const icon = (body) => SVG_OPEN + body + '</svg>';

const TILE_TYPES = [
  {
    id: 'mate',
    label: 'MATE',
    icon: icon(`
      <path d="M19 19 Q15 31 22 39 Q30 46 39 42 Q48 37 45 25 Q43 19 38 18 Z" fill="#b9783e"/>
      <path d="M19 19 Q28 24 39 18 L38 13 Q29 19 20 15 Z" fill="#ead6ad"/>
      <path d="M34 17 L48 7" stroke-width="3.4"/>
      <path d="M46 9 L52 5" stroke="#d5a442" stroke-width="3.4"/>
      <path d="M51 6 Q57 6 57 12 Q51 13 51 6 Z" fill="#73843f" stroke-width="2"/>`)
  },
  {
    id: 'pava',
    label: 'PAVA',
    icon: icon(`
      <path d="M15 37 Q13 22 31 20 Q48 21 49 37 Q42 43 32 43 Q21 43 15 37 Z" fill="#c45b39"/>
      <path d="M45 31 Q52 29 56 20 L60 23 Q56 36 47 38 Z" fill="#a7472c"/>
      <path d="M21 21 Q21 9 32 7 Q43 9 43 21" stroke-width="3.4"/>
      <path d="M25 20 Q25 15 32 15 Q39 15 39 20 Z" fill="#dfa843"/>
      <circle cx="32" cy="12.5" r="2.6" fill="#3d2318" stroke="none"/>`)
  },
  {
    id: 'termo',
    label: 'TERMO',
    icon: icon(`
      <path d="M24 16 H40 Q43 16 43 20 V39 Q43 43 39 43 H25 Q21 43 21 39 V20 Q21 16 24 16 Z" fill="#73aec1"/>
      <rect x="22" y="8" width="20" height="9" rx="3" fill="#812738"/>
      <path d="M42 21 Q53 22 52 31 Q51 38 42 37" stroke-width="3.4"/>
      <rect x="22" y="27" width="20" height="6" fill="#e7c163" stroke="none"/>
      <rect x="23" y="39" width="18" height="4" rx="2" fill="#3d2318" stroke="none"/>`)
  },
  {
    id: 'torta',
    label: 'TORTA FRITA',
    icon: icon(`
      <path d="M11 30 Q9 20 20 16 Q28 10 38 15 Q50 14 53 26 Q55 38 43 41 Q32 45 21 40 Q12 37 11 30 Z" fill="#d99b45"/>
      <path d="M21 28 Q22 21 32 20 Q43 20 44 28 Q43 36 33 36 Q24 36 21 28 Z" fill="#f2cc7d" stroke="none"/>
      <path d="M27 23 Q32 19 37 21" stroke="#ae5b32" stroke-width="2.6"/>
      <path d="M30 31 Q35 34 40 30" stroke="#ae5b32" stroke-width="2.4"/>`)
  },
  {
    id: 'bizcochitos',
    label: 'BIZCOCHITOS',
    icon: icon(`
      <circle cx="22" cy="24" r="13" fill="#e7c67f"/>
      <circle cx="42" cy="22" r="12" fill="#efd394"/>
      <circle cx="34" cy="34" r="11" fill="#d8a95c"/>
      <circle cx="38" cy="31" r="1.4" fill="#3d2318" stroke="none"/>
      <circle cx="31" cy="37" r="1.4" fill="#3d2318" stroke="none"/>
      <circle cx="42" cy="37" r="1.4" fill="#3d2318" stroke="none"/>`)
  },
  {
    id: 'pepas',
    label: 'PEPAS',
    icon: icon(`
      <circle cx="32" cy="24" r="16" fill="#e6bd6d"/>
      <circle cx="32" cy="24" r="6.2" fill="#a92138" stroke-width="2"/>
      <circle cx="29.8" cy="21.6" r="2.2" fill="#ef8794" stroke="none"/>
      <circle cx="19" cy="30" r="1.3" fill="#8d6039" stroke="none"/>
      <circle cx="43.5" cy="32" r="1.3" fill="#8d6039" stroke="none"/>
      <circle cx="42" cy="14" r="1.3" fill="#8d6039" stroke="none"/>`)
  },
  {
    id: 'pastafrola',
    label: 'PASTAFROLA',
    icon: icon(`
      <path d="M13 25 L16 40 H48 L51 25 Z" fill="#d29345"/>
      <ellipse cx="32" cy="25" rx="21" ry="9" fill="#e8b45e"/>
      <ellipse cx="32" cy="24" rx="16.5" ry="5.8" fill="#bf6f2c" stroke-width="2"/>
      <path d="M20 21 L44 27 M23 27 L42 19 M29 19 L45 24" stroke="#f4d48e" stroke-width="2.4"/>`)
  },
  {
    id: 'pastelitos',
    label: 'PASTELITOS',
    icon: icon(`
      <polygon points="32,6 38.5,17.5 51.5,16.5 45,27.5 52,39.5 39,37.5 32,45 25,37.5 12,39.5 18.5,27.5 12.5,16.5 25.5,17.5" fill="#e3ad55"/>
      <polygon points="32,17 35,23 41.5,22.5 37,27.5 39,34 33.5,31 28,35 29.5,28 24.5,23.5 30,23" fill="#f3d088" stroke="none"/>
      <circle cx="32" cy="27" r="3.8" fill="#a82c36" stroke-width="1.8"/>`)
  },
  {
    id: 'asado',
    label: 'ASADO',
    icon: icon(`
      <path d="M11 30 H53 L48 40 Q32 45 16 40 Z" fill="#57412e"/>
      <path d="M22 21 Q17 15 24 9 Q25 14 30 15 Q29 21 24 22 Z" fill="#e3a83f" stroke-width="2"/>
      <path d="M37 21 Q35 16 41 12 Q42 17 46 18 Q45 23 40 23 Z" fill="#e3a83f" stroke-width="2"/>
      <path d="M16 23 Q32 15 48 23 L46 32 Q32 38 18 32 Z" fill="#b55131"/>
      <path d="M24 20 L22 35 M32 18 L32 36 M40 20 L42 35" stroke="#742b24" stroke-width="2.4"/>`)
  },
  {
    id: 'chorizo',
    label: 'CHORIZO',
    icon: icon(`
      <path d="M15 8 L47 40" stroke="#99724b" stroke-width="2.8"/>
      <path d="M22 16 Q11 29 25 37 Q40 45 47 33 Q51 27 45 21" stroke-width="12"/>
      <path d="M22 16 Q11 29 25 37 Q40 45 47 33 Q51 27 45 21" stroke="#b64c37" stroke-width="8"/>
      <path d="M22 23 L27 25 M25 30 L31 31 M34 36 L39 33" stroke="#6a2b21" stroke-width="2"/>`)
  },
  {
    id: 'chinchulin',
    label: 'CHINCHULÍN',
    icon: icon(`
      <circle cx="32" cy="25" r="15" stroke-width="11"/>
      <circle cx="32" cy="25" r="15" stroke="#c78943" stroke-width="7"/>
      <path d="M21 15 L24 21 M30 10 L31 17 M40 14 L38 20 M46 23 L39 25 M44 33 L38 31 M36 39 L34 32 M26 37 L28 31 M18 27 L24 26" stroke="#7a4a27" stroke-width="2.2"/>`)
  },
  {
    id: 'empanada',
    label: 'EMPANADA',
    icon: icon(`
      <path d="M9 24 Q20 12 32 12 Q45 12 55 24 Q50 39 32 41 Q14 39 9 24 Z" fill="#e0a444"/>
      <path d="M12 24 Q16 19 20 23 Q23 18 27 22 Q30 17 34 21 Q37 17 41 21 Q45 18 48 23 Q51 21 53 24" stroke="#9a572d" stroke-width="2.4"/>
      <path d="M24 33 Q31 37 39 33" stroke="#b66835" stroke-width="2.4"/>`)
  },
  {
    id: 'vino',
    label: 'VINO',
    icon: icon(`
      <path d="M20 8 H44 Q45 22 38 28 H26 Q19 22 20 8 Z" fill="#dbe7e3"/>
      <path d="M22 15 H42 Q41 24 37 27 H27 Q23 24 22 15 Z" fill="#852335" stroke="none"/>
      <path d="M32 28 V40" stroke-width="3"/>
      <path d="M22 41 H42" stroke-width="3.2"/>
      <path d="M25 12 Q24 17 25 21" stroke="#ffffff" stroke-width="1.8" opacity=".8"/>`)
  },
  {
    id: 'pinguino',
    label: 'PINGÜINO',
    icon: icon(`
      <path d="M20 22 Q19 9 32 8 Q45 9 44 22 Q46 35 39 42 Q32 45 25 42 Q18 35 20 22 Z" fill="#334652"/>
      <path d="M24 25 Q24 15 32 14 Q40 15 40 25 Q40 37 32 40 Q24 37 24 25 Z" fill="#f4e8d0" stroke="none"/>
      <polygon points="28,21 36,21 32,26" fill="#e0a53f" stroke-width="2"/>
      <path d="M27.5 18.5 h.1 M36.5 18.5 h.1" stroke-width="3.2"/>
      <path d="M43 18 Q55 16 53 28 Q52 35 43 33" stroke-width="3.4"/>
      <path d="M21 17 L12 13 L20 22 Z" fill="#334652"/>`)
  },
  {
    id: 'sifon',
    label: 'SIFÓN',
    icon: icon(`
      <path d="M25 16 H41 L46 40 Q46 43 42 43 H24 Q20 43 20 40 Z" fill="#74b5c8"/>
      <rect x="23" y="27" width="20" height="8" rx="2" fill="#f3e2c2" stroke-width="2"/>
      <rect x="27" y="10" width="12" height="7" rx="2.5" fill="#e5bd62"/>
      <path d="M32 10 V5 H47" stroke-width="3.4"/>
      <path d="M41 19 Q52 21 48 32" stroke-width="3.4"/>
      <circle cx="28" cy="22" r="2.1" fill="#eefafc" stroke="none"/>`)
  },
  {
    id: 'damajuana',
    label: 'DAMAJUANA',
    icon: icon(`
      <path d="M27 9 H39 V15 Q48 20 46 33 Q44 43 33 44 Q22 43 20 33 Q18 20 27 15 Z" fill="#8abbc6"/>
      <path d="M20 30 Q33 35 46 30 L45 37 Q41 43 33 44 Q25 43 21 37 Z" fill="#c9954a"/>
      <path d="M23 34 L43 34 M25 39 L41 39 M28 30 L28 40 M34 31 L34 43 M40 30 L40 40" stroke="#7b4d28" stroke-width="2"/>
      <path d="M40 18 Q54 15 52 28 Q51 35 44 33" stroke-width="3.4"/>
      <rect x="26" y="5" width="14" height="5" rx="2" fill="#b67c43"/>`)
  },
  {
    id: 'yerbera',
    label: 'YERBERA',
    icon: icon(`
      <rect x="15" y="11" width="34" height="32" rx="4" fill="#bf5838"/>
      <rect x="15" y="11" width="34" height="8" rx="4" fill="#8d3b2c"/>
      <rect x="18" y="23" width="28" height="14" rx="2" fill="#f5e6c8" stroke-width="2"/>
      <text x="32" y="33.2" text-anchor="middle" textLength="21" lengthAdjust="spacingAndGlyphs" font-family="Georgia, 'Times New Roman', serif" font-size="8.4" font-weight="700" fill="#702b23" stroke="none">YERBA</text>
      <circle cx="45" cy="40" r="1.8" fill="#73843f" stroke-width="1.4"/>`)
  },
  {
    id: 'vigilante',
    label: 'VIGILANTE',
    icon: icon(`
      <path d="M9 23 L33 18 L37 34 L13 40 Z" fill="#f1d688"/>
      <circle cx="19" cy="28" r="2.8" fill="#d9a53f" stroke-width="1.7"/>
      <circle cx="27" cy="34" r="2.1" fill="#d9a53f" stroke-width="1.7"/>
      <path d="M38 36 Q38 23 50 18 Q58 28 51 37 Q45 42 38 36 Z" fill="#d97835"/>
      <path d="M43 35 Q45 28 50 24" stroke="#9f4e22" stroke-width="2.2"/>`)
  }
];
