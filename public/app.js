'use strict';
{
const $ = id => document.getElementById(id);
const SYM = { S: '♠', H: '♥', C: '♣', D: '♦' };
const RED = { H: 1, D: 1 };
const RK = { '7': '7', '8': '8', '9': '9', T: '10', J: 'V', Q: 'D', K: 'R', A: 'A' };
const SUIT_NAME = { S: 'Pique', H: 'Cœur', C: 'Trèfle', D: 'Carreau' };
const EASE = 'cubic-bezier(.22,1,.36,1)';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} },
};
const setHTML = (el, html) => { if (el._h !== html) { el.innerHTML = html; el._h = html; return true; } return false; };

let pid = store.get('pid');
if (!pid) { pid = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()).replace(/[^a-zA-Z0-9-]/g, ''); store.set('pid', pid); }
let code = null, S = null, es = null, errCount = 0, bidValue = null, modalFor = null;
const REACTIONS = ['😂', '😎', '😡', '😭', '👏', '🔥', '🤠', '🙏', '😱', '🤔', '😘', '💪', '🖕'];
const THROWS = Object.keys(THROW_ART);
let seenChat = 0, seenEmote = 0, unread = 0;
let prevTrick = [], pendingFrom = {}, lastDealt = null, lastFlash = null, firstState = true, prevScores = null, pendingBelote = null;

// ---------- Utilitaires ----------
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2600);
}
async function api(path, body) {
  const r = await fetch('/api/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pid, ...body }) });
  const j = await r.json().catch(() => ({ error: 'Serveur injoignable.' }));
  if (!r.ok) throw new Error(j.error || 'Erreur');
  return j;
}
const act = a => api('action', { code, action: a }).then(() => true, e => { toast(e.message); return false; });
function show(id) { for (const s of ['home', 'lobby', 'table']) $(s).classList.toggle('hidden', s !== id); }
function cardHTML(c, cls = '', style = '') {
  c = String(c); const s = c[1], r = c[0], rk = RK[r] || '?', sy = SYM[s] || '?';
  const center = 'JQK'.includes(r) ? `<span class="face">${rk}</span>` : `<span class="pip">${sy}</span>`;
  return `<div class="card ${RED[s] ? 'r' : ''} ${cls}" data-c="${esc(c)}" style="${style}"><span class="tl">${rk}<br>${sy}</span>${center}<span class="br">${rk}<br>${sy}</span></div>`;
}
const rot = c => ((c.charCodeAt(0) * 7 + c.charCodeAt(1) * 13) % 13) - 6; // petite inclinaison naturelle, stable par carte
const pname = seat => (S.players[seat] && S.players[seat].name) || '—';
const rel = seat => (seat - S.me + 4) % 4;
const us = () => S.me % 2;
const bidLabel = v => (v === 250 ? 'Capot' : v);
const center = r => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
const avatarRect = seat => $('pl' + rel(seat)).querySelector('.av').getBoundingClientRect();
const SCORING_HELP = {
  faits: "Points faits : l'équipe qui réussit marque son contrat + les points réalisés ; la défense garde ses points.",
  annonces: "Points annoncés : l'équipe qui réussit marque uniquement son contrat ; la défense ne marque rien.",
};

// ---------- Accueil ----------
$('name').value = store.get('name') || '';
let myAvatar = +store.get('avatar');
if (!(myAvatar >= 0 && myAvatar < AVATARS.length)) { myAvatar = Math.floor(Math.random() * AVATARS.length); store.set('avatar', myAvatar); }
function renderAvatarGrid() {
  $('avGrid').innerHTML = AVATARS.map((a, i) => `<button class="avbtn ${i === myAvatar ? 'on' : ''}" data-av="${i}" aria-label="${esc(a.n)}">${avatarSVG(i, i === myAvatar ? 'happy' : null)}</button>`).join('');
  $('avName').textContent = '· ' + AVATARS[myAvatar].n;
}
renderAvatarGrid();
$('avGrid').onclick = e => {
  const b = e.target.closest('.avbtn'); if (!b) return;
  myAvatar = +b.dataset.av; store.set('avatar', myAvatar); renderAvatarGrid();
  const el = $('avGrid').querySelector(`[data-av="${myAvatar}"]`);
  if (el && !reduced) el.animate([{ transform: 'scale(.8) rotate(-8deg)' }, { transform: 'scale(1.2) rotate(6deg)' }, { transform: 'none' }], { duration: 450, easing: EASE });
};
const qp = new URLSearchParams(location.search).get('p');
if (qp) $('code').value = qp.toUpperCase();
function myName() {
  const n = $('name').value.trim();
  if (!n) { toast("Indique ton prénom d'abord."); $('name').focus(); return null; }
  store.set('name', n); return n;
}
$('btnCreate').onclick = async () => {
  const n = myName(); if (!n) return;
  try { const r = await api('create', { name: n, avatar: myAvatar }); enter(r.code); } catch (e) { toast(e.message); }
};
$('btnJoin').onclick = async () => {
  const n = myName(); if (!n) return;
  const c = $('code').value.trim().toUpperCase();
  if (c.length !== 4) return toast('Le code fait 4 caractères.');
  try { const r = await api('join', { code: c, name: n, avatar: myAvatar }); enter(r.code); } catch (e) { toast(e.message); }
};
$('code').addEventListener('keydown', e => { if (e.key === 'Enter') $('btnJoin').click(); });

function enter(c) {
  code = c; store.set('room', c); firstState = true;
  history.replaceState(null, '', '/?p=' + c);
  if (es) es.close();
  errCount = 0;
  es = new EventSource(`/api/stream?room=${encodeURIComponent(c)}&pid=${encodeURIComponent(pid)}`);
  es.onmessage = ev => { errCount = 0; S = JSON.parse(ev.data); render(); };
  es.onerror = async () => {
    if (++errCount < 3) return;
    try { await api('join', { code, name: store.get('name') || 'Joueur', avatar: myAvatar }); errCount = 0; }
    catch (e) { if (/existe pas/.test(e.message)) { leave(); toast('Cette partie a expiré.'); } }
  };
}
function leave() {
  if (es) es.close(); es = null; code = null; S = null;
  store.set('room', null); history.replaceState(null, '', '/');
  closeModal(); show('home');
}

// ---------- Rendu ----------
function render() {
  if (!S) return;
  if (firstState) {
    lastFlash = S.flash ? S.flash.id : null; prevScores = S.scores.slice();
    seenChat = S.chat.length ? S.chat[S.chat.length - 1].id : 0;
    seenEmote = S.emotes.length ? S.emotes[S.emotes.length - 1].id : 0;
  }
  if (S.phase === 'lobby') { closeModal(); show('lobby'); renderLobby(); }
  else { show('table'); renderTable(); }
  renderSocial();
  firstState = false;
}

function renderLobby() {
  $('lobbyCode').textContent = code;
  setHTML($('seats'), [0, 1, 2, 3].map(i => {
    const p = S.players[i];
    let inner;
    if (p) {
      inner = `<div class="av" style="--tc:${i % 2 === us() ? 'var(--us)' : 'var(--them)'}">${avatarSVG(p.avatar)}</div>
        <div class="nm">${esc(p.name)}${i === S.me ? ' (toi)' : ''}</div><div class="tm">${p.host ? 'Hôte · ' : ''}${p.bot ? 'Robot' : p.online ? 'Connecté' : 'Absent'}</div>`;
      if (S.host && i !== S.me) inner += `<button class="mini" data-kick="${i}">Retirer</button>`;
    } else {
      inner = `<div class="tm">Place libre</div><button class="mini" data-sit="${i}">M'asseoir ici</button>`;
      if (S.host) inner += `<button class="mini" data-bot="${i}">+ Robot</button>`;
    }
    return `<div class="seat t${i % 2 === us() ? 0 : 1} ${p ? 'filled' : ''}" style="grid-area:s${rel(i)}">${inner}</div>`;
  }).join('') + `<div class="mid">★<br>Contrée<br>★</div>`);
  const full = S.players.every(Boolean);
  for (const b of $('segTarget').children) { b.classList.toggle('on', +b.dataset.t === S.target); b.disabled = !S.host; }
  for (const b of $('segScoring').children) { b.classList.toggle('on', b.dataset.sc === S.scoring); b.disabled = !S.host; }
  $('scoringHelp').textContent = SCORING_HELP[S.scoring] + ' La belote doit être annoncée pour compter.';
  $('btnStart').classList.toggle('hidden', !S.host);
  $('btnStart').disabled = !full;
  $('lobbyWait').textContent = S.host
    ? (full ? 'Tout le monde est assis !' : 'Il faut 4 joueurs : invite tes amis ou ajoute des robots.')
    : "En attente du lancement par l'hôte…";
}
$('seats').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.sit) act({ type: 'seat', seat: +b.dataset.sit });
  if (b.dataset.bot) act({ type: 'addBot', seat: +b.dataset.bot });
  if (b.dataset.kick) act({ type: 'kick', seat: +b.dataset.kick });
};
$('segTarget').onclick = e => { const b = e.target.closest('button'); if (b && S.host) act({ type: 'target', value: +b.dataset.t }); };
$('segScoring').onclick = e => { const b = e.target.closest('button'); if (b && S.host) act({ type: 'scoring', value: b.dataset.sc }); };
$('btnStart').onclick = () => act({ type: 'start' });
$('btnLeave').onclick = leave;
$('btnShare').onclick = async () => {
  const url = location.origin + '/?p=' + code;
  const text = `Viens jouer à la contrée avec moi ! Code : ${code}`;
  try { if (navigator.share) return await navigator.share({ title: 'Contrée', text, url }); } catch { return; }
  try { await navigator.clipboard.writeText(text + ' ' + url); toast('Lien copié, colle-le à tes amis.'); }
  catch { toast('Envoie ce lien : ' + url); }
};

