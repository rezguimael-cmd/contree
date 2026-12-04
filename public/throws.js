'use strict';
// Objets à lancer, dessinés à la main en SVG (aucun emoji), + petites particules.
// Utilise les dégradés partagés déclarés par avatars.js (gL, gS, gTop, gGold, gMetal, gGlass).
(function () {
  const vol = (tag, attrs, color) => `<${tag} ${attrs} fill="${color}"/><${tag} ${attrs} fill="url(#gS)"/><${tag} ${attrs} fill="url(#gL)"/>`;
  const svg = inner => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;

  const ART = {
    tomato: { n: 'Tomate', svg: svg(
      vol('ellipse', 'cx="50" cy="57" rx="33" ry="30"', '#d62828') +
      '<path d="M50 30 Q44 40 50 50 Q56 40 50 30" fill="#000" opacity=".12"/>' +
      '<path d="M50 29 L42 22 L47 30 L36 30 L46 34 L40 41 L50 35 L60 41 L54 34 L64 30 L53 30 L58 22Z" fill="#2f8a3a"/><path d="M50 30 Q51 20 56 15" stroke="#2f8a3a" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="38" cy="46" rx="8" ry="5" fill="#fff" opacity=".5" transform="rotate(-30 38 46)"/>') },
    egg: { n: 'Œuf', svg: svg(vol('path', 'd="M50 12 Q76 14 78 58 Q78 88 50 88 Q22 88 22 58 Q24 14 50 12Z"', '#f4e7d0') + '<ellipse cx="40" cy="34" rx="7" ry="11" fill="#fff" opacity=".6" transform="rotate(20 40 34)"/><circle cx="62" cy="66" r="1.5" fill="#c8a880"/><circle cx="58" cy="72" r="1" fill="#c8a880"/>') },
    beer: { n: 'Chope de bière', svg: svg(
      '<path d="M70 38 Q90 38 90 56 Q90 74 70 74" stroke="#d9e2ea" stroke-width="7" fill="none"/><path d="M70 38 Q90 38 90 56 Q90 74 70 74" stroke="#fff" stroke-opacity=".5" stroke-width="2" fill="none"/>' +
      '<rect x="22" y="28" width="50" height="62" rx="6" fill="#e8a31a"/><rect x="22" y="28" width="50" height="62" rx="6" fill="url(#gTop)"/>' +
      '<rect x="22" y="28" width="50" height="62" rx="6" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3"/><path d="M32 36 V82 M62 36 V82" stroke="#fff" stroke-opacity=".35" stroke-width="3"/>' +
      [[34, 70, 2], [44, 58, 1.6], [56, 76, 2.2], [50, 46, 1.4], [40, 84, 1.5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".7"/>`).join('') +
      '<path d="M18 30 Q16 16 30 18 Q36 8 48 14 Q60 6 68 16 Q80 14 77 30 Q78 38 70 36 Q66 42 58 36 Q50 44 42 36 Q32 42 28 34 Q18 38 18 30Z" fill="#fffaf0"/><path d="M24 24 Q32 20 40 22" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>') },
    poop: { n: 'Caca', svg: svg(
      vol('ellipse', 'cx="50" cy="78" rx="36" ry="13"', '#7a4a1f') + vol('ellipse', 'cx="50" cy="61" rx="27" ry="11"', '#8a5526') + vol('ellipse', 'cx="50" cy="45" rx="18" ry="9"', '#9a6230') +
      vol('path', 'd="M40 40 Q46 18 60 14 Q54 26 60 38Z"', '#a36a36') + '<path d="M30 78 Q50 70 70 78" stroke="#000" stroke-opacity=".2" stroke-width="2" fill="none"/>') },
    dart: { n: 'Fléchette', svg: svg(
      '<g transform="rotate(-35 50 50)"><path d="M50 4 L54 30 L46 30Z" fill="url(#gMetal)"/>' + vol('rect', 'x="44" y="30" width="12" height="34" rx="5"', '#c8102e') +
      '<rect x="44" y="40" width="12" height="4" fill="#111"/><rect x="47" y="64" width="6" height="12" fill="#222"/>' +
      '<path d="M50 70 L32 96 L50 88 L68 96Z" fill="#1f6fd1"/><path d="M50 70 L32 96 L50 88Z" fill="#fff" opacity=".25"/></g>') },
    rose: { n: 'Rose', svg: svg(
      '<path d="M50 52 Q46 72 50 96" stroke="#2f7a34" stroke-width="4" fill="none"/>' + vol('path', 'd="M50 76 Q32 70 28 80 Q40 86 50 80Z"', '#3a9a3e') + vol('path', 'd="M50 68 Q66 60 72 70 Q60 78 50 72Z"', '#3a9a3e') +
      vol('path', 'd="M30 34 Q28 58 50 60 Q72 58 70 34 Q62 44 50 42 Q38 44 30 34Z"', '#b3122a') + vol('path', 'd="M34 30 Q34 12 50 14 Q66 12 66 30 Q58 22 50 26 Q42 22 34 30Z"', '#d61f3a') +
      '<path d="M40 34 Q50 22 60 34 Q56 44 50 40 Q44 44 40 34Z" fill="#8e0a1e"/><path d="M45 33 Q50 27 55 33" stroke="#ff6b7d" stroke-width="2" fill="none"/>') },
    kiss: { n: 'Bisou', svg: svg(
      vol('path', 'd="M10 50 Q22 30 38 34 Q46 36 50 42 Q54 36 62 34 Q78 30 90 50 Q74 46 50 50 Q26 46 10 50Z"', '#d1102e') +
      vol('path', 'd="M10 52 Q50 50 90 52 Q76 76 50 78 Q24 76 10 52Z"', '#c00a26') + '<path d="M14 52 Q50 56 86 52" stroke="#5a0010" stroke-width="2" fill="none"/><ellipse cx="38" cy="62" rx="10" ry="4" fill="#fff" opacity=".45"/>') },
    champagne: { n: 'Champagne', svg: svg(
      '<g transform="rotate(25 50 50)">' + vol('path', 'd="M38 96 L38 52 Q38 40 45 34 L45 14 L55 14 L55 34 Q62 40 62 52 L62 96 Q50 100 38 96Z"', '#1d4a2a') +
      '<path d="M44 8 L56 8 L57 30 Q50 33 43 30Z" fill="url(#gGold)"/><rect x="41" y="58" width="18" height="20" rx="2" fill="#f3e9d2"/><path d="M44 64 H56 M44 70 H53" stroke="#8a6a3a" stroke-width="1.6"/>' +
      '<path d="M42 50 Q40 70 42 90" stroke="#fff" stroke-opacity=".45" stroke-width="3" fill="none"/></g>') },
    francesinha: { n: 'Francesinha', svg: svg(
      // assiette de sauce, pain de mie, viandes, fromage fondu qui coule et œuf au plat
      '<ellipse cx="50" cy="84" rx="44" ry="11" fill="#c2410c"/><ellipse cx="50" cy="84" rx="44" ry="11" fill="url(#gS)"/><ellipse cx="34" cy="81" rx="10" ry="2.5" fill="#fff" opacity=".3"/>' +
      vol('rect', 'x="16" y="62" width="68" height="16" rx="6"', '#e3ad6a') +
      '<path d="M16 62 Q30 56 50 60 Q70 56 84 62 L84 66 Q50 70 16 66Z" fill="#7a2e14"/><path d="M17 58 Q50 52 83 58 L83 62 Q50 64 17 62Z" fill="#f08a9a"/>' +
      vol('rect', 'x="15" y="42" width="70" height="17" rx="6"', '#e9b878') +
      vol('path', 'd="M12 40 Q14 30 50 30 Q86 30 88 40 L88 46 Q84 50 82 58 Q79 66 77 56 Q74 48 68 52 Q66 70 62 70 Q58 68 58 52 Q54 48 48 52 Q46 64 42 64 Q38 62 38 50 Q30 48 26 54 Q24 66 20 64 Q17 58 18 48 Q12 46 12 40Z"', '#ffc935') +
      '<path d="M20 36 Q40 31 58 33" stroke="#fff6c8" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>' +
      vol('path', 'd="M34 30 Q30 18 44 16 Q52 10 62 16 Q74 18 68 30 Q52 36 34 30Z"', '#fbf8f0') +
      '<circle cx="51" cy="23" r="7" fill="#f6a700"/><circle cx="51" cy="23" r="7" fill="url(#gS)"/><ellipse cx="48.5" cy="20.5" rx="2.5" ry="1.5" fill="#fff" opacity=".8"/>' +
      '') },
    finger: { n: "Doigt d'honneur", svg: svg(
      vol('rect', 'x="42" y="8" width="16" height="50" rx="8"', '#e9b48e') + '<path d="M45 12 Q50 8 55 12 L55 18 Q50 15 45 18Z" fill="#f7dccb"/><path d="M45 34 Q50 36 55 34 M45 44 Q50 46 55 44" stroke="#a8705a" stroke-width="1.3" fill="none"/>' +
      vol('path', 'd="M24 48 Q24 40 32 40 Q38 40 40 46 L42 46 L58 46 L60 44 Q62 38 68 38 Q76 38 76 46 L78 52 Q80 82 64 90 L38 90 Q22 82 24 48Z"', '#e9b48e') +
      '<path d="M30 48 Q31 42 36 44 M62 46 Q64 41 69 43 M38 52 Q40 58 38 60 M62 52 Q60 58 62 60" stroke="#a8705a" stroke-width="1.4" fill="none" stroke-linecap="round"/>' +
      vol('path', 'd="M24 56 Q16 60 20 70 Q26 78 38 72 Q42 64 36 60Z"', '#e3a882') + '<rect x="34" y="88" width="32" height="10" rx="3" fill="#3a4a6a"/>') },
    toy: { n: 'Gode-michet', svg: svg(
      '<g transform="rotate(-15 50 50)">' + vol('ellipse', 'cx="50" cy="86" rx="22" ry="8"', '#7a2a8a') +
      vol('path', 'd="M38 84 L38 30 Q38 10 50 10 Q62 10 62 30 L62 84Z"', '#b03ec6') +
      '<path d="M38 50 Q50 54 62 50 M38 62 Q50 66 62 62" stroke="#7a1a8a" stroke-width="2.5" fill="none"/><ellipse cx="50" cy="24" rx="12" ry="4" fill="#7a1a8a" opacity=".35"/>' +
      '<path d="M43 18 Q42 46 44 78" stroke="#fff" stroke-opacity=".6" stroke-width="3.5" fill="none" stroke-linecap="round"/></g>') },
    peach: { n: 'Pêche', svg: svg(
      vol('path', 'd="M50 30 Q28 18 16 44 Q8 72 30 86 Q42 92 50 84 Q58 92 70 86 Q92 72 84 44 Q72 18 50 30Z"', '#ff9a6a') +
      '<path d="M50 32 Q44 58 50 84" stroke="#c8503a" stroke-width="2.5" fill="none"/><ellipse cx="30" cy="48" rx="8" ry="12" fill="#ffd2b0" opacity=".6"/>' +
      vol('path', 'd="M50 30 Q56 12 74 12 Q66 28 50 30Z"', '#3a9a3e')) },
  };

  // Particules dessinées
  const P = {
    heart: c => svg(`<path d="M50 88 C10 60 18 22 50 40 C82 22 90 60 50 88Z" fill="${c || '#e8264a'}"/><ellipse cx="36" cy="44" rx="7" ry="4" fill="#fff" opacity=".5"/>`),
    drop: c => svg(`<path d="M50 8 Q78 50 74 68 Q70 92 50 92 Q30 92 26 68 Q22 50 50 8Z" fill="${c}"/><ellipse cx="42" cy="62" rx="5" ry="9" fill="#fff" opacity=".45"/>`),
    spark: c => svg(`<path d="M50 4 L58 42 L96 50 L58 58 L50 96 L42 58 L4 50 L42 42Z" fill="${c || '#ffe27a'}"/>`),
    petal: c => svg(`<path d="M50 10 Q86 40 50 90 Q14 40 50 10Z" fill="${c || '#c8102e'}"/><path d="M50 14 Q50 60 50 86" stroke="#fff" stroke-opacity=".3" stroke-width="3"/>`),
    shell: () => svg('<path d="M10 70 L30 20 L46 46 L60 14 L90 64 Q50 90 10 70Z" fill="#f4e7d0" stroke="#c8a880" stroke-width="3"/>'),
    fly: () => svg('<ellipse cx="34" cy="38" rx="20" ry="13" fill="#cfe8ff" opacity=".8" transform="rotate(-30 34 38)"/><ellipse cx="66" cy="38" rx="20" ry="13" fill="#cfe8ff" opacity=".8" transform="rotate(30 66 38)"/><ellipse cx="50" cy="60" rx="16" ry="20" fill="#1a1a1a"/><circle cx="44" cy="46" r="5" fill="#a01010"/><circle cx="56" cy="46" r="5" fill="#a01010"/>'),
    cork: () => svg(vol('path', 'd="M34 20 L66 20 L62 80 L38 80Z"', '#c8955a') + '<path d="M38 34 H62 M39 50 H61 M40 66 H60" stroke="#8a5a2a" stroke-width="3"/>'),
    lips: () => ART.kiss.svg0,
  };

  // Objets en image réaliste (rendus 3D détourés, dans /fx). Le dessin SVG reste dispo en .svg0.
  for (const id of Object.keys(ART)) {
    ART[id].svg0 = ART[id].svg;
    ART[id].svg = `<img src="/fx/${id}.png" alt="" draggable="false">`;
    new Image().src = `/fx/${id}.png`; // préchargement
  }
  window.THROW_ART = ART;
  window.FX_ART = P;
})();
