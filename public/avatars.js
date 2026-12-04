'use strict';
// Personnages 3D générés (images dans /chars), + dégradés partagés utilisés par les objets à lancer.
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

  // Personnages : image de face (obligatoire) et de côté (facultative, tournée vers la droite).
  // f / fs = position du visage dans l'image carrée (centre x, centre y, largeur), en fraction.
  const AV = [
    { n: 'Moks', x: 'chauve', front: 'chauve-face.png', side: 'chauve-cote.png', f: { x: .5, y: .35, w: .34 }, fs: { x: .54, y: .36, w: .32 } },
    { n: 'RimK', x: 'karim', front: 'karim-face.png', side: 'karim-cote.png', f: { x: .5, y: .31, w: .28 }, fs: { x: .545, y: .29, w: .27 } },
    { n: 'HankMoody', x: 'tonton', front: 'tonton-face.png', side: 'tonton-cote.png', f: { x: .50, y: .36, w: .30 }, fs: { x: .42, y: .44, w: .28 } },
    { n: 'Nano', x: 'nano', xs: 1, front: 'nano-face.png', side: 'nano-cote.png', f: { x: .51, y: .33, w: .30 }, fs: { x: .38, y: .43, w: .27 } },
    { n: 'Pitcha', x: 'pitcha', front: 'pitcha-face.png', side: 'pitcha-cote.png', f: { x: .505, y: .33, w: .29 }, fs: { x: .41, y: .40, w: .28 } },
    { n: 'Maël', x: 'mael', front: 'mael-face.png', side: 'mael-cote.png', f: { x: .51, y: .43, w: .31 }, fs: { x: .50, y: .41, w: .30 } },
    { n: 'Zeph', x: 'zeph', front: 'zeph-face.png', side: 'zeph-cote.png', f: { x: .51, y: .40, w: .33 }, fs: { x: .50, y: .37, w: .33 } },
  ];
  const heart = (x, y, s) => `<path d="M${x} ${y + s * .9} C${x - s * 1.6} ${y - s * .2} ${x - s * .8} ${y - s * 1.3} ${x} ${y - s * .4} C${x + s * .8} ${y - s * 1.3} ${x + s * 1.6} ${y - s * .2} ${x} ${y + s * .9}Z" fill="#e8264a" stroke="#fff" stroke-width="1.2"/>`;
  const MOOD = {
    hurt: '<path d="M78 22 q6 9 0 13 q-6 -4 0 -13Z" fill="#7ac8ff" stroke="#fff" stroke-width="1"/><g stroke="#ffe27a" stroke-width="3" stroke-linecap="round"><path d="M14 18 l6 6 M20 18 l-6 6"/><path d="M84 46 l5 5 M89 46 l-5 5"/></g>',
    love: heart(80, 22, 7) + heart(18, 30, 5) + heart(86, 48, 4),
    angry: '<g stroke="#ff2a2a" stroke-width="3.5" stroke-linecap="round"><path d="M74 14 l6 -6 M78 20 l8 -2 M70 12 l1 -8"/></g>',
    happy: '<path d="M14 20 l3 -7 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3Z" fill="#ffe27a"/><path d="M82 16 l2 -5 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2Z" fill="#ffe27a"/>',
  };
  const idx = i => (((i | 0) % AV.length) + AV.length) % AV.length;
  function avatarSVG(i, mood) {
    const k = idx(i);
    return `<img class="char thumb m-${mood || 'none'}" src="/chars/${AV[k].front}" alt="${AV[k].n}" draggable="false">` +
      (mood && MOOD[mood] ? `<svg class="moodfx" viewBox="0 0 100 100">${MOOD[mood]}</svg>` : '');
  }

  // Image à afficher selon la place : de côté si disponible (miroir pour la droite), sinon de face
  const FACE_DEFAULT = { x: .5, y: .3, w: .3 };
  window.bustSrc = i => `/chars/${AV[idx(i)].front}`;
  window.seatPose = (i, side) => {
    const a = AV[idx(i)];
    if (side && a.side) return { src: `/chars/${a.side}`, face: a.fs || FACE_DEFAULT, sided: true };
    return { src: `/chars/${a.front}`, face: a.f || FACE_DEFAULT, sided: false };
  };
  // Vraies expressions du visage (images x/<nom>-<expr>.webp, alignées sur la pose de face, ou de côté si xs)
  const EXPRS = ['hurt', 'disgust', 'angry', 'laugh', 'love', 'shock'];
  window.exprPose = (i, e) => {
    const a = AV[idx(i)];
    if (!a.x || !EXPRS.includes(e)) return null;
    return { src: `/chars/x/${a.x}-${e}.webp`, face: (a.xs ? a.fs : a.f) || FACE_DEFAULT, sided: !!a.xs };
  };
  window.preloadExpr = i => { const a = AV[idx(i)]; if (a.x) for (const e of EXPRS) new Image().src = `/chars/x/${a.x}-${e}.webp`; };
  window.moodSVG = mood => (mood && MOOD[mood] ? `<svg class="moodfx" viewBox="0 0 100 100">${MOOD[mood]}</svg>` : '');
  window.AVATARS = AV;
  window.avatarSVG = avatarSVG;
})();