function contractHTML() {
  const c = S.contract;
  const tag = c && c.mult > 1 ? `<span class="tag">${c.mult === 4 ? 'SURCOINCHÉ' : 'COINCHÉ'}</span>` : '';
  if (S.phase === 'bidding') {
    if (!c) return `Enchères<span class="big">—</span>${esc(pname(S.dealer))} distribue`;
    return `Meilleure annonce<span class="big ${RED[c.suit] ? 'r' : ''}">${bidLabel(c.value)} ${SYM[c.suit]}</span>${esc(pname(c.seat))}${tag}`;
  }
  if (!c) return '';
  return `Contrat<span class="big ${RED[c.suit] ? 'r' : ''}">${bidLabel(c.value)} ${SYM[c.suit]}</span>${esc(pname(c.seat))}${tag}`;
}

function bubbleFor(seat) {
  if (S.phase !== 'bidding' || !S.bids[seat]) return '';
  const b = S.bids[seat];
  if (b.kind === 'pass') return `<div class="bubble pass">Passe</div>`;
  if (b.kind === 'bid') return `<div class="bubble ${RED[b.suit] ? 'r' : ''}">${bidLabel(b.value)} ${SYM[b.suit]}</div>`;
  return `<div class="bubble co">${b.kind === 'coinche' ? 'Coinche !' : 'Surcoinche !'}</div>`;
}

function renderPlayers() {
  for (let seat = 0; seat < 4; seat++) {
    const el = $('pl' + rel(seat)), p = S.players[seat];
    if (!el.firstChild || el._seat !== seat) {
      el.innerHTML = '<div class="bub"></div><div class="av"></div><div class="nm"></div><div class="meta"></div><div class="backs"></div><div class="say"></div>';
      el._seat = seat; for (const c of el.children) c._h = null;
    }
    const [bub, av, nm, meta, backs] = el.children;
    const off = p && !p.online && !p.bot;
    el.className = `pl p${rel(seat)} t${seat % 2 === us() ? 0 : 1} ${S.turn === seat ? 'turn' : ''} ${off ? 'off' : ''}`;
    setHTML(bub, bubbleFor(seat));
    const mood = av._moodUntil > Date.now() ? av._mood : null;
    setHTML(av, (p ? avatarSVG(p.avatar, mood) : '') + (seat === S.dealer ? '<span class="dealer">D</span>' : ''));
    setHTML(nm, esc(p ? p.name : '—') + (rel(seat) === 0 ? ' (toi)' : ''));
    setHTML(meta, off ? 'absent' : S.beloteSeat === seat ? 'Belote ✓' : '');
    const n = rel(seat) === 0 ? 0 : S.counts[seat] || 0;
    setHTML(backs, Array.from({ length: n }, (_, k) => `<i style="--k:${k + (8 - n) / 2}"></i>`).join(''));
  }
}

