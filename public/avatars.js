'use strict';
// Personnages « Saloon noir » : portraits adultes en volume (lumière, ombres, reflets).
// avatarSVG(index, humeur) — humeur : null, 'hurt', 'love', 'angry', 'happy'
(function () {
  // Dégradés partagés, déclarés une seule fois dans la page
  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
<radialGradient id="gL" cx=".32" cy=".28" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".45" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<radialGradient id="gS" cx=".45" cy=".38" r=".68"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>
<radialGradient id="gV" cx=".5" cy=".42" r=".62"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient>
<linearGradient id="gTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
<linearGradient id="gGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5a6a7a"/><stop offset=".45" stop-color="#0b0f14"/><stop offset="1" stop-color="#2a3440"/></linearGradient>
<linearGradient id="gMetal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f6f8"/><stop offset=".4" stop-color="#9aa6b2"/><stop offset=".7" stop-color="#d8dee4"/><stop offset="1" stop-color="#6a7682"/></linearGradient>
<linearGradient id="gGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".45" stop-color="#e8b84a"/><stop offset="1" stop-color="#8a5a10"/></linearGradient>
<radialGradient id="gIris" cx=".4" cy=".35" r=".7"><stop offset=".3" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
<pattern id="pStub" width="2.2" height="2.2" patternUnits="userSpaceOnUse"><circle cx="1.1" cy="1.1" r=".42" fill="#1a120c"/></pattern>
</defs></svg>`;
  if (!document.getElementById('gL')) document.body.insertAdjacentHTML('afterbegin', DEFS);

  // Forme colorée + ombre + lumière = effet de volume
  const vol = (tag, attrs, color, extra = '') => `<${tag} ${attrs} fill="${color}" ${extra}/><${tag} ${attrs} fill="url(#gS)"/><${tag} ${attrs} fill="url(#gL)"/>`;
  const line = 'stroke="#000" stroke-opacity=".35" stroke-width="1.2" fill="none" stroke-linecap="round" stroke-linejoin="round"';

  const AV = [
    { n: 'Le Shérif', bg: '#c8792a', skin: '#d9a67c', hair: { t: 'short', c: '#8c8c8c' }, hat: { t: 'cowboy', c: '#6b4524', star: 1 }, iris: '#5d8fb5', brows: 'hard', stub: .55, must: '#9a9a9a', cloth: '#5a3a22', collar: '#d8c9a8' },
    { n: 'Rosa la Rousse', bg: '#7a1f3d', skin: '#f2d0b8', hair: { t: 'long', c: '#b8461d' }, iris: '#3f8f5a', lips: '#b3172d', fem: 1, brows: 'arch', earring: 'gold', mole: 1, cloth: '#1d1d1d', neck: 'lace' },
    { n: 'Le Hors-la-loi', bg: '#3a2a1e', skin: '#c99272', hair: { t: 'messy', c: '#2a1c12' }, hat: { t: 'cowboy', c: '#1d1a18' }, iris: '#6b4a2a', brows: 'hard', stub: .8, scar: 1, cloth: '#3a2414', bandana: '#8e1a24' },
    { n: 'La Chasseuse', bg: '#4a5a2a', skin: '#8a5a3c', hair: { t: 'ponytail', c: '#120c08' }, hat: { t: 'cowboy', c: '#8a6a44' }, iris: '#c08a2a', fem: 1, brows: 'hard', lips: '#7a3a34', earring: 'hoop', cloth: '#5a4026' },
    { n: 'Le Requin', bg: '#1f3a4a', skin: '#e0b08c', hair: { t: 'slick', c: '#141414' }, iris: '#333', glasses: 'aviator', mouth: 'smirk', stub: .35, cloth: '#141418', collar: '#f2f2f2', chain: 1 },
    { n: 'La Croupière', bg: '#0f4a35', skin: '#f0cdb4', hair: { t: 'bob', c: '#151515' }, hat: { t: 'visor' }, iris: '#5a3a2a', fem: 1, brows: 'arch', lips: '#c8102e', cloth: '#7a1a24', collar: '#f2f2f2', bow: '#111' },
    { n: 'Le Vieux Trappeur', bg: '#5a4632', skin: '#d6a07c', hair: { t: 'short', c: '#e6e6e6' }, hat: { t: 'fur' }, iris: '#7aa8c8', brows: 'bushy', bushy: '#eee', beard: { c: '#eeeeee', long: 1 }, wrinkles: 1, cloth: '#6a4a2a' },
    { n: 'Le Biker', bg: '#2a2a2e', skin: '#d8a688', hair: { t: 'bald' }, iris: '#4a3a2a', brows: 'hard', goatee: '#1a1a1a', earring: 'stud', tattoo: 1, cloth: '#121212', jacket: 1 },
    { n: 'La Veuve noire', bg: '#3a1030', skin: '#f3e2d8', hair: { t: 'bun', c: '#0d0d0d' }, hat: { t: 'veil' }, iris: '#6a2a5a', fem: 1, brows: 'arch', lips: '#3a0a1a', cloth: '#0d0d0d', neck: 'choker' },
    { n: 'Le Dandy', bg: '#5a3a7a', skin: '#efcfb2', hair: { t: 'side', c: '#d9b25a' }, hat: { t: 'top', c: '#1a1a1e' }, iris: '#4a7ab5', must: '#c8a04a', thinMust: 1, monocle: 1, mouth: 'smirk', cloth: '#2a1a3a', collar: '#f2f2f2', bow: '#8e1a24' },
    { n: 'Le Mercenaire', bg: '#4a4a3a', skin: '#c8906c', hair: { t: 'crew', c: '#6a6a6a' }, iris: '#5a6a4a', brows: 'hard', patch: 1, scar: 2, stub: .6, cloth: '#3a4a2a' },
    { n: 'La Pilote', bg: '#2a6a9a', skin: '#e8bc98', hair: { t: 'curly', c: '#5a3418' }, hat: { t: 'goggles' }, iris: '#4a8a5a', fem: 1, brows: 'arch', lips: '#b0524a', freckles: 1, cloth: '#7a4a24', collar: '#e8d8b8' },
    { n: 'Catrina', bg: '#b3202c', skin: '#f2ece4', hair: { t: 'long', c: '#121212' }, iris: '#3a2a1a', fem: 1, brows: 'none', lips: '#1a1a1a', paint: 1, flowers: 1, cloth: '#121212' },
    { n: 'Le Cyborg', bg: '#14283a', skin: '#cfa284', hair: { t: 'crew', c: '#2a2a2a' }, iris: '#3a5a7a', brows: 'hard', cyborg: 1, stub: .4, cloth: '#2a3440' },
    { n: 'Le Boss', bg: '#6a4a10', skin: '#6e4228', hair: { t: 'bald' }, iris: '#3a2214', brows: 'hard', beard: { c: '#bdbdbd' }, goldTooth: 1, mouth: 'smile', cloth: '#18181c', collar: '#f2f2f2', chain: 1 },
    { n: 'La Punk', bg: '#5a1a5a', skin: '#f0d0bc', hair: { t: 'mohawk', c: '#ff3d8b' }, iris: '#2a5a8a', fem: 1, brows: 'arch', lips: '#4a1a4a', liner: 1, nosering: 1, earring: 'stud', cloth: '#141414', jacket: 1 },
    { n: 'Le Diable', bg: '#2a0a0a', skin: '#b8322a', hair: { t: 'slick', c: '#0d0d0d' }, horns: 1, iris: '#f2c14e', brows: 'hard', goatee: '#0d0d0d', mouth: 'smirk', cloth: '#0d0d0d', collar: '#8e1a24' },
    { n: 'La Duchesse', bg: '#4a4a6a', skin: '#ecc8b0', hair: { t: 'updo', c: '#d6d6dc' }, iris: '#5a6aa8', fem: 1, brows: 'arch', lips: '#a03a4a', wrinkles: 1, pearls: 1, earring: 'pearl', cloth: '#3a2a5a' },
  ];

  const FACE = 'M29 49 Q29 25 50 25 Q71 25 71 49 Q71 68 61 78 Q50 86 39 78 Q29 68 29 49Z';
  const JAW = 'M30 56 Q31 70 40 78 Q50 86 60 78 Q69 70 70 56 Q66 66 58 69 Q50 72 42 69 Q34 66 30 56Z';
  const heart = (x, y, s) => `<path d="M${x} ${y + s * .9} C${x - s * 1.6} ${y - s * .2} ${x - s * .8} ${y - s * 1.3} ${x} ${y - s * .4} C${x + s * .8} ${y - s * 1.3} ${x + s * 1.6} ${y - s * .2} ${x} ${y + s * .9}Z" fill="#e8264a"/>`;
  const star = (x, y, r) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + (x + rr * Math.cos(a)).toFixed(1) + ' ' + (y + rr * Math.sin(a)).toFixed(1); } return `<path d="${d}Z" fill="url(#gGold)" stroke="#6a4a10" stroke-width=".6"/>`; };

  function eye(x, a, kind) {
    if (kind === 'closed') return `<path d="M${x - 7} 52 Q${x} 56 ${x + 7} 52" stroke="#1a120c" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
    if (kind === 'squeeze') return `<path d="M${x - 6.5} 49.5 L${x + 5} 52.5 L${x - 6.5} 55.5" stroke="#1a120c" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" transform="${x > 50 ? `scale(-1 1) translate(${-2 * x} 0)` : ''}"/>`;
    if (kind === 'heart') return heart(x, 52, 4.6);
    const lid = a.fem ? 2.1 : 1.4;
    return `${a.liner ? `<path d="M${x - 8} 51 Q${x} 44 ${x + 9} 50 L${x + 11} 48" stroke="#0d0d0d" stroke-width="2.4" fill="none"/>` : ''}
<path d="M${x - 7} 52 Q${x} 46 ${x + 7} 52 Q${x} 56.5 ${x - 7} 52Z" fill="#f4eee8"/>
<circle cx="${x}" cy="52" r="3.3" fill="${a.iris}"/><circle cx="${x}" cy="52" r="3.3" fill="url(#gIris)"/><circle cx="${x}" cy="52" r="1.5" fill="#0b0705"/><circle cx="${x + 1.2}" cy="50.8" r="1" fill="#fff"/>
<path d="M${x - 7.4} 52 Q${x} 45.6 ${x + 7.4} 52" stroke="#1a120c" stroke-width="${lid}" fill="none" stroke-linecap="round"/>
${a.fem ? `<path d="M${x + (x < 50 ? -7.4 : 7.4)} 52 l${x < 50 ? -1.8 : 1.8} -1.6" stroke="#1a120c" stroke-width="1.4" stroke-linecap="round"/>` : ''}
<path d="M${x - 6} 55.2 Q${x} 57.5 ${x + 6} 55.2" stroke="#000" stroke-opacity=".18" stroke-width="1" fill="none"/>`;
  }
  function brows(t, c, mood) {
    const b = mood === 'angry' ? 'angry' : mood === 'hurt' ? 'worried' : t;
    const p = {
      hard: ['M33 45 Q39 42.5 46 44.5 L46 46 Q39 44.8 33 46.6Z', 'M67 45 Q61 42.5 54 44.5 L54 46 Q61 44.8 67 46.6Z'],
      arch: ['M33 45.5 Q38 40.5 46 43.5 L46 44.6 Q38 42.3 33 46.4Z', 'M67 45.5 Q62 40.5 54 43.5 L54 44.6 Q62 42.3 67 46.4Z'],
      bushy: ['M32 46 Q38 40 47 43.5 L47 46 Q39 44 32 47.5Z', 'M68 46 Q62 40 53 43.5 L53 46 Q61 44 68 47.5Z'],
      angry: ['M33 42.5 L46.5 46.5 L46 48.2 L33 44.5Z', 'M67 42.5 L53.5 46.5 L54 48.2 L67 44.5Z'],
      worried: ['M33 45.5 L46 41.5 L46.4 43.2 L33.4 47.2Z', 'M67 45.5 L54 41.5 L53.6 43.2 L66.6 47.2Z'],
    }[b];
    if (!p || t === 'none') return '';
    return p.map(d => `<path d="${d}" fill="${c}"/>`).join('');
  }
  function mouth(a, mood) {
    const lc = a.lips || '#a8665a';
    const k = mood === 'hurt' ? 'o' : mood === 'happy' || mood === 'love' ? 'smile' : mood === 'angry' ? 'frown' : (a.mouth || 'neutral');
    if (k === 'o') return `<ellipse cx="50" cy="71" rx="4.2" ry="5" fill="#2a0e0a"/><ellipse cx="50" cy="73.5" rx="2.6" ry="1.6" fill="#b3424a"/><ellipse cx="50" cy="71" rx="4.2" ry="5" fill="none" stroke="${lc}" stroke-width="1.6"/>`;
    if (k === 'smile') return `<path d="M41 68.5 Q50 77.5 59 68.5 Q50 70.8 41 68.5Z" fill="#fbf6f0"/>${a.goldTooth ? '<rect x="52" y="69.2" width="3" height="3" rx=".6" fill="url(#gGold)"/>' : ''}<path d="M41 68.5 Q50 77.5 59 68.5" stroke="${lc}" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M40 68 Q50 70 60 68" stroke="${lc}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    if (k === 'frown') return `<path d="M43 72 Q50 67.5 57 72" stroke="${lc}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
    const up = k === 'smirk' ? 'M43 70.5 Q47 69 50 69.8 Q53.5 68.6 58 68.2 Q51 71.6 43 70.5Z' : 'M43 70 Q46.5 68.4 50 69.4 Q53.5 68.4 57 70 Q50 71.4 43 70Z';
    const lo = k === 'smirk' ? 'M43.5 70.6 Q50.5 74.6 57.5 68.6 Q51 71.8 43.5 70.6Z' : 'M43.5 70.2 Q50 75 56.5 70.2 Q50 71.6 43.5 70.2Z';
    return `<path d="${up}" fill="${lc}"/><path d="${lo}" fill="${lc}"/><path d="${lo}" fill="url(#gL)"/><path d="M44 70.4 Q50 71.4 56.5 70.2" stroke="#2a0e0a" stroke-opacity=".5" stroke-width=".8" fill="none"/>`;
  }
  function hairBack(h) {
    if (!h) return '';
    switch (h.t) {
      case 'long': return vol('path', 'd="M26 48 Q22 20 50 19 Q78 20 74 48 Q80 66 78 92 Q66 98 62 84 L38 84 Q34 98 22 92 Q20 66 26 48Z"', h.c);
      case 'ponytail': return vol('path', 'd="M68 36 Q86 40 84 66 Q82 82 74 90 Q78 70 70 52Z"', h.c);
      case 'bob': return vol('path', 'd="M26 50 Q23 22 50 21 Q77 22 74 50 L75 70 Q68 74 64 66 L36 66 Q32 74 25 70Z"', h.c);
      case 'curly': return [[30, 34], [42, 26], [56, 25], [68, 32], [26, 48], [74, 48], [27, 62], [73, 62]].map(([x, y]) => vol('circle', `cx="${x}" cy="${y}" r="10"`, h.c)).join('');
      case 'bun': case 'updo': return vol('circle', `cx="50" cy="${h.t === 'updo' ? 17 : 21}" r="${h.t === 'updo' ? 12 : 9}"`, h.c);
      default: return '';
    }
  }
  function hairFront(h) {
    if (!h) return '';
    switch (h.t) {
      case 'short': return vol('path', 'd="M29 46 Q28 24 50 23 Q72 24 71 46 Q68 34 60 32 Q50 30 40 32 Q32 34 29 46Z"', h.c);
      case 'messy': return vol('path', 'd="M28 48 Q26 22 50 22 Q74 22 72 48 Q70 38 64 35 L62 40 L57 33 L52 39 L47 32 L42 38 L38 33 Q31 37 28 48Z"', h.c);
      case 'slick': return vol('path', 'd="M29 44 Q29 21 52 21 Q73 22 71 44 Q68 30 56 28 Q42 27 34 34 Q30 38 29 44Z"', h.c) + `<path d="M36 30 Q50 25 66 31 M38 34 Q52 28 68 36" ${line} stroke-opacity=".25"/>`;
      case 'side': return vol('path', 'd="M29 46 Q28 22 48 21 Q72 21 71 44 Q62 32 46 34 Q40 35 36 38 Q31 41 29 46Z"', h.c);
      case 'crew': return vol('path', 'd="M30 42 Q31 25 50 24.5 Q69 25 70 42 Q66 31 50 30.5 Q34 31 30 42Z"', h.c);
      case 'long': case 'bob': return vol('path', 'd="M28 50 Q27 23 50 23 Q73 23 72 50 Q66 34 54 33 Q58 38 56 41 Q46 33 36 37 Q31 42 28 50Z"', h.c);
      case 'ponytail': return vol('path', 'd="M29 46 Q28 23 50 23 Q72 23 71 46 Q66 33 50 32 Q34 33 29 46Z"', h.c);
      case 'curly': return [[36, 31], [47, 28], [58, 29], [66, 35]].map(([x, y]) => vol('circle', `cx="${x}" cy="${y}" r="7"`, h.c)).join('');
      case 'bun': case 'updo': return vol('path', 'd="M29 47 Q28 24 50 24 Q72 24 71 47 Q64 31 50 31 Q36 31 29 47Z"', h.c);
      case 'mohawk': return vol('path', 'd="M44 34 Q42 14 50 6 Q58 14 56 34 Q50 30 44 34Z"', h.c) + `<path d="M31 42 Q34 32 44 30 M69 42 Q66 32 56 30" stroke="#000" stroke-opacity=".25" stroke-width="2.5" fill="none"/>`;
      default: return '';
    }
  }
  function hat(h, a) {
    if (a.horns) return vol('path', 'd="M33 33 Q24 26 27 12 Q33 26 40 29Z"', '#e8dcc8') + vol('path', 'd="M67 33 Q76 26 73 12 Q67 26 60 29Z"', '#e8dcc8');
    if (!h) return '';
    switch (h.t) {
      case 'cowboy': return vol('path', 'd="M32 33 Q30 9 43 11 Q50 16 57 11 Q70 9 68 33Z"', h.c) + `<path d="M31.6 28 Q50 32 68.4 28 L68 33 Q50 36.5 32 33Z" fill="#000" opacity=".45"/>` +
        vol('path', 'd="M8 34 Q12 42 50 42 Q88 42 92 34 Q87 27 70 31 Q50 36 30 31 Q13 27 8 34Z"', h.c) + `<path d="M12 35 Q50 41 88 35" stroke="#000" stroke-opacity=".35" stroke-width="1" fill="none"/>` + (h.star ? star(50, 22, 5.5) : '');
      case 'top': return vol('rect', 'x="35" y="4" width="30" height="28" rx="2"', h.c) + '<rect x="35.4" y="24" width="29.2" height="4.5" fill="#6a1a1a"/>' + vol('ellipse', 'cx="50" cy="32" rx="25" ry="4.5"', h.c);
      case 'visor': return `<path d="M27 38 Q50 30 73 38 L80 45 Q50 37 20 45Z" fill="#1f8a4c" opacity=".85"/><path d="M27 38 Q50 30 73 38" stroke="#0d3b22" stroke-width="2.5" fill="none"/>`;
      case 'fur': return vol('path', 'd="M26 40 Q24 14 50 13 Q76 14 74 40 Q50 32 26 40Z"', '#7a5232') + `<path d="M24 40 Q50 31 76 40 L76 45 Q50 36 24 45Z" fill="#c8a47a"/><path d="M30 26 l3 -3 M40 20 l2 -3 M55 19 l2 -3 M66 24 l3 -3" stroke="#3a2412" stroke-width="1.2"/>`;
      case 'veil': return vol('ellipse', 'cx="50" cy="28" rx="20" ry="7"', '#151515') + `<path d="M30 30 Q50 34 70 30 L74 58 Q50 64 26 58Z" fill="#000" opacity=".35"/><path d="M28 36 L72 36 M27 44 L73 44 M27 52 L73 52 M36 30 L33 60 M50 33 L50 62 M64 30 L67 60" stroke="#000" stroke-opacity=".35" stroke-width=".5"/><circle cx="64" cy="25" r="3.5" fill="#5a0a2a"/>`;
      case 'goggles': return `<path d="M27 37 Q50 31 73 37" stroke="#5a3a1a" stroke-width="4" fill="none"/>` + vol('circle', 'cx="40" cy="34" r="7"', '#8a6a3a') + vol('circle', 'cx="60" cy="34" r="7"', '#8a6a3a') + '<circle cx="40" cy="34" r="4.6" fill="url(#gGlass)"/><circle cx="60" cy="34" r="4.6" fill="url(#gGlass)"/><circle cx="38.6" cy="32.6" r="1.2" fill="#fff" opacity=".8"/><circle cx="58.6" cy="32.6" r="1.2" fill="#fff" opacity=".8"/>';
      default: return '';
    }
  }
  function body(a) {
    let s = vol('path', 'd="M42 74 L58 74 L59 88 L41 88Z"', a.skin) + '<path d="M41 76 Q50 84 59 76 L59 80 Q50 87 41 80Z" fill="#000" opacity=".22"/>';
    s += vol('path', `d="M10 100 Q12 86 32 83 L42 81 Q50 90 58 81 L68 83 Q88 86 90 100Z"`, a.cloth);
    if (a.jacket) s += '<path d="M42 81 L36 100 M58 81 L64 100" stroke="#000" stroke-opacity=".5" stroke-width="1.5"/><path d="M38 86 L45 92 M62 86 L55 92" stroke="#fff" stroke-opacity=".15" stroke-width="2"/>';
    if (a.collar) s += `<path d="M42 81 L50 92 L44 94 L38 84Z M58 81 L50 92 L56 94 L62 84Z" fill="${a.collar}"/>`;
    if (a.bow) s += `<path d="M50 89 L43 85.5 L43 92.5Z M50 89 L57 85.5 L57 92.5Z" fill="${a.bow}"/><circle cx="50" cy="89" r="1.6" fill="${a.bow}"/>`;
    if (a.bandana) s += vol('path', 'd="M38 78 Q50 88 62 78 L64 86 Q50 96 36 86Z"', a.bandana);
    if (a.chain) s += '<path d="M42 83 Q50 95 58 83" stroke="url(#gGold)" stroke-width="1.8" fill="none" stroke-dasharray="1.6 .8"/>';
    if (a.pearls) s += [42, 45, 48, 52, 55, 58].map((x, k) => `<circle cx="${x}" cy="${83 + Math.sin(k / 5 * Math.PI) * 4}" r="1.6" fill="#f6f2ea"/><circle cx="${x - .5}" cy="${82.5 + Math.sin(k / 5 * Math.PI) * 4}" r=".6" fill="#fff"/>`).join('');
    if (a.neck === 'choker') s += '<rect x="41" y="77" width="18" height="2.6" fill="#0d0d0d"/><circle cx="50" cy="80.5" r="1.6" fill="#8e1a4a"/>';
    if (a.neck === 'lace') s += '<path d="M36 84 Q50 92 64 84" stroke="#1d1d1d" stroke-width="2" fill="none" stroke-dasharray="1 1.5"/>';
    return s;
  }
  function details(a, mood) {
    let s = '';
    s += `<path d="${JAW}" fill="#000" opacity=".07"/><ellipse cx="34" cy="62" rx="5" ry="4" fill="#c0504a" opacity="${mood === 'love' ? .45 : .14}"/><ellipse cx="66" cy="62" rx="5" ry="4" fill="#c0504a" opacity="${mood === 'love' ? .45 : .14}"/>`;
    if (a.stub) s += `<path d="${JAW}" fill="url(#pStub)" opacity="${a.stub}"/><path d="M42 66 Q50 64 58 66 L58 68 Q50 66.5 42 68Z" fill="url(#pStub)" opacity="${a.stub}"/>`;
    if (a.freckles) s += '<g fill="#a86a44" opacity=".7">' + [[35, 58], [38, 60], [33, 61], [65, 58], [62, 60], [67, 61], [45, 57], [55, 57]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".75"/>`).join('') + '</g>';
    if (a.wrinkles) s += `<path d="M38 39 Q44 37.5 50 38.5 Q56 37.5 62 39 M27.5 51 l2 1 M72.5 51 l-2 1 M41 64 Q39 67 40 70 M59 64 Q61 67 60 70" ${line} stroke-opacity=".28"/>`;
    if (a.mole) s += '<circle cx="60" cy="66" r=".9" fill="#3a1a10"/>';
    if (a.tattoo) s += '<path d="M33 34 Q30 40 33 45 M36 30 q-4 6 0 12 M33 37 l-3 -2 M34 42 l-3 1" stroke="#1a3a5a" stroke-width="1.3" fill="none" opacity=".8"/>';
    if (a.paint) s += `<circle cx="40" cy="52" r="8" fill="#141414" opacity=".85"/><circle cx="60" cy="52" r="8" fill="#141414" opacity=".85"/>` +
      ['#ff4d6d', '#ffd23f', '#3fa9f5'].map((c, k) => `<circle cx="${40 + k * 10}" cy="38" r="2.2" fill="${c}"/>`).join('') + '<path d="M44 74 L44 78 M47 74.5 L47 79 M50 75 L50 79.5 M53 74.5 L53 79 M56 74 L56 78" stroke="#141414" stroke-width=".9"/><path d="M48.5 60 Q50 63 51.5 60Z" fill="#141414"/>';
    if (a.cyborg) s += `<path d="M50 26 Q71 25 71 49 Q71 68 61 78 Q55 82 50 83Z" fill="url(#gMetal)" opacity=".95"/><path d="M50 26 V83 M50 44 H70 M50 62 H68" stroke="#4a5662" stroke-width=".9"/><circle cx="54" cy="35" r="1" fill="#4a5662"/><circle cx="66" cy="70" r="1" fill="#4a5662"/>`;
    return s;
  }
  function overlay(a, mood) {
    let s = '';
    if (a.scar) s += `<path d="${a.scar === 2 ? 'M58 40 L66 62' : 'M36 58 L46 66'}" stroke="#8a4a3a" stroke-width="1.6"/><path d="${a.scar === 2 ? 'M60 46 l2 -1 M62 52 l2 -1 M64 58 l2 -1' : 'M38 58 l1 2 M41 61 l1 2 M44 63 l1 2'}" stroke="#8a4a3a" stroke-width=".8"/>`;
    if (a.cyborg && mood !== 'hurt') s += '<circle cx="60" cy="52" r="5.6" fill="#1a0505"/><circle cx="60" cy="52" r="3.4" fill="#ff2a2a"/><circle cx="60" cy="52" r="7" fill="#ff2a2a" opacity=".25"/><circle cx="59" cy="51" r="1" fill="#fff"/>';
    if (a.patch) s += '<path d="M28 42 L72 60" stroke="#121212" stroke-width="1.6"/>' + vol('ellipse', 'cx="60" cy="52" rx="8" ry="7"', '#141414');
    if (a.glasses === 'aviator' && mood !== 'love') s += `<path d="M32 47 Q40 45 47 47 Q47 57 40 58 Q32 57 32 47Z M53 47 Q60 45 68 47 Q68 57 60 58 Q53 57 53 47Z" fill="url(#gGlass)" stroke="url(#gGold)" stroke-width="1.2"/><path d="M47 48 Q50 46.5 53 48" stroke="url(#gGold)" stroke-width="1.2" fill="none"/><path d="M34 49 L39 53 M55 49 L60 53" stroke="#fff" stroke-opacity=".55" stroke-width="1.2"/><path d="M32 48 L27 49 M68 48 L73 49" stroke="url(#gGold)" stroke-width="1"/>`;
    if (a.monocle) s += '<circle cx="60" cy="52" r="8.5" fill="#fff" opacity=".12" stroke="url(#gGold)" stroke-width="1.6"/><path d="M68 55 Q72 68 66 82" stroke="url(#gGold)" stroke-width=".8" fill="none"/>';
    if (a.earring) s += a.earring === 'hoop' ? '<circle cx="28" cy="63" r="3.5" fill="none" stroke="url(#gGold)" stroke-width="1.3"/><circle cx="72" cy="63" r="3.5" fill="none" stroke="url(#gGold)" stroke-width="1.3"/>'
      : a.earring === 'pearl' ? '<circle cx="28.5" cy="61" r="1.8" fill="#f6f2ea"/><circle cx="71.5" cy="61" r="1.8" fill="#f6f2ea"/>'
      : a.earring === 'gold' ? '<path d="M28.5 60 L28.5 66" stroke="url(#gGold)" stroke-width="1"/><circle cx="28.5" cy="67" r="1.8" fill="url(#gGold)"/><path d="M71.5 60 L71.5 66" stroke="url(#gGold)" stroke-width="1"/><circle cx="71.5" cy="67" r="1.8" fill="url(#gGold)"/>'
      : '<circle cx="71.5" cy="60" r="1.3" fill="url(#gMetal)"/>';
    if (a.nosering) s += '<path d="M52.5 62 a1.8 1.8 0 1 1 -1 2.5" stroke="url(#gMetal)" stroke-width="1" fill="none"/>';
    if (a.flowers) s += [[33, 30, '#ff4d6d'], [44, 25, '#ffd23f'], [56, 25, '#ff7a2a'], [67, 30, '#ff4d6d']].map(([x, y, c]) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map(r => `<ellipse cy="-3.8" rx="2.8" ry="4" fill="${c}" transform="rotate(${r})"/>`).join('')}<circle r="2" fill="#2a1a0a"/></g>`).join('');
    if (mood === 'angry') s += `<path d="${FACE}" fill="#ff1a1a" opacity=".22"/><path d="M66 36 l4 -4 M68 40 l5 -1 M63 34 l1 -5" stroke="#ff3030" stroke-width="1.6" stroke-linecap="round"/>`;
    if (mood === 'hurt') s += '<path d="M70 40 q4 6 0 9 q-4 -3 0 -9Z" fill="#7ac8ff" opacity=".9"/>';
    if (mood === 'love') s += heart(76, 30, 3.2) + heart(24, 36, 2.4);
    return s;
  }

  function avatarSVG(i, mood) {
    const a = AV[((i | 0) % AV.length + AV.length) % AV.length];
    const ek = mood === 'hurt' ? 'squeeze' : mood === 'happy' ? 'closed' : mood === 'love' ? 'heart' : null;
    const showRight = !a.patch && !(a.cyborg && mood !== 'hurt');
    const hc = (a.hair && a.hair.c) || '#2a1c12';
    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${a.n}">
<circle cx="50" cy="50" r="50" fill="${a.bg}"/><circle cx="50" cy="50" r="50" fill="url(#gV)"/><circle cx="42" cy="34" r="28" fill="url(#gL)" opacity=".5"/>
${hairBack(a.hair)}${body(a)}
${vol('ellipse', 'cx="28.5" cy="55" rx="4" ry="6.5"', a.skin)}${vol('ellipse', 'cx="71.5" cy="55" rx="4" ry="6.5"', a.skin)}
${vol('path', `d="${FACE}"`, a.skin)}
${details(a, mood)}
${eye(40, a, ek)}${showRight ? eye(60, a, ek) : ''}
${brows(a.brows || 'hard', a.bushy || hc, mood)}
<path d="M50 50 L48.2 61 Q50 63.2 52.6 61.4" ${line}/><path d="M49.6 51 L49 59" stroke="#fff" stroke-opacity=".3" stroke-width="1.2"/><ellipse cx="47.4" cy="62" rx="1.3" ry=".8" fill="#000" opacity=".3"/><ellipse cx="52.6" cy="62" rx="1.3" ry=".8" fill="#000" opacity=".3"/>
${a.beard ? vol('path', `d="${a.beard.long ? 'M29 56 Q29 96 50 99 Q71 96 71 56 Q66 70 58 68 Q50 72 42 68 Q34 70 29 56Z' : 'M30 56 Q31 82 50 86 Q69 82 70 56 Q66 70 58 68 Q50 72 42 68 Q34 70 30 56Z'}"`, a.beard.c) : ''}
${a.goatee ? vol('path', 'd="M44 72 Q50 84 56 72 Q50 75 44 72Z"', a.goatee) : ''}
${mouth(a, mood)}
${a.must ? vol('path', `d="${a.thinMust ? 'M41 66.5 Q46 64.8 50 66 Q54 64.8 59 66.5 Q54 66.4 50 67.2 Q46 66.4 41 66.5Z' : 'M38 68 Q43 63 50 65.5 Q57 63 62 68 Q57 67.5 50 67.8 Q43 67.5 38 68Z'}"`, a.must) : ''}
${hairFront(a.hair)}${overlay(a, mood)}${hat(a.hat, a)}
<circle cx="50" cy="50" r="49.2" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="1.2"/>
</svg>`;
  }

  window.AVATARS = AV;
  window.avatarSVG = avatarSVG;
})();
