/** 54 original, copyright-free inline SVG geometric, tactical, celestial & ornamental decals. */

export type DecalCategory = 'basic' | 'tactical' | 'celestial' | 'decor';

export interface DecalPreset {
  id: string;
  category: DecalCategory;
  nameZh: string;
  nameEn: string;
  viewBox: string;
  /** SVG inner markup using `currentColor` so layer color picker & foil mode work seamlessly */
  svgBody: string;
  defaultW: number;
  defaultH: number;
}

export const DECAL_PRESETS: DecalPreset[] = [
  // ── Basic Geometry (16) ─────────────────────────────────────────────────────
  {
    id: 'circle-solid',
    category: 'basic',
    nameZh: '实心圆',
    nameEn: 'Solid Circle',
    viewBox: '0 0 100 100',
    svgBody: '<circle cx="50" cy="50" r="44" fill="currentColor"/>',
    defaultW: 0.18,
    defaultH: 0.18,
  },
  {
    id: 'circle-ring',
    category: 'basic',
    nameZh: '单线圆环',
    nameEn: 'Circle Ring',
    viewBox: '0 0 100 100',
    svgBody: '<circle cx="50" cy="50" r="41" fill="none" stroke="currentColor" stroke-width="9"/>',
    defaultW: 0.22,
    defaultH: 0.22,
  },
  {
    id: 'double-ring',
    category: 'basic',
    nameZh: '双层同心环',
    nameEn: 'Double Ring',
    viewBox: '0 0 100 100',
    svgBody:
      '<g fill="none" stroke="currentColor"><circle cx="50" cy="50" r="44" stroke-width="5"/><circle cx="50" cy="50" r="32" stroke-width="3.5"/></g>',
    defaultW: 0.24,
    defaultH: 0.24,
  },
  {
    id: 'semicircle',
    category: 'basic',
    nameZh: '拱形半圆',
    nameEn: 'Semicircle',
    viewBox: '0 0 100 60',
    svgBody: '<path fill="currentColor" d="M6 54 A44 44 0 0 1 94 54 Z"/>',
    defaultW: 0.24,
    defaultH: 0.14,
  },
  {
    id: 'triangle-solid',
    category: 'basic',
    nameZh: '实心三角',
    nameEn: 'Solid Triangle',
    viewBox: '0 0 100 100',
    svgBody: '<polygon fill="currentColor" points="50,8 94,88 6,88"/>',
    defaultW: 0.2,
    defaultH: 0.2,
  },
  {
    id: 'triangle-outline',
    category: 'basic',
    nameZh: '空心三角',
    nameEn: 'Hollow Triangle',
    viewBox: '0 0 100 100',
    svgBody:
      '<polygon fill="none" stroke="currentColor" stroke-width="8" stroke-linejoin="miter" points="50,12 90,86 10,86"/>',
    defaultW: 0.22,
    defaultH: 0.22,
  },
  {
    id: 'diamond-solid',
    category: 'basic',
    nameZh: '实心菱形',
    nameEn: 'Solid Diamond',
    viewBox: '0 0 100 100',
    svgBody: '<polygon fill="currentColor" points="50,4 88,50 50,96 12,50"/>',
    defaultW: 0.18,
    defaultH: 0.18,
  },
  {
    id: 'diamond-outline',
    category: 'basic',
    nameZh: '空心菱形',
    nameEn: 'Hollow Diamond',
    viewBox: '0 0 100 100',
    svgBody:
      '<polygon fill="none" stroke="currentColor" stroke-width="8" points="50,8 86,50 50,92 14,50"/>',
    defaultW: 0.2,
    defaultH: 0.2,
  },
  {
    id: 'square-solid',
    category: 'basic',
    nameZh: '实心方格',
    nameEn: 'Solid Square',
    viewBox: '0 0 100 100',
    svgBody: '<rect x="10" y="10" width="80" height="80" fill="currentColor"/>',
    defaultW: 0.18,
    defaultH: 0.18,
  },
  {
    id: 'square-rounded',
    category: 'basic',
    nameZh: '圆角方框',
    nameEn: 'Rounded Frame',
    viewBox: '0 0 100 100',
    svgBody:
      '<rect x="10" y="10" width="80" height="80" rx="18" fill="none" stroke="currentColor" stroke-width="8"/>',
    defaultW: 0.2,
    defaultH: 0.2,
  },
  {
    id: 'pentagon',
    category: 'basic',
    nameZh: '正五边形',
    nameEn: 'Pentagon',
    viewBox: '0 0 100 100',
    svgBody: '<polygon fill="currentColor" points="50,6 94,38 77,92 23,92 6,38"/>',
    defaultW: 0.2,
    defaultH: 0.2,
  },
  {
    id: 'hexagon-solid',
    category: 'basic',
    nameZh: '实心六边形',
    nameEn: 'Solid Hexagon',
    viewBox: '0 0 100 100',
    svgBody: '<polygon fill="currentColor" points="50,5 91,27 91,73 50,95 9,73 9,27"/>',
    defaultW: 0.2,
    defaultH: 0.2,
  },
  {
    id: 'hexagon-grid',
    category: 'basic',
    nameZh: '六边形核心',
    nameEn: 'Hexagon Core',
    viewBox: '0 0 100 100',
    svgBody:
      '<polygon fill="none" stroke="currentColor" stroke-width="6" points="50,6 90,28 90,72 50,94 10,72 10,28"/><polygon fill="currentColor" points="50,26 70,38 70,62 50,74 30,62 30,38"/>',
    defaultW: 0.22,
    defaultH: 0.22,
  },
  {
    id: 'octagon',
    category: 'basic',
    nameZh: '正八边形',
    nameEn: 'Octagon',
    viewBox: '0 0 100 100',
    svgBody:
      '<polygon fill="none" stroke="currentColor" stroke-width="8" points="32,8 68,8 92,32 92,68 68,92 32,92 8,68 8,32"/>',
    defaultW: 0.22,
    defaultH: 0.22,
  },
  {
    id: 'cross-bold',
    category: 'basic',
    nameZh: '粗十字徽',
    nameEn: 'Bold Cross',
    viewBox: '0 0 100 100',
    svgBody:
      '<path fill="currentColor" d="M36 6 H64 V36 H94 V64 H64 V94 H36 V64 H6 V36 H36 Z"/>',
    defaultW: 0.18,
    defaultH: 0.18,
  },
  {
    id: 'plus-thin',
    category: 'basic',
    nameZh: '极简细十字',
    nameEn: 'Thin Plus',
    viewBox: '0 0 100 100',
    svgBody:
      '<g stroke="currentColor" stroke-width="6"><line x1="50" y1="8" x2="50" y2="92"/><line x1="8" y1="50" x2="92" y2="50"/></g>',
    defaultW: 0.18,
    defaultH: 0.18,
  },

  // ── Tactical & Heraldic (18) ────────────────────────────────────────────────
  {
    id: 'wing-crest',
    category: 'tactical',
    nameZh: '双翼剑徽',
    nameEn: 'Winged Crest',
    viewBox: '0 0 240 80',
    svgBody:
      '<g fill="currentColor"><polygon points="120,6 126,20 124,62 120,76 116,62 114,20"/><rect x="104" y="20" width="32" height="5" rx="2"/><path d="M108 26 L12 26 L26 35 L98 35 Z"/><path d="M102 38 L34 38 L46 46 L94 46 Z"/><path d="M96 49 L56 49 L68 56 L92 56 Z"/><path d="M132 26 L228 26 L214 35 L142 35 Z"/><path d="M138 38 L206 38 L194 46 L146 46 Z"/><path d="M144 49 L184 49 L172 56 L148 56 Z"/><polygon points="120,28 130,42 120,56 110,42"/></g>',
    defaultW: 0.42,
    defaultH: 0.14,
  },
  {
    id: 'laurel',
    category: 'tactical',
    nameZh: '月桂花环',
    nameEn: 'Laurel Wreath',
    viewBox: '0 0 160 120',
    svgBody:
      '<g fill="currentColor">' +
      Array.from({ length: 7 }, (_, i) => {
        const a = 115 + i * 21;
        const rad = (a * Math.PI) / 180;
        const cx = 80 + Math.cos(rad) * 52;
        const cy = 62 + Math.sin(rad) * 44;
        const cx2 = 160 - cx;
        return (
          `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="11" ry="5" transform="rotate(${a - 75} ${cx.toFixed(1)} ${cy.toFixed(1)})"/>` +
          `<ellipse cx="${cx2.toFixed(1)}" cy="${cy.toFixed(1)}" rx="11" ry="5" transform="rotate(${-(a - 75)} ${cx2.toFixed(1)} ${cy.toFixed(1)})"/>`
        );
      }).join('') +
      '</g>',
    defaultW: 0.34,
    defaultH: 0.25,
  },
  {
    id: 'chevron-double',
    category: 'tactical',
    nameZh: '双层战术折角',
    nameEn: 'Double Chevron',
    viewBox: '0 0 160 100',
    svgBody:
      '<g fill="currentColor"><polygon points="80,8 148,54 134,68 80,31 26,68 12,54"/><polygon points="80,38 148,84 134,98 80,61 26,98 12,84"/></g>',
    defaultW: 0.34,
    defaultH: 0.21,
  },
  {
    id: 'chevron-triple',
    category: 'tactical',
    nameZh: '三层 V 翼纹',
    nameEn: 'Triple V-Chevron',
    viewBox: '0 0 160 120',
    svgBody:
      '<g fill="currentColor"><polygon points="80,64 148,18 134,6 80,43 26,6 12,18"/><polygon points="80,90 148,44 134,32 80,69 26,32 12,44"/><polygon points="80,116 148,70 134,58 80,95 26,58 12,70"/></g>',
    defaultW: 0.32,
    defaultH: 0.24,
  },
  {
    id: 'shield',
    category: 'tactical',
    nameZh: '荣誉盾徽',
    nameEn: 'Honor Shield',
    viewBox: '0 0 100 120',
    svgBody:
      '<path fill="none" stroke="currentColor" stroke-width="6" d="M50 8 L88 22 V60 C88 86 69 102 50 112 C31 102 12 86 12 60 V22 Z"/><polygon fill="currentColor" points="50,34 57,52 76,52 60,64 66,82 50,70 34,82 40,64 24,52 43,52"/>',
    defaultW: 0.22,
    defaultH: 0.26,
  },
  {
    id: 'shield-split',
    category: 'tactical',
    nameZh: '双色骑士盾',
    nameEn: 'Knight Shield',
    viewBox: '0 0 100 120',
    svgBody:
      '<path fill="none" stroke="currentColor" stroke-width="6" d="M50 8 L88 22 V58 C88 86 69 103 50 112 C31 103 12 86 12 58 V22 Z"/><path fill="currentColor" d="M50 14 V105 C35 97 19 82 19 58 V27 Z"/>',
    defaultW: 0.22,
    defaultH: 0.26,
  },
  {
    id: 'crosshair',
    category: 'tactical',
    nameZh: '民主准星',
    nameEn: 'Target Reticle',
    viewBox: '0 0 120 120',
    svgBody:
      '<g fill="none" stroke="currentColor" stroke-width="4"><circle cx="60" cy="60" r="40"/><line x1="60" y1="6" x2="60" y2="34"/><line x1="60" y1="86" x2="60" y2="114"/><line x1="6" y1="60" x2="34" y2="60"/><line x1="86" y1="60" x2="114" y2="60"/></g><circle cx="60" cy="60" r="6" fill="currentColor"/>',
    defaultW: 0.24,
    defaultH: 0.24,
  },
  {
    id: 'crown',
    category: 'tactical',
    nameZh: '几何桂冠徽',
    nameEn: 'Geometric Crown',
    viewBox: '0 0 120 76',
    svgBody:
      '<path fill="currentColor" d="M12 64 L4 22 L36 42 L60 10 L84 42 L116 22 L108 64 Z"/><rect x="12" y="66" width="96" height="7" fill="currentColor"/>',
    defaultW: 0.22,
    defaultH: 0.14,
  },
  {
    id: 'sword-single',
    category: 'tactical',
    nameZh: '荣誉长剑',
    nameEn: 'Honor Sword',
    viewBox: '0 0 60 160',
    svgBody:
      '<g fill="currentColor"><polygon points="30,4 37,24 35,112 25,112 23,24"/><rect x="10" y="112" width="40" height="8" rx="3"/><rect x="25" y="120" width="10" height="26"/><circle cx="30" cy="150" r="7"/></g>',
    defaultW: 0.11,
    defaultH: 0.3,
  },
  {
    id: 'crossed-swords',
    category: 'tactical',
    nameZh: '交叉双剑',
    nameEn: 'Crossed Swords',
    viewBox: '0 0 120 120',
    svgBody:
      '<g fill="currentColor">' +
      '<g transform="rotate(45 60 60)"><polygon points="60,4 66,22 65,86 55,86 54,22"/><rect x="44" y="86" width="32" height="7" rx="2"/><rect x="56" y="93" width="8" height="19"/><circle cx="60" cy="115" r="5"/></g>' +
      '<g transform="rotate(-45 60 60)"><polygon points="60,4 66,22 65,86 55,86 54,22"/><rect x="44" y="86" width="32" height="7" rx="2"/><rect x="56" y="93" width="8" height="19"/><circle cx="60" cy="115" r="5"/></g>' +
      '</g>',
    defaultW: 0.24,
    defaultH: 0.24,
  },
  {
    id: 'eagle-wings',
    category: 'tactical',
    nameZh: '展翼雄鹰',
    nameEn: 'Eagle Wings',
    viewBox: '0 0 220 90',
    svgBody:
      '<g fill="currentColor"><path d="M110 22 L120 34 L110 76 L100 34 Z"/><path d="M98 30 L8 10 L24 28 L94 42 Z"/><path d="M95 45 L26 36 L44 52 L92 56 Z"/><path d="M93 58 L50 58 L66 70 L94 68 Z"/><path d="M122 30 L212 10 L196 28 L126 42 Z"/><path d="M125 45 L194 36 L176 52 L128 56 Z"/><path d="M127 58 L170 58 L154 70 L126 68 Z"/></g>',
    defaultW: 0.44,
    defaultH: 0.18,
  },
  {
    id: 'helmet-visor',
    category: 'tactical',
    nameZh: '战术面甲',
    nameEn: 'Tactical Visor',
    viewBox: '0 0 100 100',
    svgBody:
      '<path fill="currentColor" fill-rule="evenodd" d="M50 8 C24 8 14 26 14 48 L18 76 L34 90 L44 82 L50 92 L56 82 L66 90 L82 76 L86 48 C86 26 76 8 50 8 Z M24 44 L47 52 L44 62 L24 54 Z M76 44 L53 52 L56 62 L76 54 Z"/>',
    defaultW: 0.2,
    defaultH: 0.2,
  },
  {
    id: 'skull-geometric',
    category: 'tactical',
    nameZh: '几何骷髅',
    nameEn: 'Geometric Skull',
    viewBox: '0 0 100 110',
    svgBody:
      '<path fill="currentColor" fill-rule="evenodd" d="M50 8 C24 8 12 25 12 46 C12 61 21 71 28 76 L28 96 L40 96 L40 84 L46 84 L46 96 L54 96 L54 84 L60 84 L60 96 L72 96 L72 76 C79 71 88 61 88 46 C88 25 76 8 50 8 Z M26 42 L44 48 L36 62 L24 56 Z M74 42 L56 48 L64 62 L76 56 Z M50 60 L56 72 L44 72 Z"/>',
    defaultW: 0.2,
    defaultH: 0.22,
  },
  {
    id: 'lightning',
    category: 'tactical',
    nameZh: '闪电徽标',
    nameEn: 'Lightning Bolt',
    viewBox: '0 0 80 120',
    svgBody: '<polygon fill="currentColor" points="50,4 14,66 38,66 28,116 68,52 44,52"/>',
    defaultW: 0.14,
    defaultH: 0.21,
  },
  {
    id: 'flame-emblem',
    category: 'tactical',
    nameZh: '烈焰徽章',
    nameEn: 'Flame Emblem',
    viewBox: '0 0 100 120',
    svgBody:
      '<path fill="currentColor" d="M52 6 C54 24 44 34 38 42 C32 34 31 24 31 24 C18 38 14 58 18 76 C22 96 36 112 54 112 C74 112 86 96 86 74 C86 50 70 30 52 6 Z M52 62 C58 72 64 80 62 90 C60 98 54 102 48 100 C40 97 38 86 44 76 C47 70 50 66 52 62 Z"/>',
    defaultW: 0.18,
    defaultH: 0.22,
  },
  {
    id: 'hazard-tri',
    category: 'tactical',
    nameZh: '警示三角',
    nameEn: 'Hazard Warning',
    viewBox: '0 0 100 94',
    svgBody:
      '<path fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round" d="M50 10 L92 84 H8 Z"/><rect x="45" y="34" width="10" height="28" rx="4" fill="currentColor"/><circle cx="50" cy="73" r="6" fill="currentColor"/>',
    defaultW: 0.2,
    defaultH: 0.19,
  },
  {
    id: 'medal-ribbon',
    category: 'tactical',
    nameZh: '荣誉勋章',
    nameEn: 'Honor Medal',
    viewBox: '0 0 100 130',
    svgBody:
      '<g fill="currentColor"><polygon points="20,6 44,6 54,54 36,54"/><polygon points="56,6 80,6 64,54 46,54"/><circle cx="50" cy="84" r="34" fill="none" stroke="currentColor" stroke-width="7"/><polygon points="50,62 56,77 72,77 59,86 64,102 50,92 36,102 41,86 28,77 44,77"/></g>',
    defaultW: 0.18,
    defaultH: 0.24,
  },
  {
    id: 'arrow-tactical',
    category: 'tactical',
    nameZh: '战术箭头',
    nameEn: 'Tactical Arrow',
    viewBox: '0 0 100 120',
    svgBody:
      '<polygon fill="currentColor" points="50,6 92,54 68,54 68,112 50,94 32,112 32,54 8,54"/>',
    defaultW: 0.18,
    defaultH: 0.22,
  },

  // ── Celestial & Symbols (10) ────────────────────────────────────────────────
  {
    id: 'star-5',
    category: 'celestial',
    nameZh: '五角星',
    nameEn: '5-Point Star',
    viewBox: '0 0 100 100',
    svgBody:
      '<polygon fill="currentColor" points="50,6 62,38 96,38 68,58 79,92 50,71 21,92 32,58 4,38 38,38"/>',
    defaultW: 0.14,
    defaultH: 0.14,
  },
  {
    id: 'star-5-outline',
    category: 'celestial',
    nameZh: '空心五角星',
    nameEn: 'Outline Star',
    viewBox: '0 0 100 100',
    svgBody:
      '<polygon fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="miter" points="50,9 61,39 93,39 67,58 77,89 50,70 23,89 33,58 7,39 39,39"/>',
    defaultW: 0.16,
    defaultH: 0.16,
  },
  {
    id: 'star-4',
    category: 'celestial',
    nameZh: '四角星芒',
    nameEn: '4-Point Spark',
    viewBox: '0 0 100 100',
    svgBody: '<path fill="currentColor" d="M50 4 L59 41 L96 50 L59 59 L50 96 L41 59 L4 50 L41 41 Z"/>',
    defaultW: 0.13,
    defaultH: 0.13,
  },
  {
    id: 'star-6',
    category: 'celestial',
    nameZh: '六芒星徽',
    nameEn: '6-Point Star',
    viewBox: '0 0 100 100',
    svgBody:
      '<g fill="none" stroke="currentColor" stroke-width="6"><polygon points="50,6 88,72 12,72"/><polygon points="50,94 88,28 12,28"/></g>',
    defaultW: 0.2,
    defaultH: 0.2,
  },
  {
    id: 'star-8',
    category: 'celestial',
    nameZh: '八芒罗盘星',
    nameEn: '8-Point Compass',
    viewBox: '0 0 100 100',
    svgBody:
      '<polygon fill="currentColor" points="50,2 58,36 86,14 64,42 98,50 64,58 86,86 58,64 50,98 42,64 14,86 36,58 2,50 36,42 14,14 42,36"/><circle cx="50" cy="50" r="8" fill="none" stroke="currentColor" stroke-width="3"/>',
    defaultW: 0.22,
    defaultH: 0.22,
  },
  {
    id: 'astrolabe',
    category: 'celestial',
    nameZh: '星盘圆环',
    nameEn: 'Astrolabe Ring',
    viewBox: '0 0 120 120',
    svgBody:
      '<g fill="none" stroke="currentColor"><circle cx="60" cy="60" r="52" stroke-width="3.5"/><circle cx="60" cy="60" r="44" stroke-width="1.5" stroke-dasharray="4 4"/><circle cx="60" cy="60" r="36" stroke-width="2"/><ellipse cx="60" cy="60" rx="50" ry="18" stroke-width="1.5" transform="rotate(-24 60 60)"/><ellipse cx="60" cy="60" rx="50" ry="18" stroke-width="1.5" transform="rotate(24 60 60)"/></g>',
    defaultW: 0.36,
    defaultH: 0.36,
  },
  {
    id: 'circle-sunburst',
    category: 'celestial',
    nameZh: '日冕光芒圆',
    nameEn: 'Sunburst Halo',
    viewBox: '0 0 120 120',
    svgBody:
      '<g fill="currentColor">' +
      Array.from({ length: 16 }, (_, i) => {
        const deg = i * 22.5;
        return `<polygon points="58,4 62,4 60,34" transform="rotate(${deg} 60 60)"/>`;
      }).join('') +
      '<circle cx="60" cy="60" r="24" fill="none" stroke="currentColor" stroke-width="4"/></g>',
    defaultW: 0.3,
    defaultH: 0.3,
  },
  {
    id: 'crescent-moon',
    category: 'celestial',
    nameZh: '新月徽章',
    nameEn: 'Crescent Moon',
    viewBox: '0 0 100 100',
    svgBody:
      '<path fill="currentColor" d="M68 12 A40 40 0 1 0 88 70 A32 32 0 1 1 68 12 Z"/>',
    defaultW: 0.19,
    defaultH: 0.19,
  },
  {
    id: 'planet-ring',
    category: 'celestial',
    nameZh: '行星光环',
    nameEn: 'Ringed Planet',
    viewBox: '0 0 140 90',
    svgBody:
      '<g fill="currentColor"><circle cx="70" cy="45" r="24"/></g><ellipse cx="70" cy="45" rx="60" ry="14" fill="none" stroke="currentColor" stroke-width="6" transform="rotate(-18 70 45)"/>',
    defaultW: 0.28,
    defaultH: 0.18,
  },
  {
    id: 'heart-solid',
    category: 'celestial',
    nameZh: '爱心符号',
    nameEn: 'Solid Heart',
    viewBox: '0 0 100 94',
    svgBody:
      '<path fill="currentColor" d="M50 86 C20 64 6 48 6 29 C6 15 17 6 30 6 C39 6 46 11 50 18 C54 11 61 6 70 6 C83 6 94 15 94 29 C94 48 80 64 50 86 Z"/>',
    defaultW: 0.18,
    defaultH: 0.17,
  },

  // ── Frames, Stripes & Decor (10) ────────────────────────────────────────────
  {
    id: 'frame-double',
    category: 'decor',
    nameZh: '双线矩形边框',
    nameEn: 'Double Frame',
    viewBox: '0 0 120 160',
    svgBody:
      '<g fill="none" stroke="currentColor"><rect x="4" y="4" width="112" height="152" stroke-width="3.5"/><rect x="12" y="12" width="96" height="136" stroke-width="1.5"/></g>',
    defaultW: 0.44,
    defaultH: 0.58,
  },
  {
    id: 'frame-chamfer',
    category: 'decor',
    nameZh: '切角战术边框',
    nameEn: 'Chamfer Frame',
    viewBox: '0 0 140 160',
    svgBody:
      '<polygon fill="none" stroke="currentColor" stroke-width="6" points="22,6 118,6 134,22 134,138 118,154 22,154 6,138 6,22"/><polygon fill="none" stroke="currentColor" stroke-width="2" points="28,16 112,16 124,28 124,132 112,144 28,144 16,132 16,28"/>',
    defaultW: 0.44,
    defaultH: 0.5,
  },
  {
    id: 'corner-flourish',
    category: 'decor',
    nameZh: '古典角花',
    nameEn: 'Corner Flourish',
    viewBox: '0 0 80 80',
    svgBody:
      '<path fill="none" stroke="currentColor" stroke-width="5" d="M8 72 V14 H66"/><path fill="currentColor" d="M22 22 L38 22 L22 38 Z"/><circle cx="18" cy="18" r="4" fill="currentColor"/>',
    defaultW: 0.14,
    defaultH: 0.14,
  },
  {
    id: 'stripe-center',
    category: 'decor',
    nameZh: '中轴荣誉条纹',
    nameEn: 'Center Stripe',
    viewBox: '0 0 60 200',
    svgBody:
      '<g fill="currentColor"><rect x="20" y="0" width="20" height="200"/><rect x="8" y="0" width="5" height="200"/><rect x="47" y="0" width="5" height="200"/></g>',
    defaultW: 0.14,
    defaultH: 0.78,
  },
  {
    id: 'stripe-diagonal',
    category: 'decor',
    nameZh: '斜向警示条纹',
    nameEn: 'Diagonal Stripes',
    viewBox: '0 0 180 60',
    svgBody:
      '<g fill="currentColor">' +
      Array.from({ length: 6 }, (_, i) => {
        const x = i * 30;
        return `<polygon points="${x},60 ${x + 16},60 ${x + 36},0 ${x + 20},0"/>`;
      }).join('') +
      '</g>',
    defaultW: 0.52,
    defaultH: 0.12,
  },
  {
    id: 'hem-band',
    category: 'decor',
    nameZh: '下摆装饰横纹',
    nameEn: 'Hem Trim Band',
    viewBox: '0 0 200 28',
    svgBody:
      '<g fill="currentColor"><rect x="0" y="2" width="200" height="5"/><rect x="0" y="13" width="200" height="12"/></g>',
    defaultW: 0.68,
    defaultH: 0.08,
  },
  {
    id: 'diamond-line',
    category: 'decor',
    nameZh: '菱形分隔线',
    nameEn: 'Diamond Divider',
    viewBox: '0 0 200 32',
    svgBody:
      '<g fill="currentColor"><rect x="4" y="14" width="76" height="4"/><rect x="120" y="14" width="76" height="4"/><polygon points="100,2 114,16 100,30 86,16"/></g>',
    defaultW: 0.42,
    defaultH: 0.06,
  },
  {
    id: 'wave-ornament',
    category: 'decor',
    nameZh: '波浪装饰线',
    nameEn: 'Wave Divider',
    viewBox: '0 0 200 40',
    svgBody:
      '<path fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" d="M6 20 Q28 4 50 20 T94 20 T138 20 T194 20"/>',
    defaultW: 0.48,
    defaultH: 0.08,
  },
  {
    id: 'gear-tech',
    category: 'decor',
    nameZh: '工业齿轮',
    nameEn: 'Tech Gear',
    viewBox: '0 0 100 100',
    svgBody:
      '<g fill="currentColor">' +
      Array.from({ length: 8 }, (_, i) => {
        const deg = i * 45;
        return `<rect x="42" y="4" width="16" height="17" rx="2" transform="rotate(${deg} 50 50)"/>`;
      }).join('') +
      '<circle cx="50" cy="50" r="26" fill="none" stroke="currentColor" stroke-width="16"/></g>',
    defaultW: 0.2,
    defaultH: 0.2,
  },
  {
    id: 'musical-note',
    category: 'decor',
    nameZh: '摇滚音符',
    nameEn: 'Music Note',
    viewBox: '0 0 100 110',
    svgBody:
      '<g fill="currentColor"><ellipse cx="26" cy="84" rx="16" ry="11" transform="rotate(-18 26 84)"/><ellipse cx="74" cy="72" rx="16" ry="11" transform="rotate(-18 74 72)"/><rect x="37" y="20" width="8" height="62"/><rect x="85" y="10" width="8" height="60"/><polygon points="37,20 93,8 93,24 37,36"/></g>',
    defaultW: 0.16,
    defaultH: 0.18,
  },
];

const DECAL_MAP = new Map(DECAL_PRESETS.map((d) => [d.id, d]));

export function getDecalById(id: string): DecalPreset | undefined {
  return DECAL_MAP.get(id);
}

export function decalToDataUrl(preset: DecalPreset, color: string): string {
  const colored = preset.svgBody.replace(/currentColor/g, color);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${preset.viewBox}">${colored}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