function renderTable() {
  const a = us();
  $('table').classList.toggle('bidding', S.phase === 'bidding');
  for (const [id, t] of [['sUs', a], ['sThem', 1 - a]]) {
    const el = $(id);
    if (String(S.scores[t]) !== el.textContent) {
      el.textContent = S.scores[t];
      if (!firstState) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
    }
  }
  setHTML($('contract'), contractHTML());
  renderPlayers();
  renderTrick();
  $('log').textContent = S.log.length ? S.log[S.log.length - 1] : '';
  renderHand();
  renderBids();
  renderFlash();
  renderResult();
}

// ---------- Pli : les cartes volent depuis le joueur, puis partent vers le gagnant ----------
function renderTrick() {
  const tr = $('trick');
  if (prevTrick.length && !S.trick.length) collectTrick();
  const key = S.trick.map(t => t.card).join(',') + '|' + S.trickWinner + '|' + S.me;
  if (tr._k === key) return;
  const old = new Set(prevTrick.map(t => t.card));
  tr.innerHTML = S.trick.map(t => `<div class="slot s${rel(t.seat)}" style="--r:${rot(t.card)}deg">${cardHTML(t.card, S.trickWinner === t.seat ? 'win' : '')}</div>`).join('');
  tr._k = key;
  if (!firstState) for (const t of S.trick) if (!old.has(t.card)) flyIn(tr.querySelector(`[data-c="${t.card}"]`), t.seat, t.card);
  prevTrick = S.trick.slice();
}
function flyIn(el, seat, card) {
  if (!el || reduced) return;
  const to = center(el.getBoundingClientRect());
  const mine = pendingFrom[card];
  const fromR = mine || avatarRect(seat);
  delete pendingFrom[card];
  const from = center(fromR);
  const sc = mine ? fromR.width / el.offsetWidth : 0.45;
  const spin = mine ? 0 : (rel(seat) === 1 ? 25 : rel(seat) === 3 ? -25 : 12);
  el.animate([
    { transform: `translate(${from.x - to.x}px,${from.y - to.y}px) rotate(${spin}deg) scale(${sc})`, opacity: mine ? 1 : 0.3 },
    { transform: 'translate(0,0) rotate(0) scale(1.06)', opacity: 1, offset: 0.8 },
    { transform: 'none', opacity: 1 },
  ], { duration: mine ? 420 : 520, easing: EASE });
}
function collectTrick() {
  const w = S.lastTrick ? S.lastTrick.winner : null;
  const cards = [...$('trick').querySelectorAll('.card')];
  if (w == null || !cards.length || reduced) return;
  const to = center(avatarRect(w));
  cards.forEach((el, i) => {
    const r = el.getBoundingClientRect(), c = center(r);
    const g = el.cloneNode(true);
    g.classList.remove('win');
    g.style.left = (c.x - el.offsetWidth / 2) + 'px'; g.style.top = (c.y - el.offsetHeight / 2) + 'px';
    $('fx').appendChild(g);
    g.animate([
      { transform: `rotate(${rot(el.dataset.c)}deg)`, opacity: 1 },
      { transform: `translate(${(to.x - c.x) * 0.15}px,${(to.y - c.y) * 0.15}px) rotate(0) scale(1.05)`, opacity: 1, offset: 0.25 },
      { transform: `translate(${to.x - c.x}px,${to.y - c.y}px) rotate(${(i - 1.5) * 20}deg) scale(.32)`, opacity: 0 },
    ], { duration: 620, delay: i * 45, easing: 'cubic-bezier(.55,0,.35,1)', fill: 'both' }).onfinish = () => g.remove();
  });
}

// ---------- Main du joueur, en éventail ----------
function renderHand() {
  const h = $('hand');
  const myTurn = S.phase === 'playing' && S.turn === S.me;
  const trump = S.contract && S.phase !== 'bidding' ? S.contract.suit : null;
  h.classList.toggle('myturn', myTurn);
  const key = S.hand.join(','), n = S.hand.length;
  if (h._k !== key) {
    const pos = i => { const d = i - (n - 1) / 2; return { r: d * 4, y: d * d * 1.6 }; };
    h.innerHTML = S.hand.map((c, i) => { const p = pos(i); return cardHTML(c, '', `--r:${p.r}deg;--y:${p.y}px`); }).join('');
    h._k = key;
    if (n === 8 && S.handNo !== lastDealt && S.phase === 'bidding') { lastDealt = S.handNo; dealIn(pos); }
  }
  for (const el of h.children) {
    const c = el.dataset.c, ok = S.legal.includes(c);
    el.classList.toggle('can', myTurn && ok);
    el.classList.toggle('cant', myTurn && !ok);
    el.classList.toggle('atout', !!trump && c[1] === trump);
  }
}
function dealIn(pos) {
  if (reduced) return;
  const src = center($('trick').getBoundingClientRect());
  [...$('hand').children].forEach((el, i) => {
    const r = center(el.getBoundingClientRect()), p = pos(i);
    el.animate([
      { transform: `translate(${src.x - r.x}px,${src.y - r.y}px) rotate(${(i % 2 ? 1 : -1) * 30}deg) scale(.5)`, opacity: 0 },
      { opacity: 1, offset: 0.3 },
      { transform: `translateY(${p.y}px) rotate(${p.r}deg)` },
    ], { duration: 520, delay: 120 + i * 70, easing: EASE, fill: 'backwards' });
  });
}

$('hand').onclick = e => {
  const el = e.target.closest('.card'); if (!el || !S) return;
  if (S.phase !== 'playing' || S.turn !== S.me) return toast("Ce n'est pas ton tour.");
  const c = el.dataset.c;
  if (!S.legal.includes(c)) return toast(ruleHint());
  const t = S.contract.suit;
  if (S.beloteMine && c[1] === t && (c[0] === 'K' || c[0] === 'Q')) {
    pendingBelote = { el, c };
    return openModal(`<h2>Belote ?</h2><p class="hint" style="text-align:left">Tu as le roi et la dame d'atout. Annonce-la maintenant pour marquer 20 points : si tu ne dis rien, elle est perdue.</p>
      <button class="btn gold" data-m="bel-yes">Belote !</button><button class="btn" data-m="bel-no">Jouer sans annoncer</button>`, 'belote');
  }
  playCard(el, c, false);
};
function playCard(el, c, belote) {
  pendingFrom[c] = el.getBoundingClientRect();
  el.classList.add('leaving');
  act({ type: 'play', card: c, belote }).then(ok => { if (!ok) { el.classList.remove('leaving'); delete pendingFrom[c]; } });
}
function ruleHint() {
  if (!S.trick.length) return 'Carte non jouable.';
  const led = S.trick[0].card[1], t = S.contract.suit;
  if (S.hand.some(c => c[1] === led)) return led === t ? "Tu dois monter à l'atout si tu peux." : `Tu dois fournir à ${SUIT_NAME[led]}.`;
  return 'Tu dois couper (et surcouper si tu peux).';
}

// ---------- Enchères ----------
function renderBids() {
  const o = S.bidOptions, panel = $('bidPanel');
  if (!o) { panel.classList.add('hidden'); bidValue = null; panel._h = null; return; }
  panel.classList.remove('hidden');
  if (o.volee) {
    return setHTML(panel, `<div class="volee"><span>Contrer à la volée ?</span><button class="btn red" data-k="coinche">Coincher !</button></div>`);
  }
  if (o.surcoinche) {
    return setHTML(panel, `<div class="title">Ton contrat est coinché !</div><div class="actions"><button class="btn" data-k="pass">On joue (×2)</button><button class="btn red" data-k="surcoinche">Surcoincher (×4)</button></div>`);
  }
  if (bidValue != null && !o.values.includes(bidValue)) bidValue = null;
  setHTML(panel, `<div class="title">À toi d'annoncer</div>
    <div class="chips">${o.values.map(v => `<button class="chipbtn ${v === 250 ? 'capot' : ''} ${v === bidValue ? 'on' : ''}" data-v="${v}">${bidLabel(v)}</button>`).join('')}</div>
    <div class="suits">${['S', 'H', 'C', 'D'].map(s => `<button class="suitbtn ${RED[s] ? 'r' : ''}" data-s="${s}" ${bidValue == null ? 'disabled' : ''} aria-label="${SUIT_NAME[s]}">${SYM[s]}</button>`).join('')}</div>
    <div class="actions"><button class="btn" data-k="pass">Passer</button>${o.coinche ? '<button class="btn red" data-k="coinche">Coincher !</button>' : ''}</div>
    <div class="hint">${bidValue == null ? "Choisis un jeton, puis la couleur d'atout." : `${bidLabel(bidValue)} à quelle couleur ?`}</div>`);
}
$('bidPanel').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.v) { bidValue = +b.dataset.v; return renderBids(); }
  if (b.dataset.s && bidValue != null) { const v = bidValue; bidValue = null; return act({ type: 'bid', kind: 'bid', value: v, suit: b.dataset.s }); }
  if (b.dataset.k) act({ type: 'bid', kind: b.dataset.k });
};

// ---------- Grands moments : coinche, belote, capot ----------
function renderFlash() {
  const f = S.flash;
  if (!f || f.id === lastFlash) return;
  lastFlash = f.id;
  const el = $('flash');
  el.innerHTML = `<div class="stamp">${esc(f.text)}</div><div class="who">${esc(pname(f.seat))}</div>`;
  clearTimeout(renderFlash.t); renderFlash.t = setTimeout(() => { el.innerHTML = ''; }, 2000);
}

// ---------- Résultats ----------
function renderResult() {
  if (S.phase !== 'handEnd' && S.phase !== 'gameEnd') { if (modalFor && modalFor.startsWith('r')) closeModal(); return; }
  const key = 'r' + S.handNo + S.phase;
  if (modalFor === key) return;
  const r = S.result, a = us(), b = 1 - a, c = r.contract;
  const attIsUs = c.seat % 2 === a;
  const title = r.made ? (attIsUs ? 'Contrat réussi !' : 'Ils ont fait leur contrat') : (attIsUs ? 'Dedans…' : 'Ils sont dedans !');
  let html = `<h2>${title}</h2><div class="${r.made ? 'good' : 'bad'}">${esc(pname(c.seat))} : ${bidLabel(c.value)} ${SYM[c.suit]}${c.mult > 1 ? (c.mult === 4 ? ' surcoinché' : ' coinché') : ''} — ${r.made ? 'réussi' : 'chuté'}</div>
  <table><tr><th>${r.scoring === 'annonces' ? 'Points annoncés' : 'Points faits'}</th><th class="us">Nous</th><th class="them">Eux</th></tr>
  <tr><td>Plis</td><td>${r.tricks[a]}</td><td>${r.tricks[b]}</td></tr>
  <tr><td>Points des cartes${r.capot !== null ? ' (capot)' : ''}</td><td>${r.cardPts[a]}</td><td>${r.cardPts[b]}</td></tr>
  <tr><td>Belote annoncée</td><td>${r.belote[a] || '—'}</td><td>${r.belote[b] || '—'}</td></tr>
  <tr><td><b>Marqué</b></td><td class="us"><b>+${r.gain[a]}</b></td><td class="them"><b>+${r.gain[b]}</b></td></tr>
  <tr><td>Total</td><td class="us">${S.scores[a]}</td><td class="them">${S.scores[b]}</td></tr></table>`;
  if (S.phase === 'gameEnd') {
    html += `<h2>${S.winner === a ? 'Victoire ! 🤠' : 'Défaite…'}</h2><p class="hint">Partie en ${S.target} points terminée.</p>`;
    html += S.host ? `<button class="btn gold" data-m="restart">Rejouer une partie</button>` : `<p class="hint">L'hôte peut relancer une partie.</p>`;
    html += `<button class="btn ghost" data-m="quit">Quitter</button>`;
  } else html += `<button class="btn gold" data-m="next">Donne suivante</button>`;
  // On laisse le dernier pli partir avant d'afficher le résultat
  setTimeout(() => { if (S && S.phase === (key.endsWith('gameEnd') ? 'gameEnd' : 'handEnd') && 'r' + S.handNo + S.phase === key) openModal(html, key); }, firstState ? 0 : 700);
  modalFor = key;
}

function openModal(html, key) { $('sheet').innerHTML = html; $('modal').classList.remove('hidden'); modalFor = key; }
function closeModal() { $('modal').classList.add('hidden'); modalFor = null; }
$('modal').onclick = e => {
  if (e.target === $('modal') && ['menu', 'belote', 'chat', 'emo'].includes(modalFor)) { pendingBelote = null; return closeModal(); }
  const b = e.target.closest('button'); if (!b) return;
  const m = b.dataset.m;
  if (b.dataset.emo) { act({ type: 'emote', emoji: b.dataset.emo }); return closeModal(); }
  if (b.dataset.target) return openEmo(+b.dataset.target);
  if (b.dataset.throw) { act({ type: 'emote', emoji: b.dataset.throw, to: +b.dataset.to }); return closeModal(); }
  if (m === 'next') act({ type: 'next' });
  if (m === 'restart') act({ type: 'start' });
  if (m === 'quit') { if (b.dataset.sure) leave(); else { b.dataset.sure = 1; b.textContent = 'Sûr ? Touche encore pour quitter'; } }
  if (m === 'close') closeModal();
  if (m === 'bot') act({ type: 'kick', seat: +b.dataset.s }).then(closeModal);
  if ((m === 'bel-yes' || m === 'bel-no') && pendingBelote) {
    const { el, c } = pendingBelote; pendingBelote = null; closeModal();
    playCard(el, c, m === 'bel-yes');
  }
};

$('btnMenu').onclick = () => {
  const a = us();
  let html = `<h2>Table ${esc(code)}</h2><p class="hint" style="text-align:left">Partie en ${S.target} points · ${S.scoring === 'annonces' ? 'points annoncés' : 'points faits'}</p>`;
  if (S.lastTrick) html += `<div>Dernier pli, remporté par ${esc(pname(S.lastTrick.winner))}</div><div class="lt">${S.lastTrick.cards.map(t => cardHTML(t.card)).join('')}</div>`;
  if (S.history.length) {
    html += `<table><tr><th>Donne</th><th>Contrat</th><th class="us">Nous</th><th class="them">Eux</th></tr>` +
      S.history.slice().reverse().map(h => `<tr><td>${h.hand}</td><td class="${h.made ? 'good' : 'bad'}">${bidLabel(h.contract.value)} ${SYM[h.contract.suit]}${h.contract.mult > 1 ? ' ×' + h.contract.mult : ''}</td><td>${h.total[a]}</td><td>${h.total[1 - a]}</td></tr>`).join('') + `</table>`;
  }
  if (S.host) S.players.forEach((p, i) => { if (p && !p.bot && !p.online && i !== S.me) html += `<button class="btn" data-m="bot" data-s="${i}">Remplacer ${esc(p.name)} (absent) par un robot</button>`; });
  html += `<details><summary>Rappel des règles</summary><p>Enchères de 80 à 160, puis capot. Coinche ×2 (à la volée : à tout moment des enchères), surcoinche ×4.
    Le contrat est réussi si l'attaque atteint son annonce, belote comprise. ${SCORING_HELP[S.scoring]}
    En cas de chute, la défense marque 160 + le contrat (× coinche). La belote vaut 20 points à condition de l'annoncer en posant le roi ou la dame d'atout. Dix de der : 10.</p></details>`;
  html += `<button class="btn" data-m="close">Fermer</button><button class="btn ghost" data-m="quit">Quitter la partie</button>`;
  openModal(html, 'menu');
};

// ---------- Chat et emojis ----------
function renderSocial() {
  const onTable = !$('table').classList.contains('hidden');
  for (const m of S.chat) {
    if (m.id <= seenChat) continue;
    seenChat = m.id;
    if (m.seat !== S.me) {
      if (onTable) showSay(m.seat, m.text);
      if (modalFor !== 'chat') unread++;
    }
  }
  const badge = $('chatBadge');
  badge.textContent = unread > 9 ? '9+' : unread;
  badge.classList.toggle('hidden', !unread);
  if (modalFor === 'chat') refreshChat();
  for (const e of S.emotes) {
    if (e.id <= seenEmote) continue;
    seenEmote = e.id;
    if (!onTable || reduced) continue;
    if (e.to == null) popReaction(e.seat, e.e); else throwAt(e.seat, e.to, e.e);
  }
}
function showSay(seat, text) {
  const el = $('pl' + rel(seat)).querySelector('.say'); if (!el) return;
  el.textContent = text;
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 4000);
}
// ---------- Effets : objets dessinés, particules, éclaboussures, humeurs ----------
const rnd = (a, b) => a + Math.random() * (b - a);
function fxEl(html, x, y, size = 48, cls = 'fxi') {
  const s = document.createElement('div');
  s.className = cls; s.innerHTML = html;
  s.style.cssText = `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;font-size:${size * .8}px;line-height:${size}px`;
  $('fx').appendChild(s); return s;
}
const fxEmoji = (e, x, y, size) => fxEl(esc(e), x, y, size, 'emo-fly');
// Gerbe de particules : SVG dessinés, points de couleur (#rrggbb) ou emojis (réactions)
function burst(x, y, items, n, o = {}) {
  const { spread = 70, up = 30, grav = 90, dur = 900, size = 22, spin = 200 } = o;
  for (let i = 0; i < n; i++) {
    const it = items[i % items.length];
    let s;
    if (it[0] === '#') {
      s = document.createElement('i'); s.className = 'dot';
      const d = rnd(size * .3, size * .55);
      s.style.cssText = `left:${x - d / 2}px;top:${y - d / 2}px;width:${d}px;height:${d}px;background:${it}`;
      $('fx').appendChild(s);
    } else if (it[0] === '<') s = fxEl(it, x, y, rnd(size * .7, size * 1.2));
    else s = fxEmoji(it, x, y, rnd(size * .8, size * 1.2));
    const ang = rnd(0, Math.PI * 2), v = rnd(spread * .4, spread);
    const dx = Math.cos(ang) * v, dy = Math.sin(ang) * v - up, r = rnd(-spin, spin);
    s.animate([
      { transform: 'translate(0,0) scale(.3)', opacity: 1 },
      { transform: `translate(${dx * .6}px,${dy * .6}px) scale(1) rotate(${r / 2}deg)`, opacity: 1, offset: .4 },
      { transform: `translate(${dx}px,${dy + grav}px) scale(.6) rotate(${r}deg)`, opacity: 0 },
    ], { duration: dur * rnd(.8, 1.25), easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => s.remove();
  }
}
function blobPath(cx, cy, r) {
  const n = 9; let d = '';
  for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI * 2, rr = r * (i % 2 ? rnd(.55, .75) : rnd(.9, 1.15));
    const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
    d += i ? ` Q${(cx + Math.cos(a - Math.PI / n) * r * 1.25).toFixed(1)} ${(cy + Math.sin(a - Math.PI / n) * r * 1.25).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}` : `M${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d + 'Z';
}
// Éclaboussure qui reste collée sur l'avatar et coule
function splat(seat, color, inner, ms = 2300) {
  const r = avatarRect(seat), d = document.createElement('div');
  d.className = 'splat';
  d.style.cssText = `left:${r.left - 12}px;top:${r.top - 12}px;width:${r.width + 24}px;height:${r.height + 24}px`;
  const drips = [30, 44, 58, 70].map((x, k) => `<rect class="drip" x="${x + rnd(-3, 3)}" y="50" width="${rnd(4, 7)}" height="${rnd(18, 34)}" rx="3" fill="${color}" style="animation-delay:${k * 130}ms"/>`).join('');
  d.innerHTML = `<svg viewBox="0 0 100 100">${drips}<path d="${blobPath(50, 46, 30)}" fill="${color}"/><path d="${blobPath(50, 46, 30)}" fill="url(#gS)"/>${inner ? `<path d="${blobPath(52, 46, 12)}" fill="${inner}"/>` : ''}<ellipse cx="40" cy="36" rx="7" ry="4" fill="#fff" opacity=".5"/></svg>`;
  $('fx').appendChild(d);
  d.animate([{ transform: 'scale(.2)', opacity: .6 }, { transform: 'scale(1.18)', opacity: 1, offset: .25 }, { transform: 'scale(1)' }], { duration: 380, easing: EASE });
  setTimeout(() => d.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(14px)' }], { duration: 600, fill: 'forwards' }).onfinish = () => d.remove(), ms);
}
// Onomatopée façon BD
function comic(seat, text, color, dx = 0) {
  const c = center(avatarRect(seat));
  const s = fxEl(`<b>${esc(text)}</b>`, c.x + dx, c.y - 46, 90, 'comic');
  s.style.color = color;
  s.animate([
    { transform: 'scale(.2) rotate(-25deg)', opacity: 0 },
    { transform: 'scale(1.35) rotate(-8deg)', opacity: 1, offset: .2 },
    { transform: 'scale(1) rotate(-10deg)', opacity: 1, offset: .7 },
    { transform: 'scale(.9) rotate(-10deg) translateY(-14px)', opacity: 0 },
  ], { duration: 1300, easing: EASE }).onfinish = () => s.remove();
}
// Objet qui reste collé / planté sur l'avatar
function sticker(seat, html, ox, oy, rot, size = 30, ms = 2400) {
  const c = center(avatarRect(seat));
  const s = fxEl(html, c.x + ox, c.y + oy, size);
  s.style.transform = `rotate(${rot}deg)`;
  s.animate([{ transform: `scale(2.4) rotate(${rot - 30}deg)`, opacity: 0 }, { transform: `scale(1) rotate(${rot}deg)`, opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.34,1.56,.64,1)' });
  setTimeout(() => s.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' }).onfinish = () => s.remove(), ms);
  return s;
}
function flies(seat, n, ms = 2400) {
  const c = center(avatarRect(seat));
  for (let k = 0; k < n; k++) {
    const s = fxEl(FX_ART.fly(), c.x, c.y, 16), ph = k / n * 360, frames = [];
    for (let t = 0; t <= 12; t++) { const a = (ph + t * 60 * (k % 2 ? 1 : -1)) * Math.PI / 180; frames.push({ transform: `translate(${Math.cos(a) * rnd(24, 34)}px,${Math.sin(a) * rnd(14, 22) - 24}px)` }); }
    s.animate(frames, { duration: 1100, iterations: Math.ceil(ms / 1100) }).onfinish = () => s.remove();
  }
}
function setMood(seat, mood, ms = 1800) {
  const av = $('pl' + rel(seat)).querySelector('.av'), p = S.players[seat];
  if (!av || !p) return;
  av._mood = mood; av._moodUntil = Date.now() + ms;
  setHTML(av, avatarSVG(p.avatar, mood) + (seat === S.dealer ? '<span class="dealer">D</span>' : ''));
  clearTimeout(av._mt); av._mt = setTimeout(() => { if (S && S.phase !== 'lobby') renderPlayers(); }, ms + 20);
}
function shake(el, strong) {
  if (!el) return;
  const k = strong ? 10 : 6;
  el.animate([{ transform: 'none' }, { transform: `translateX(${-k}px) rotate(-5deg)` }, { transform: `translateX(${k}px) rotate(4deg)` }, { transform: `translateX(${-k / 2}px)` }, { transform: 'none' }], { duration: 480, composite: 'add' });
}
const avEl = seat => $('pl' + rel(seat)).querySelector('.av');

// Réactions (emojis au-dessus de sa propre tête)
const REACT_FX = { '🔥': ['🔥', 6], '😂': ['drop', 6], '😭': ['drop', 9], '😡': ['💢', 4], '👏': ['spark', 7], '😘': ['heart', 6], '🤠': ['spark', 6], '💪': ['💥', 4], '😱': ['❗', 4], '🙏': ['spark', 5], '😎': ['spark', 4], '🤔': ['❓', 3], '🖕': ['💢', 5] };
const REACT_MOOD = { '😂': 'happy', '😡': 'angry', '😘': 'love', '😭': 'hurt', '🤠': 'happy', '🖕': 'angry', '😎': 'happy', '👏': 'happy' };
function popReaction(seat, e) {
  const c = center(avatarRect(seat));
  const s = fxEmoji(e, c.x, c.y - 34, 52);
  s.animate([
    { transform: 'scale(.2) rotate(-20deg)', opacity: 0 },
    { transform: 'scale(1.6) rotate(8deg) translateY(-8px)', opacity: 1, offset: .18 },
    { transform: 'scale(1.15) rotate(-4deg) translateY(-14px)', opacity: 1, offset: .35 },
    { transform: 'scale(1.25) rotate(3deg) translateY(-22px)', opacity: 1, offset: .7 },
    { transform: 'scale(1) translateY(-64px)', opacity: 0 },
  ], { duration: 2000, easing: EASE }).onfinish = () => s.remove();
  const fx = REACT_FX[e];
  if (fx) {
    const item = fx[0] === 'drop' ? FX_ART.drop('#7ac8ff') : fx[0] === 'spark' ? FX_ART.spark() : fx[0] === 'heart' ? FX_ART.heart() : fx[0];
    setTimeout(() => burst(c.x, c.y - 40, [item], fx[1], { spread: 55, up: 40, grav: fx[0] === 'drop' ? 120 : 20, size: 18, dur: 1100, spin: fx[0] === 'drop' ? 0 : 200 }), 250);
  }
  if (REACT_MOOD[e]) setMood(seat, REACT_MOOD[e], 1900);
  if (e === '😡' || e === '🖕' || e === '💪') shake(avEl(seat), e !== '💪');
}

// Ce qui se passe à l'impact, objet par objet. Retourne true si l'objet volant doit rester visible (il gère sa propre fin).
const IMPACT = {
  tomato: (t, c) => { splat(t, '#d62828'); burst(c.x, c.y, ['#d62828', '#ff4b4b', '#f2d27a'], 16, { spread: 80 }); comic(t, 'SPLASH!', '#ff4b4b'); },
  egg: (t, c) => { splat(t, '#fffbe8', '#f5b800'); burst(c.x, c.y - 10, [FX_ART.shell()], 4, { spread: 60, up: 50, grav: 120, size: 22 }); burst(c.x, c.y, ['#f5b800', '#fffbe8'], 8, { spread: 50 }); comic(t, 'CRAC!', '#ffd23f'); },
  poop: (t, c) => { splat(t, '#7a4a1f', '#5a3312'); flies(t, 3); burst(c.x, c.y, ['#7a4a1f', '#9a6a3a'], 8); comic(t, 'PLOF!', '#c8955a'); },
  beer: (t, c) => { splat(t, '#e8a31acc'); burst(c.x, c.y - 10, [FX_ART.drop('#f2b52a'), FX_ART.drop('#ffe08a'), '#ffffff'], 18, { spread: 90, up: 60, spin: 0 }); comic(t, 'SPLOUCH!', '#ffd23f'); },
  dart: (t, c, s) => { burst(c.x, c.y, [FX_ART.spark('#fff')], 5, { spread: 40, grav: 0, size: 14 }); comic(t, 'TCHAK!', '#fff', 20);
    // la fléchette reste plantée et vibre
    const k = s.animate([{ transform: `${s._end} rotate(0)` }, { transform: `${s._end} rotate(8deg)` }, { transform: `${s._end} rotate(-6deg)` }, { transform: `${s._end} rotate(3deg)` }, { transform: `${s._end} rotate(0)` }], { duration: 500, iterations: 2 });
    k.onfinish = () => setTimeout(() => s.animate([{ opacity: 1, transform: s._end }, { opacity: 0, transform: s._end }], { duration: 400, fill: 'forwards' }).onfinish = () => s.remove(), 1200);
    return true; },
  rose: (t, c) => { burst(c.x, c.y - 10, [FX_ART.petal('#c8102e'), FX_ART.petal('#e8264a')], 12, { spread: 70, up: 50, grav: 80, dur: 1700, size: 16 }); burst(c.x, c.y - 20, [FX_ART.heart()], 4, { spread: 30, up: 70, grav: -40, dur: 1500, size: 16, spin: 20 }); },
  kiss: (t, c) => { sticker(t, FX_ART.lips(), 12, 8, -18, 24); burst(c.x, c.y - 20, [FX_ART.heart(), FX_ART.heart('#ff7ab6')], 6, { spread: 35, up: 60, grav: -40, dur: 1400, size: 15, spin: 20 }); comic(t, 'SMACK!', '#ff7ab6'); },
  champagne: (t, c, s) => {
    // la bouteille tremble, le bouchon saute, la mousse gicle
    s.animate([{ transform: `${s._end} rotate(-10deg)` }, { transform: `${s._end} rotate(10deg)` }], { duration: 90, iterations: 5, direction: 'alternate' }).onfinish = () => {
      burst(c.x, c.y - 30, [FX_ART.cork()], 1, { spread: 10, up: 140, grav: 220, size: 18, dur: 1100 });
      burst(c.x, c.y - 20, [FX_ART.drop('#fff6d0'), '#ffffff', FX_ART.drop('#f2c14e')], 16, { spread: 60, up: 90, grav: 140, spin: 0 });
      burst(c.x, c.y, ['#e8264a', '#3fa9f5', '#f2c14e', '#7ed957', '#c77dff'], 26, { spread: 110, up: 60, grav: 120, dur: 1400 });
      comic(t, 'POP!', '#f2c14e');
      s.animate([{ opacity: 1, transform: s._end }, { opacity: 0, transform: `${s._end} translateY(20px)` }], { duration: 500, fill: 'forwards' }).onfinish = () => s.remove();
    };
    return true; },
  finger: (t, c, s) => {
    // la main surgit devant le visage et pompe
    const big = sticker(t, THROW_ART.finger.svg, 0, -4, 0, 64, 1200);
    big.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25) translateY(-4px)' }, { transform: 'scale(1)' }], { duration: 260, iterations: 4, delay: 300 });
    burst(c.x, c.y - 24, ['💢'], 4, { spread: 50, grav: 0, size: 18 }); comic(t, 'TIENS !', '#ff4b4b', 26); shake($('room'), true); s.remove(); return true; },
  toy: (t, c, s) => {
    // effet gélatine : il rebondit sur la tête en se tortillant
    const bx = rnd(-60, 60), e0 = s._end;
    s.animate([
      { transform: `${e0} rotate(0) scale(1.1,1)` },
      { transform: `${e0} scaleX(1.35) scaleY(.7)`, offset: .12 },
      { transform: `translate(${s._dx + bx * .4}px,${s._dy - 80}px) rotate(${bx * 3}deg) scale(.85,1.25)`, offset: .45 },
      { transform: `translate(${s._dx + bx * .7}px,${s._dy - 40}px) rotate(${bx * 5}deg) scale(1.15,.9)`, offset: .65 },
      { transform: `translate(${s._dx + bx}px,${s._dy + 60}px) rotate(${bx * 7}deg) scale(1)`, opacity: 0 },
    ], { duration: 1200, easing: 'cubic-bezier(.3,.6,.5,1)' }).onfinish = () => s.remove();
    comic(t, 'BOING!', '#c77dff'); shake(avEl(t), true); return true; },
  peach: (t, c, s) => {
    const bx = rnd(-60, 60);
    s.animate([
      { transform: `${s._end} scale(1.3,.8)` },
      { transform: `translate(${s._dx + bx * .5}px,${s._dy - 70}px) rotate(${bx * 3}deg)`, offset: .45 },
      { transform: `translate(${s._dx + bx}px,${s._dy + 60}px) rotate(${bx * 6}deg)`, opacity: 0 },
    ], { duration: 900, easing: 'cubic-bezier(.3,.6,.5,1)' }).onfinish = () => s.remove();
    burst(c.x, c.y, ['#ffb07c', '#ff9a6a'], 8, { spread: 50 }); comic(t, 'PAF!', '#ff9a6a'); shake(avEl(t), true); return true; },
};
const HIT_MOOD = { rose: 'love', kiss: 'love', finger: 'angry', champagne: 'happy' };
function throwAt(from, to, id) {
  const art = THROW_ART[id]; if (!art) return;
  const a = center(avatarRect(from)), b = center(avatarRect(to));
  const dx = b.x - a.x, dy = b.y - a.y, lift = Math.min(150, 60 + Math.hypot(dx, dy) * .28);
  const s = fxEl(art.svg, a.x, a.y, 50, 'throw');
  const spin = { rose: 40, kiss: 20, finger: 0, dart: 0, champagne: 360 }[id] ?? 720;
  const aim = id === 'dart' ? Math.atan2(dy, dx) * 180 / Math.PI + 125 : 0;
  const frames = [];
  for (let k = 0; k <= 12; k++) {
    const t = k / 12, y = dy * t - lift * 4 * t * (1 - t);
    frames.push({ transform: `translate(${dx * t}px,${y}px) rotate(${aim + spin * t}deg) scale(${.7 + Math.sin(t * Math.PI) * .75})` });
  }
  s._dx = dx; s._dy = dy; s._end = `translate(${dx}px,${dy}px)` + (aim ? ` rotate(${aim}deg)` : '');
  setMood(from, 'happy', 900);
  s.animate(frames, { duration: 850, easing: 'cubic-bezier(.35,.1,.6,1)' }).onfinish = () => {
    s.style.transform = s._end;
    const av = avEl(to);
    av.classList.remove('hit'); void av.offsetWidth; av.classList.add('hit');
    setMood(to, HIT_MOOD[id] || 'hurt', 2100);
    const keep = (IMPACT[id] || (() => {}))(to, b, s);
    if (!keep) s.animate([
      { transform: `${s._end} scale(1.2)`, opacity: 1 },
      { transform: `${s._end} scale(2.4)`, opacity: 0 },
    ], { duration: 300, easing: EASE }).onfinish = () => s.remove();
  };
}

function openChat() {
  unread = 0; $('chatBadge').classList.add('hidden');
  openModal(`<h2>Chat de la table</h2><div class="chatlist" id="chatList"></div>
    <form class="chatform" id="chatForm"><input id="chatInput" maxlength="140" placeholder="Écris ce que tu veux…" autocomplete="off" enterkeyhint="send"><button class="btn gold" type="submit">Envoyer</button></form>
    <button class="btn ghost" data-m="close">Fermer</button>`, 'chat');
  refreshChat();
  $('chatForm').onsubmit = ev => {
    ev.preventDefault();
    const inp = $('chatInput'), t = inp.value.trim();
    if (!t) return;
    act({ type: 'chat', text: t }).then(ok => { if (ok) inp.value = ''; });
  };
}
function refreshChat() {
  const list = $('chatList'); if (!list) return;
  const html = S.chat.length ? S.chat.map(m => `<div class="msg ${m.seat === S.me ? 'me' : ''} t${m.seat % 2 === us() ? 0 : 1}"><i class="mav">${S.players[m.seat] ? avatarSVG(S.players[m.seat].avatar) : ''}</i><div><b>${esc(pname(m.seat))}</b><span>${esc(m.text)}</span></div></div>`).join('')
    : '<p class="hint">Aucun message pour l\'instant. Lance la discussion !</p>';
  if (setHTML(list, html)) list.scrollTop = list.scrollHeight;
}
function openEmo(target) {
  let html;
  if (target == null) {
    html = `<h2>Réagir</h2><div class="emogrid">${REACTIONS.map(e => `<button class="emobtn" data-emo="${e}">${e}</button>`).join('')}</div>
      <div class="kicker">Lancer quelque chose sur…</div><div class="targets">${[1, 2, 3].map(r => { const seat = (S.me + r) % 4; return S.players[seat] ? `<button class="btn" data-target="${seat}">${esc(pname(seat))}</button>` : ''; }).join('')}</div>`;
  } else {
    html = `<h2>Lancer sur ${esc(pname(target))}</h2><div class="emogrid throws">${THROWS.map(id => `<button class="emobtn art" data-throw="${id}" data-to="${target}" aria-label="${esc(THROW_ART[id].n)}">${THROW_ART[id].svg}<small>${esc(THROW_ART[id].n)}</small></button>`).join('')}</div>`;
  }
  openModal(html + '<button class="btn ghost" data-m="close">Fermer</button>', 'emo');
}
$('btnChat').onclick = openChat;
$('btnEmo').onclick = () => openEmo(null);
$('room').addEventListener('click', e => {
  const pl = e.target.closest('.pl');
  if (!pl || !S || pl._seat == null || pl._seat === S.me || !S.players[pl._seat]) return;
  openEmo(pl._seat);
});

// ---------- Installation sur l'écran d'accueil ----------
let deferred = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); deferred = e;
  $('installHint').innerHTML = '<button class="btn" id="btnInstall">Installer l\'appli sur ce téléphone</button>';
  $('btnInstall').onclick = async () => { deferred.prompt(); await deferred.userChoice; deferred = null; $('installHint').textContent = ''; };
});
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
if (!standalone && /iPhone|iPad|iPod/.test(navigator.userAgent)) $('installHint').textContent = "Pour l'installer : bouton Partager ⬆️ puis « Sur l'écran d'accueil ».";
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});

// Reprise automatique de la dernière partie
const saved = qp || store.get('room');
if (saved && store.get('name')) api('join', { code: saved, name: store.get('name'), avatar: myAvatar }).then(r => enter(r.code)).catch(() => { store.set('room', null); show('home'); });
else show('home');
}
