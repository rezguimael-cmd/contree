'use strict';
// Logique du jeu de contrée (belote coinchée) à 4 joueurs.
// Équipes : sièges 0 et 2 contre sièges 1 et 3.

const SUITS = ['S', 'H', 'C', 'D']; // pique, cœur, trèfle, carreau
const RANKS = ['7', '8', '9', 'T', 'J', 'Q', 'K', 'A'];
const TRUMP_ORDER = ['7', '8', 'Q', 'K', 'T', 'A', '9', 'J']; // du plus faible au plus fort
const PLAIN_ORDER = ['7', '8', '9', 'J', 'Q', 'K', 'T', 'A'];
const TRUMP_PTS = { J: 20, '9': 14, A: 11, T: 10, K: 4, Q: 3, '8': 0, '7': 0 };
const PLAIN_PTS = { A: 11, T: 10, K: 4, Q: 3, J: 2, '9': 0, '8': 0, '7': 0 };
const REACTIONS = ['😂', '😎', '😡', '😭', '👏', '🔥', '🤠', '🙏', '😱', '🤔', '😘', '💪', '🖕'];
const THROWS = ['tomato', 'egg', 'beer', 'poop', 'dart', 'rose', 'kiss', 'champagne', 'francesinha', 'finger', 'toy', 'peach'];
const BOT_LEVELS = ['facile', 'normal', 'expert'];
const AVATAR_COUNT = 7;
const AVATAR_NAMES = ['Moks', 'RimK', 'HankMoody', 'Nano', 'Pitcha', 'Maël', 'Zeph'];
const cleanPhoto = p => (typeof p === 'string' && p.length < 70000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p)) ? p : null;
const cleanAvatar = a => { a = Number(a); return Number.isInteger(a) && a >= 0 && a < AVATAR_COUNT ? a : 0; };
const BID_VALUES = [80, 90, 100, 110, 120, 130, 140, 150, 160, 250]; // 250 = capot

const suitOf = c => c[1];
const rankOf = c => c[0];
const team = seat => seat % 2;

function points(card, trump) {
  return suitOf(card) === trump ? TRUMP_PTS[rankOf(card)] : PLAIN_PTS[rankOf(card)];
}
function strength(card, trump, led) {
  const s = suitOf(card), r = rankOf(card);
  if (s === trump) return 100 + TRUMP_ORDER.indexOf(r);
  if (s === led) return 10 + PLAIN_ORDER.indexOf(r);
  return 0;
}
function trickWinner(trick, trump) {
  const led = suitOf(trick[0].card);
  let best = trick[0];
  for (const t of trick) if (strength(t.card, trump, led) > strength(best.card, trump, led)) best = t;
  return best.seat;
}
function newDeck() {
  const d = [];
  for (const s of SUITS) for (const r of RANKS) d.push(r + s);
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}
function sortHand(hand, trump) {
  return hand.slice().sort((a, b) => {
    const sa = SUITS.indexOf(suitOf(a)), sb = SUITS.indexOf(suitOf(b));
    if (sa !== sb) return sa - sb;
    const order = suitOf(a) === trump ? TRUMP_ORDER : PLAIN_ORDER;
    return order.indexOf(rankOf(b)) - order.indexOf(rankOf(a));
  });
}

// Cartes jouables selon les règles officielles (fournir, couper, surcouper, monter à l'atout).
function legalCards(hand, trick, trump, seat) {
  if (!trick.length) return hand.slice();
  const led = suitOf(trick[0].card);
  const winner = trickWinner(trick, trump);
  const trumpsInTrick = trick.filter(t => suitOf(t.card) === trump);
  const highestTrump = trumpsInTrick.reduce((m, t) => Math.max(m, strength(t.card, trump, led)), 0);
  const myTrumps = hand.filter(c => suitOf(c) === trump);
  const higherTrumps = myTrumps.filter(c => strength(c, trump, led) > highestTrump);

  const follow = hand.filter(c => suitOf(c) === led);
  if (follow.length) {
    if (led === trump) return higherTrumps.length ? higherTrumps : follow;
    return follow;
  }
  if (team(winner) === team(seat)) return hand.slice(); // partenaire maître : on peut se défausser
  if (myTrumps.length) {
    if (trumpsInTrick.length) return higherTrumps.length ? higherTrumps : myTrumps; // pisser si impossible de monter
    return myTrumps;
  }
  return hand.slice();
}

class Game {
  constructor(onChange) {
    this.onChange = onChange || (() => {});
    this.players = [null, null, null, null]; // {pid, name, bot, online}
    this.hostPid = null;
    this.target = 1000;
    this.scoring = 'faits';
    this.botLevel = 'normal'; // 'faits' = points faits + contrat, 'annonces' = seulement le contrat
    this.flash = null; // dernier grand moment affiché à tous (coinche, belote…)
    this.flashId = 0;
    this.phase = 'lobby';
    this.scores = [0, 0];
    this.dealer = Math.floor(Math.random() * 4);
    this.handNo = 0;
    this.log = [];
    this.history = [];
    this.timer = null;
    this.chat = []; this.emotes = []; this.msgId = 0; this.lastSpeak = {};
  }

  // Anti-spam : un message ou un emoji toutes les 0,6 s par joueur
  throttle(pid) {
    const now = Date.now();
    if (now - (this.lastSpeak[pid] || 0) < 600) throw new Error('Doucement… 🙂');
    this.lastSpeak[pid] = now;
  }

  // ---------- Salon ----------
  seatOf(pid) { return this.players.findIndex(p => p && p.pid === pid); }

  join(pid, name, avatar, photo) {
    name = String(name || 'Joueur').trim().slice(0, 16) || 'Joueur';
    avatar = cleanAvatar(avatar);
    photo = cleanPhoto(photo);
    let seat = this.seatOf(pid);
    if (seat >= 0) {
      const p = this.players[seat];
      if ((p.photo || null) !== photo) { p.photo = photo; p.photoV = (p.photoV || 0) + 1; }
      Object.assign(p, { name, avatar, online: true });
    }
    else {
      seat = this.players.findIndex(p => !p);
      if (seat < 0) seat = this.players.findIndex(p => p && p.bot); // remplace un robot
      if (seat < 0) throw new Error('La table est complète.');
      this.players[seat] = { pid, name, avatar, photo, photoV: photo ? 1 : 0, bot: false, online: true };
      this.say(`${name} rejoint la table.`);
    }
    if (!this.hostPid || this.seatOf(this.hostPid) < 0) this.hostPid = pid;
    this.changed();
    return seat;
  }

  setOnline(pid, online) {
    const s = this.seatOf(pid);
    if (s >= 0 && this.players[s].online !== online) { this.players[s].online = online; this.changed(); }
  }

  action(pid, a) {
    const seat = this.seatOf(pid);
    if (seat < 0) throw new Error("Tu n'es pas à cette table.");
    const isHost = pid === this.hostPid;
    switch (a.type) {
      case 'seat': {
        if (this.phase !== 'lobby') throw new Error('Partie en cours.');
        const to = a.seat | 0;
        if (to < 0 || to > 3 || this.players[to]) throw new Error('Place prise.');
        this.players[to] = this.players[seat]; this.players[seat] = null; break;
      }
      case 'addBot': {
        if (!isHost) throw new Error("Seul l'hôte peut ajouter un robot.");
        const to = a.seat | 0;
        if (to < 0 || to > 3 || this.players[to]) throw new Error('Place prise.');
        // le robot prend un perso libre et porte son nom
        const av = [3, 4, 2, 6, 0, 1, 5].find(v => !this.players.some(p => p && p.avatar === v)) ?? (to % AVATAR_COUNT);
        this.players[to] = { pid: 'bot' + to + Date.now(), name: AVATAR_NAMES[av] + ' (robot)', avatar: av, bot: true, online: true };
        this.scheduleBot(); break;
      }
      case 'kick': {
        if (!isHost) throw new Error("Seul l'hôte peut faire ça.");
        const to = a.seat | 0, p = this.players[to];
        if (!p || p.pid === pid) throw new Error('Impossible.');
        if (this.phase === 'lobby') this.players[to] = null;
        else { // en cours de partie : un robot prend le relais
          this.players[to] = { pid: 'bot' + to + Date.now(), name: p.name.slice(0, 8) + ' (robot)', avatar: p.avatar, bot: true, online: true };
          this.scheduleBot();
        }
        break;
      }
      case 'target':
        if (!isHost || this.phase !== 'lobby') throw new Error('Impossible.');
        if ([500, 1000, 1500, 2000].includes(a.value)) this.target = a.value; break;
      case 'botLevel':
        if (!isHost || this.phase !== 'lobby') throw new Error('Impossible.');
        if (BOT_LEVELS.includes(a.value)) this.botLevel = a.value; break;
      case 'scoring':
        if (!isHost || this.phase !== 'lobby') throw new Error('Impossible.');
        if (['faits', 'annonces'].includes(a.value)) this.scoring = a.value; break;
      case 'start':
        if (!isHost) throw new Error("Seul l'hôte peut lancer la partie.");
        if (this.phase !== 'lobby' && this.phase !== 'gameEnd') throw new Error('Déjà lancée.');
        if (this.players.some(p => !p)) throw new Error('Il faut 4 joueurs (ajoute des robots).');
        this.scores = [0, 0]; this.history = []; this.handNo = 0;
        this.deal(); break;
      case 'next':
        if (this.phase !== 'handEnd') throw new Error('Pas maintenant.');
        this.nextHand(); break;
      case 'chat': {
        const text = String(a.text || '').replace(/\s+/g, ' ').trim().slice(0, 140);
        if (!text) throw new Error('Message vide.');
        this.throttle(pid);
        this.chat.push({ id: ++this.msgId, seat, text });
        if (this.chat.length > 60) this.chat.shift();
        break;
      }
      case 'emote': {
        const e = String(a.emoji || '');
        const to = a.to == null ? null : a.to | 0;
        if (to === null ? !REACTIONS.includes(e) : (!THROWS.includes(e) || to < 0 || to > 3 || to === seat || !this.players[to])) throw new Error('Emoji invalide.');
        this.throttle(pid);
        this.pushEmote(seat, to, e);
        // Un robot visé riposte parfois
        if (to !== null && this.players[to].bot && Math.random() < 0.6) {
          const bot = this.players[to];
          setTimeout(() => {
            if (this.players[to] !== bot || this.players[seat] == null) return;
            if (Math.random() < 0.55) this.pushEmote(to, seat, THROWS[Math.floor(Math.random() * THROWS.length)]);
            else this.pushEmote(to, null, ['😡', '😂', '🖕', '😎'][Math.floor(Math.random() * 4)]);
            this.onChange();
          }, 1500 + Math.random() * 800);
        }
        break;
      }
      case 'bid': this.bid(seat, a); break;
      case 'play': this.play(seat, a.card, !!a.belote); break;
      default: throw new Error('Action inconnue.');
    }
    this.changed();
  }

  // ---------- Donne et enchères ----------
  deal() {
    clearTimeout(this.timer);
    const deck = newDeck();
    this.hands = [0, 1, 2, 3].map(i => deck.slice(i * 8, i * 8 + 8));
    this.handNo++;
    this.phase = 'bidding';
    this.turn = (this.dealer + 1) % 4;
    this.contract = null; // {seat, value, suit, mult}
    this.auction = []; // toutes les annonces, dans l'ordre (sert aux conventions des robots)
    this.playedBy = [[], [], [], []];
    this.bids = [null, null, null, null]; // dernière annonce de chaque joueur (pour l'affichage)
    this.passes = 0;
    this.awaitSurcoinche = false;
    this.trick = []; this.lastTrick = null;
    this.tricks = [0, 0]; this.cardPts = [0, 0];
    this.played = []; this.voids = [new Set(), new Set(), new Set(), new Set()];
    this.belote = null; this.beloteSaid = 0;
    this.result = null;
    this.say(`Donne ${this.handNo} — ${this.players[this.dealer].name} distribue.`);
  }

  // Contre « à la volée » : un adversaire du preneur peut coincher à tout moment des enchères,
  // même quand ce n'est pas son tour. Après une coinche, les deux joueurs de l'attaque peuvent surcoincher.
  bidOptions(seat) {
    if (this.phase !== 'bidding') return null;
    if (this.awaitSurcoinche) {
      return team(seat) === team(this.contract.seat) ? { values: [], surcoinche: true, coinche: false, pass: true } : null;
    }
    const canCoinche = !!this.contract && team(this.contract.seat) !== team(seat);
    if (this.turn !== seat) return canCoinche ? { values: [], coinche: true, surcoinche: false, pass: false, volee: true } : null;
    const min = this.contract ? this.contract.value : 0;
    return { values: BID_VALUES.filter(v => v > min), coinche: canCoinche, surcoinche: false, pass: true };
  }

  bid(seat, a) {
    const opt = this.bidOptions(seat);
    if (!opt) throw new Error("Ce n'est pas ton tour.");
    const name = this.players[seat].name;
    if ((a.kind === 'pass' && !opt.pass) || (a.kind === 'bid' && opt.volee)) throw new Error("Ce n'est pas ton tour.");
    if (a.kind === 'pass') {
      this.bids[seat] = { kind: 'pass' };
      if (this.awaitSurcoinche) { this.say(`${name} ne surcoinche pas.`); return this.startPlay(); }
      this.passes++;
      this.say(`${name} passe.`);
      if (!this.contract && this.passes >= 4) {
        this.say('Tout le monde passe : on redistribue.');
        this.dealer = (this.dealer + 1) % 4;
        return this.deal();
      }
      if (this.contract && this.passes >= 3) return this.startPlay();
      this.turn = (this.turn + 1) % 4; return;
    }
    if (a.kind === 'bid') {
      const v = a.value | 0;
      if (!opt.values.includes(v) || !SUITS.includes(a.suit)) throw new Error('Annonce invalide.');
      this.auction.push({ seat, value: v, suit: a.suit, prev: this.contract ? { ...this.contract } : null });
      this.contract = { seat, value: v, suit: a.suit, mult: 1 };
      this.bids[seat] = { kind: 'bid', value: v, suit: a.suit };
      this.passes = 0;
      this.say(`${name} annonce ${v === 250 ? 'capot' : v} ${SYM[a.suit]}.`);
      this.turn = (this.turn + 1) % 4; return;
    }
    if (a.kind === 'coinche') {
      if (!opt.coinche) throw new Error('Coinche impossible.');
      this.contract.mult = 2;
      this.bids[seat] = { kind: 'coinche' };
      this.say(`${name} coinche !`);
      this.doFlash(seat, 'Coinche !');
      this.awaitSurcoinche = true;
      this.turn = this.contract.seat; return;
    }
    if (a.kind === 'surcoinche') {
      if (!opt.surcoinche) throw new Error('Surcoinche impossible.');
      this.contract.mult = 4;
      this.bids[seat] = { kind: 'surcoinche' };
      this.say(`${name} surcoinche !!`);
      this.doFlash(seat, 'Surcoinche !');
      return this.startPlay();
    }
    throw new Error('Annonce invalide.');
  }

  startPlay() {
    this.phase = 'playing';
    this.awaitSurcoinche = false;
    this.turn = (this.dealer + 1) % 4;
    const t = this.contract.suit;
    this.belote = this.hands.findIndex(h => h.includes('K' + t) && h.includes('Q' + t));
    if (this.belote < 0) this.belote = null;
  }

  // ---------- Jeu de la carte ----------
  legalFor(seat) {
    if (this.phase !== 'playing' || this.turn !== seat || this.trick.length >= 4) return [];
    return legalCards(this.hands[seat], this.trick, this.contract.suit, seat);
  }

  // Le joueur qui a roi + dame d'atout peut dire « Belote » en posant la première des deux.
  // S'il ne l'annonce pas à ce moment-là, elle est perdue.
  isBeloteCard(seat, card) {
    const t = this.contract && this.contract.suit;
    return seat === this.belote && suitOf(card) === t && (rankOf(card) === 'K' || rankOf(card) === 'Q');
  }

  play(seat, card, sayBelote) {
    if (!this.legalFor(seat).includes(card)) throw new Error('Carte non jouable.');
    const trump = this.contract.suit;
    if (this.trick.length) {
      // Mémoire publique : qui n'a plus de quelle couleur (sert aux robots Expert)
      const led = suitOf(this.trick[0].card);
      if (suitOf(card) !== led) {
        this.voids[seat].add(led);
        const w = trickWinner(this.trick, trump);
        if (suitOf(card) !== trump && (led === trump || team(w) !== team(seat))) this.voids[seat].add(trump);
      }
    }
    this.hands[seat] = this.hands[seat].filter(c => c !== card);
    if (this.playedBy) this.playedBy[seat].push(card);
    this.trick.push({ seat, card });
    if (this.isBeloteCard(seat, card)) {
      if (this.beloteSaid === 0) {
        if (sayBelote) { this.beloteSaid = 1; this.say(`${this.players[seat].name} : Belote !`); this.doFlash(seat, 'Belote !'); }
        else this.beloteSaid = -1; // pas annoncée : perdue
      } else if (this.beloteSaid === 1) {
        this.beloteSaid = 2; this.say(`${this.players[seat].name} : Rebelote !`); this.doFlash(seat, 'Rebelote !');
      }
    }
    if (this.trick.length < 4) { this.turn = (this.turn + 1) % 4; return; }
    // Pli complet : on le laisse visible un instant
    const w = trickWinner(this.trick, trump);
    this.turn = null;
    this.trickWinnerSeat = w;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { this.collect(); this.changed(); }, this.trickDelay ?? 1600);
  }

  collect() {
    const trump = this.contract.suit, w = this.trickWinnerSeat;
    const pts = this.trick.reduce((s, t) => s + points(t.card, trump), 0);
    this.cardPts[team(w)] += pts;
    this.tricks[team(w)]++;
    this.lastTrick = { cards: this.trick, winner: w, pts };
    this.played.push(...this.trick.map(t => t.card));
    this.trick = [];
    this.trickWinnerSeat = null;
    if (this.hands.every(h => !h.length)) { this.cardPts[team(w)] += 10; return this.score(); } // dix de der
    this.turn = w;
  }

  score() {
    const c = this.contract, att = team(c.seat), def = 1 - att;
    let cp = this.cardPts.slice();
    let capot = null;
    if (this.tricks[att] === 8) { cp = [0, 0]; cp[att] = 250; capot = att; }
    if (this.tricks[def] === 8) { cp = [0, 0]; cp[def] = 250; capot = def; }
    const bel = [0, 0];
    if (this.belote !== null && this.beloteSaid >= 1) bel[team(this.belote)] = 20; // seulement si annoncée
    const made = c.value === 250 ? this.tricks[att] === 8 : cp[att] + bel[att] >= c.value;
    const gain = [0, 0];
    if (this.scoring === 'annonces') {
      // Points annoncés : on ne marque que le contrat
      if (made) gain[att] = c.value * c.mult;
      else gain[def] = 160 + c.value * c.mult;
    } else if (made) {
      // Points faits : contrat + points réalisés
      if (c.mult === 1) { gain[att] = c.value + cp[att]; gain[def] = cp[def]; }
      else gain[att] = c.value * c.mult + 160;
    } else gain[def] = 160 + c.value * c.mult;
    gain[0] += bel[0]; gain[1] += bel[1];
    this.scores[0] += gain[0]; this.scores[1] += gain[1];
    if (capot !== null) this.doFlash(c.seat, 'Capot !');
    this.result = { made, scoring: this.scoring, cardPts: cp, belote: bel, gain, capot, contract: { ...c }, tricks: this.tricks.slice() };
    this.history.push({ hand: this.handNo, contract: { ...c }, made, gain: gain.slice(), total: this.scores.slice() });
    this.say(`${this.players[c.seat].name} ${made ? 'réussit' : 'chute'} son contrat.`);
    const over = this.scores.some(s => s >= this.target);
    if (over && this.scores[0] !== this.scores[1]) {
      this.phase = 'gameEnd';
      this.winner = this.scores[0] > this.scores[1] ? 0 : 1;
      this.say('Fin de la partie !');
    } else {
      this.phase = 'handEnd';
      clearTimeout(this.timer);
      if (this.players.every(p => p.bot)) this.timer = setTimeout(() => { this.nextHand(); this.changed(); }, 300);
    }
  }

  nextHand() {
    this.dealer = (this.dealer + 1) % 4;
    this.deal();
  }

  pushEmote(seat, to, e) {
    this.emotes.push({ id: ++this.msgId, seat, to, e });
    if (this.emotes.length > 12) this.emotes.shift();
  }

  doFlash(seat, text) { this.flash = { id: ++this.flashId, seat, text }; }

  say(msg) { this.log.push(msg); if (this.log.length > 30) this.log.shift(); }

  changed() { this.scheduleBot(); this.onChange(); }

  // ---------- Robots ----------
  scheduleBot() {
    if (this.botTimer) return;
    const p = this.turn != null ? this.players[this.turn] : null;
    if (!p || !p.bot || !['bidding', 'playing'].includes(this.phase)) return;
    this.botTimer = setTimeout(() => {
      this.botTimer = null;
      const seat = this.turn, pl = this.players[seat];
      if (!pl || !pl.bot) return;
      try {
        const lvl = pl.level || this.botLevel;
        if (this.phase === 'bidding') this.bid(seat, lvl === 'expert' ? expertBid(this, seat) : lvl === 'expert1' ? heurBid(this, seat) : lvl === 'facile' ? easyBid(this, seat) : botBid(this, seat));
        else if (this.phase === 'playing') this.play(seat, lvl === 'expert' ? expertPlay(this, seat) : lvl === 'expert1' ? heurPlay(this, seat) : lvl === 'facile' ? easyPlay(this, seat) : botPlay(this, seat), true);
      } catch (e) { console.error('bot', e); }
      this.changed();
    }, this.botDelay ?? 800);
  }

  // ---------- Vue envoyée à chaque joueur (sans les cartes des autres) ----------
  view(pid) {
    const me = this.seatOf(pid);
    const inHand = ['bidding', 'playing', 'handEnd', 'gameEnd'].includes(this.phase) && this.hands;
    const trump = this.contract && this.phase !== 'bidding' ? this.contract.suit : null;
    return {
      me, host: pid === this.hostPid, target: this.target, scoring: this.scoring, botLevel: this.botLevel, phase: this.phase,
      cardPts: this.cardPts || [0, 0],
      flash: this.flash,
      players: this.players.map(p => p && { name: p.name, avatar: p.avatar || 0, photo: p.photo ? p.photoV : 0, bot: p.bot, online: p.online, host: p.pid === this.hostPid }),
      scores: this.scores, dealer: this.dealer, turn: this.turn ?? null, handNo: this.handNo,
      hand: inHand && me >= 0 ? sortHand(this.hands[me], trump || (this.contract && this.contract.suit)) : [],
      counts: inHand ? this.hands.map(h => h.length) : [0, 0, 0, 0],
      contract: this.contract || null, bids: this.bids || [], awaitSurcoinche: !!this.awaitSurcoinche,
      // historique public des annonces (pour les jetons sur le tapis et le sens des conventions)
      auction: (this.auction || []).map(a => ({ seat: a.seat, value: a.value, suit: a.suit, open: !a.prev,
        raise: a.prev && a.prev.seat === (a.seat + 2) % 4 && a.prev.suit === a.suit ? Math.round((a.value - a.prev.value) / 10) : null })),
      bidOptions: me >= 0 ? this.bidOptions(me) : null,
      legal: me >= 0 ? this.legalFor(me) : [],
      trick: this.trick || [], trickWinner: this.trickWinnerSeat ?? null, lastTrick: this.lastTrick || null,
      tricks: this.tricks || [0, 0],
      // On ne révèle pas qui a la belote : seulement si c'est toi, et si elle a été annoncée
      beloteMine: me >= 0 && this.belote === me && this.phase === 'playing' && this.beloteSaid === 0,
      beloteSeat: this.beloteSaid >= 1 ? this.belote : null,
      result: this.result || null, winner: this.phase === 'gameEnd' ? this.winner : null,
      history: this.history, log: this.log.slice(-6),
      chat: this.chat.slice(-40), emotes: this.emotes.slice(-8),
    };
  }
}

const SYM = { S: '♠', H: '♥', C: '♣', D: '♦' };

// --- Robot : enchères simples basées sur la force de la main ---
function botBid(g, seat) {
  const opt = g.bidOptions(seat);
  if (opt.surcoinche || !opt.values.length) return { kind: 'pass' };
  const hand = g.hands[seat];
  if (g.contract && team(g.contract.seat) === team(seat)) return { kind: 'pass' };
  let best = { est: 0, suit: null };
  for (const s of SUITS) {
    const trumps = hand.filter(c => suitOf(c) === s);
    if (trumps.length < 3) continue;
    let est = trumps.reduce((a, c) => a + TRUMP_PTS[rankOf(c)], 0) + 8 * trumps.length;
    for (const c of hand) if (suitOf(c) !== s && rankOf(c) === 'A') est += 10;
    if (!trumps.some(c => rankOf(c) === 'J')) est -= 15;
    if (est > best.est) best = { est, suit: s };
  }
  const v = Math.min(160, Math.floor(best.est / 10) * 10);
  if (best.suit && v >= 80 && opt.values.includes(v)) return { kind: 'bid', value: v, suit: best.suit };
  return { kind: 'pass' };
}

// --- Robot : jeu de la carte ---
function botPlay(g, seat) {
  const trump = g.contract.suit, trick = g.trick;
  const legal = g.legalFor(seat);
  const cheap = arr => arr.slice().sort((a, b) => points(a, trump) - points(b, trump) || strength(a, trump, suitOf(a)) - strength(b, trump, suitOf(b)))[0];
  if (!trick.length) {
    const aces = legal.filter(c => suitOf(c) !== trump && rankOf(c) === 'A');
    if (aces.length) return aces[0];
    const att = team(g.contract.seat) === team(seat);
    const tr = legal.filter(c => suitOf(c) === trump);
    if (att && tr.some(c => rankOf(c) === 'J')) return 'J' + trump; // l'attaque fait tomber les atouts
    return cheap(legal);
  }
  const led = suitOf(trick[0].card);
  const winner = trickWinner(trick, trump);
  if (team(winner) === team(seat)) {
    // partenaire maître : on charge si on est dernier, sinon on joue petit
    if (trick.length === 3) return legal.slice().sort((a, b) => points(b, trump) - points(a, trump))[0];
    return cheap(legal);
  }
  const bestNow = Math.max(...trick.map(t => strength(t.card, trump, led)));
  const winners = legal.filter(c => strength(c, trump, led) > bestNow);
  if (winners.length) return winners.sort((a, b) => strength(a, trump, led) - strength(b, trump, led))[0];
  return cheap(legal);
}

// ================= Robots Facile =================
function easyBid(g, seat) {
  const b = botBid(g, seat);
  if (b.kind !== 'bid') return b;
  const v = Math.max(80, b.value - 20);
  return g.bidOptions(seat).values.includes(v) ? { kind: 'bid', value: v, suit: b.suit } : { kind: 'pass' };
}
function easyPlay(g, seat) {
  const legal = g.legalFor(seat);
  return Math.random() < 0.5 ? botPlay(g, seat) : legal[Math.floor(Math.random() * legal.length)];
}

// ================= Robots Expert =================
const BID_MARGIN = 10; // prudence : mieux vaut un contrat sûr qu'une chute à 160
const ALL_CARDS = SUITS.flatMap(s => RANKS.map(r => r + s));
function unseenBy(g, seat) {
  const known = new Set([...g.hands[seat], ...(g.played || []), ...g.trick.map(t => t.card)]);
  return ALL_CARDS.filter(c => !known.has(c));
}
// Carte maîtresse : plus aucune carte plus forte de sa couleur n'est dehors
function isMaster(card, unseen, trump) {
  const s = suitOf(card), st = strength(card, trump, s);
  return !unseen.some(c => suitOf(c) === s && strength(c, trump, s) > st);
}
const partnerOf = seat => (seat + 2) % 4;
const opponentsOf = seat => [(seat + 1) % 4, (seat + 3) % 4];

// Estimation de la valeur d'une main pour un atout donné
function handValue(hand, s) {
  const tr = hand.filter(c => suitOf(c) === s), has = r => tr.some(c => rankOf(c) === r), n = tr.length;
  let v = 0;
  if (has('J')) v += 30;
  if (has('9')) v += has('J') ? 20 : (n >= 3 ? 14 : 6);
  if (has('A')) v += 12;
  if (has('T')) v += 8;
  if (has('K') && has('Q')) v += 20; // belote
  v += Math.max(0, n - 2) * 11;
  for (const o of SUITS) {
    if (o === s) continue;
    const side = hand.filter(c => suitOf(c) === o), hs = r => side.some(c => rankOf(c) === r);
    if (hs('A')) v += 13;
    if (hs('T')) v += hs('A') ? 9 : (side.length >= 3 ? 3 : 0);
    if (!side.length && n >= 3) v += 9;
    else if (side.length === 1 && !hs('A') && n >= 3) v += 4;
  }
  return v;
}
function heurBid(g, seat) {
  const opt = g.bidOptions(seat);
  if (opt.surcoinche) {
    const c = g.contract;
    return handValue(g.hands[seat], c.suit) >= c.value + 10 ? { kind: 'surcoinche' } : { kind: 'pass' };
  }
  if (!opt.values.length) return { kind: 'pass' };
  const hand = g.hands[seat], c = g.contract;
  // Soutien du partenaire : on monte avec nos as et nos gros atouts
  if (c && c.seat === partnerOf(seat)) {
    const tr = hand.filter(x => suitOf(x) === c.suit), has = r => tr.some(x => rankOf(x) === r);
    let sup = hand.filter(x => rankOf(x) === 'A' && suitOf(x) !== c.suit).length * 10 + (has('J') ? 20 : 0) + (has('9') ? 10 : 0) + (tr.length >= 3 ? 10 : 0);
    sup = Math.floor(sup / 10) * 10;
    const v = Math.min(160, c.value + sup);
    if (sup >= 20 && opt.values.includes(v)) return { kind: 'bid', value: v, suit: c.suit };
    return { kind: 'pass' };
  }
  // Coinche si la défense est solide
  if (opt.coinche && c) {
    const tr = hand.filter(x => suitOf(x) === c.suit), has = r => tr.some(x => rankOf(x) === r);
    const def = (has('J') ? 30 : 0) + (has('9') ? 15 : 0) + (tr.length >= 3 ? 15 : 0) + hand.filter(x => rankOf(x) === 'A' && suitOf(x) !== c.suit).length * 12;
    if ((def >= 60 && c.value >= 100) || (def >= 45 && c.value >= 130)) return { kind: 'coinche' };
  }
  let best = { v: 0, s: null };
  for (const s of SUITS) { const v = handValue(hand, s); if (v > best.v) best = { v, s }; }
  let val = Math.min(160, Math.floor((best.v - BID_MARGIN) / 10) * 10);
  if (best.v >= 175) val = 250;
  if (best.s && val >= 80 && opt.values.includes(val)) return { kind: 'bid', value: val, suit: best.s };
  return { kind: 'pass' };
}
function heurPlay(g, seat) {
  const trump = g.contract.suit, trick = g.trick, legal = g.legalFor(seat);
  if (legal.length === 1) return legal[0];
  const att = team(g.contract.seat) === team(seat);
  const un = unseenBy(g, seat);
  const opps = opponentsOf(seat), part = partnerOf(seat);
  const pts = c => points(c, trump);
  const oppTrumps = un.some(c => suitOf(c) === trump) && opps.some(o => !g.voids[o].has(trump));
  const oppCanCut = s => s !== trump && oppTrumps && opps.some(o => g.voids[o].has(s) && !g.voids[o].has(trump));
  const byLow = arr => arr.slice().sort((a, b) => pts(a) - pts(b) || strength(a, trump, suitOf(a)) - strength(b, trump, suitOf(b)));
  const byHighPts = arr => arr.slice().sort((a, b) => pts(b) - pts(a) || strength(a, trump, suitOf(a)) - strength(b, trump, suitOf(b)));
  // défausse : la plus petite carte non maîtresse, de préférence hors atout
  const discard = arr => {
    const nonT = arr.filter(c => suitOf(c) !== trump);
    const pool = nonT.length ? nonT : arr;
    const notMaster = pool.filter(c => !isMaster(c, un, trump));
    return byLow(notMaster.length ? notMaster : pool)[0];
  };

  if (!trick.length) {
    const myTr = legal.filter(c => suitOf(c) === trump);
    // l'attaque fait tomber les atouts adverses
    if (att && myTr.length && oppTrumps) {
      const mt = myTr.filter(c => isMaster(c, un, trump));
      if (mt.length) return mt.sort((a, b) => strength(b, trump, trump) - strength(a, trump, trump))[0];
      if (g.contract.seat === part || myTr.length >= 3) return byLow(myTr)[0];
    }
    // cartes maîtresses qui ne risquent pas d'être coupées
    const safe = legal.filter(c => suitOf(c) !== trump && isMaster(c, un, trump) && !oppCanCut(suitOf(c)));
    if (safe.length) return byHighPts(safe)[0];
    // défense : jouer dans la coupe du partenaire
    if (!att && !g.voids[part].has(trump)) {
      const cut = legal.filter(c => suitOf(c) !== trump && g.voids[part].has(suitOf(c)) && !opps.every(o => g.voids[o].has(suitOf(c))));
      if (cut.length) return byLow(cut)[0];
    }
    // sinon : petite carte d'une couleur longue, sans sacrifier un 10 non protégé
    const side = legal.filter(c => suitOf(c) !== trump && !(rankOf(c) === 'T' && !isMaster(c, un, trump)));
    if (side.length) {
      const len = s => g.hands[seat].filter(c => suitOf(c) === s).length;
      return side.sort((a, b) => len(suitOf(b)) - len(suitOf(a)) || pts(a) - pts(b))[0];
    }
    return byLow(legal)[0];
  }

  const led = suitOf(trick[0].card);
  const winner = trickWinner(trick, trump);
  const bestNow = Math.max(...trick.map(t => strength(t.card, trump, led)));
  const last = trick.length === 3;
  const trickPts = trick.reduce((s, t) => s + pts(t.card), 0);
  const toPlay = [1, 2, 3].map(k => (seat + k) % 4).slice(0, 3 - trick.length);
  const oppsAfter = toPlay.filter(p => team(p) !== team(seat));

  if (team(winner) === team(seat)) {
    const wc = trick.find(t => t.seat === winner).card;
    // le pli est-il sûr ? personne derrière ne peut le prendre
    const beaten = oppsAfter.some(o => un.some(c => {
      if (suitOf(c) === led && !g.voids[o].has(led)) return strength(c, trump, led) > strength(wc, trump, led);
      if (suitOf(c) === trump && g.voids[o].has(led) && !g.voids[o].has(trump)) return strength(c, trump, led) > strength(wc, trump, led);
      return false;
    }));
    if (last || !beaten) {
      // on charge : gros points hors atout (pas une carte maîtresse qu'on pourrait gagner seul)
      const load = legal.filter(c => suitOf(c) !== trump && !(rankOf(c) === 'A' && isMaster(c, un, trump) && led !== suitOf(c)));
      if (load.length) return byHighPts(load)[0];
      return byHighPts(legal)[0];
    }
    return discard(legal);
  }
  const winners = legal.filter(c => strength(c, trump, led) > bestNow);
  if (winners.length) {
    const sorted = winners.sort((a, b) => strength(a, trump, led) - strength(b, trump, led));
    if (last) return sorted[0];
    const safeW = sorted.filter(c => !oppsAfter.some(o => un.some(u => {
      if (suitOf(u) === led && !g.voids[o].has(led)) return strength(u, trump, led) > strength(c, trump, led);
      if (suitOf(u) === trump && g.voids[o].has(led) && !g.voids[o].has(trump)) return strength(u, trump, led) > strength(c, trump, led);
      return false;
    })));
    if (safeW.length) return safeW[0];
    if (trickPts >= 10 || suitOf(sorted[0]) === trump) return sorted[0];
  }
  return discard(legal);
}

// ================= Robots Expert (v2) : mémoire complète + conventions + simulations =================
// Le robot ne voit que ce qu'un vrai joueur voit : sa main, les plis joués (et qui les a joués),
// les couleurs où chacun a montré qu'il était « court », la belote annoncée et les annonces.
// Pour chaque décision, il imagine des dizaines de répartitions possibles des cartes cachées
// (compatibles avec tout ça) et joue la donne jusqu'au bout dans sa tête pour chaque choix.
// Conventions d'annonces : ouvrir à 80 = j'ai le valet d'atout ; le partenaire monte de 10 par as.
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// Ce que le robot sait (ou peut déduire) des mains adverses
function knowledge(g, seat) {
  const seen = new Set([...g.hands[seat], ...(g.played || []), ...g.trick.map(t => t.card)]);
  const unseen = ALL_CARDS.filter(c => !seen.has(c));
  const K = {
    seat, unseen, counts: g.hands.map(h => h.length),
    voids: (g.voids || [0, 1, 2, 3].map(() => new Set())).map(v => new Set(v)),
    must: [[], [], [], []], aces: [null, null, null, null],
    playedBy: (g.playedBy || [[], [], [], []]),
  };
  const un = new Set(unseen);
  for (const a of g.auction || []) {
    if (a.seat === seat) continue;
    if (!a.prev && a.value === 80 && un.has('J' + a.suit)) K.must[a.seat].push('J' + a.suit);       // 80 = valet
    if (a.prev && a.prev.seat === partnerOf(a.seat) && a.prev.suit === a.suit)                       // +10 par as
      K.aces[a.seat] = { n: Math.round((a.value - a.prev.value) / 10), trump: a.suit };
  }
  if (g.contract && g.beloteSaid >= 1 && g.belote !== seat && g.phase === 'playing') {
    for (const r of ['K', 'Q']) if (un.has(r + g.contract.suit)) K.must[g.belote].push(r + g.contract.suit);
  }
  for (let p = 0; p < 4; p++) K.must[p] = K.must[p].filter(c => !K.voids[p].has(suitOf(c)));
  return K;
}

// Tire au hasard une répartition des cartes cachées compatible avec ce qu'on sait
function sampleDeal(K, myHand, strict = true) {
  const others = [0, 1, 2, 3].filter(p => p !== K.seat);
  const H = [[], [], [], []]; H[K.seat] = myHand.slice();
  const pool = new Set(K.unseen), forb = [0, 1, 2, 3].map(() => new Set());
  const give = (p, c) => { H[p].push(c); pool.delete(c); };
  for (const p of others) for (const c of K.must[p]) if (pool.has(c)) give(p, c);
  if (strict) for (const p of others) {
    const A = K.aces[p]; if (!A) continue;
    const already = K.playedBy[p].filter(c => rankOf(c) === 'A' && suitOf(c) !== A.trump).length + H[p].filter(c => rankOf(c) === 'A' && suitOf(c) !== A.trump).length;
    const free = shuffle([...pool].filter(c => rankOf(c) === 'A' && suitOf(c) !== A.trump && !K.voids[p].has(suitOf(c))));
    const need = Math.max(0, A.n - already);
    free.slice(0, need).forEach(c => give(p, c));
    free.slice(need).forEach(c => forb[p].add(c));
  }
  const need = [0, 0, 0, 0];
  for (const p of others) { need[p] = K.counts[p] - H[p].length; if (need[p] < 0) return null; }
  let cards = shuffle([...pool]);
  while (cards.length) {
    let bi = -1, bc = null;
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i], cs = others.filter(p => need[p] > 0 && (!strict || (!K.voids[p].has(suitOf(c)) && !forb[p].has(c))));
      if (!bc || cs.length < bc.length) { bi = i; bc = cs; if (cs.length <= 1) break; }
    }
    if (!bc.length) return null;
    let r = Math.random() * bc.reduce((s, p) => s + need[p], 0), p = bc[0];
    for (const q of bc) { r -= need[q]; if (r <= 0) { p = q; break; } }
    H[p].push(cards[bi]); need[p]--; cards.splice(bi, 1);
  }
  return H;
}
function drawDeal(K, myHand) {
  for (let t = 0; t < 12; t++) { const H = sampleDeal(K, myHand, true); if (H) return H; }
  for (let t = 0; t < 6; t++) { const H = sampleDeal(K, myHand, false); if (H) return H; }
  return null;
}

// Donne simulée (mêmes règles que la vraie partie, sans affichage)
class Sim {
  constructor(o) { Object.assign(this, o); this.phase = 'playing'; }
  legalFor(seat) { return legalCards(this.hands[seat], this.trick, this.contract.suit, seat); }
  play(seat, card) {
    const trump = this.contract.suit;
    if (this.trick.length) {
      const led = suitOf(this.trick[0].card);
      if (suitOf(card) !== led) {
        this.voids[seat].add(led);
        const w = trickWinner(this.trick, trump);
        if (suitOf(card) !== trump && (led === trump || team(w) !== team(seat))) this.voids[seat].add(trump);
      }
    }
    this.hands[seat] = this.hands[seat].filter(c => c !== card);
    this.playedBy[seat].push(card);
    this.trick.push({ seat, card });
    if (this.trick.length < 4) { this.turn = (seat + 1) % 4; return; }
    const w = trickWinner(this.trick, trump);
    this.cardPts[team(w)] += this.trick.reduce((s, t) => s + points(t.card, trump), 0);
    this.tricks[team(w)]++;
    this.played.push(...this.trick.map(t => t.card));
    this.trick = []; this.turn = w;
    if (this.hands.every(h => !h.length)) { this.cardPts[team(w)] += 10; this.done = true; }
  }
  run() { let k = 0; while (!this.done && k++ < 40) this.play(this.turn, heurPlay(this, this.turn)); }
  beloteTeam() {
    if (this.beloteSeat === -1) return null;
    if (this.beloteSeat != null) return team(this.beloteSeat);
    const t = this.contract.suit;
    for (let p = 0; p < 4; p++) if (this.playedBy[p].includes('K' + t) && this.playedBy[p].includes('Q' + t)) return team(p);
    return null;
  }
  // Points de l'équipe qui a pris (capot = 250), belote comprise
  attPoints() {
    const att = team(this.contract.seat), bt = this.beloteTeam();
    const base = this.tricks[att] === 8 ? 250 : this.tricks[1 - att] === 8 ? 0 : this.cardPts[att];
    return base + (bt === att ? 20 : 0);
  }
  // Ce que la donne rapporte à « myTeam » moins ce qu'elle rapporte aux autres (même calcul que score())
  gain(myTeam) {
    const c = this.contract, att = team(c.seat), def = 1 - att;
    let cp = this.cardPts.slice();
    if (this.tricks[att] === 8) { cp = [0, 0]; cp[att] = 250; }
    if (this.tricks[def] === 8) { cp = [0, 0]; cp[def] = 250; }
    const bel = [0, 0], bt = this.beloteTeam(); if (bt != null) bel[bt] = 20;
    const made = c.value === 250 ? this.tricks[att] === 8 : cp[att] + bel[att] >= c.value;
    const g = [0, 0];
    if (this.scoring === 'annonces') { if (made) g[att] = c.value * c.mult; else g[def] = 160 + c.value * c.mult; }
    else if (made) { if (c.mult === 1) { g[att] = c.value + cp[att]; g[def] = cp[def]; } else g[att] = c.value * c.mult + 160; }
    else g[def] = 160 + c.value * c.mult;
    g[0] += bel[0]; g[1] += bel[1];
    return g[myTeam] - g[1 - myTeam];
  }
}
function simFrom(g, H, seat) {
  return new Sim({
    contract: g.contract, scoring: g.scoring, hands: H.map(h => h.slice()), trick: g.trick.slice(), played: (g.played || []).slice(),
    voids: g.voids.map(v => new Set(v)), cardPts: g.cardPts.slice(), tricks: g.tricks.slice(), turn: seat,
    playedBy: (g.playedBy || [[], [], [], []]).map(a => a.slice()),
    beloteSeat: g.beloteSaid >= 1 ? g.belote : g.beloteSaid === -1 ? -1 : null,
  });
}

// --- Jeu de la carte : on essaie chaque carte jouable sur les mêmes répartitions imaginées ---
function expertPlay(g, seat) {
  const legal = g.legalFor(seat);
  if (legal.length === 1) return legal[0];
  const K = knowledge(g, seat), me = team(seat);
  const N = Math.max(14, Math.min(48, Math.floor(260 / legal.length)));
  const tot = Object.fromEntries(legal.map(c => [c, 0]));
  let n = 0;
  for (let i = 0; i < N; i++) {
    const H = drawDeal(K, g.hands[seat]); if (!H) continue;
    n++;
    for (const c of legal) { const s = simFrom(g, H, seat); s.play(seat, c); s.run(); tot[c] += s.gain(me); }
  }
  const h = heurPlay(g, seat);
  if (!n) return h;
  tot[h] += n * 1.5; // à valeur égale, on garde le coup « naturel »
  return legal.reduce((b, c) => tot[c] > tot[b] ? c : b, legal[0]);
}

// --- Annonces ---
// Joue la donne entière dans plusieurs répartitions imaginées : points faits par l'équipe qui prend
function bidSims(g, seat, contract, N = 18) {
  const K = knowledge(g, seat), res = [];
  for (let i = 0; i < N; i++) {
    const H = drawDeal(K, g.hands[seat]); if (!H) continue;
    const s = new Sim({ contract: { mult: 1, ...contract }, scoring: g.scoring, hands: H, trick: [], played: [], voids: [0, 1, 2, 3].map(() => new Set()),
      cardPts: [0, 0], tricks: [0, 0], turn: (g.dealer + 1) % 4, playedBy: [[], [], [], []], beloteSeat: null });
    s.run(); res.push(s.attPoints());
  }
  return res;
}
// Plus haute annonce qu'on réussit dans au moins « p » des cas imaginés (0 = mieux vaut passer)
const TUNE = { p: 0.8, coin: 0.92, minCoin: 80, maxRaise: 160 }; // réglés par duels « duplicate »
function safeValue(res, p = TUNE.p) {
  if (!res.length) return 0;
  const frac = v => res.filter(x => x >= v).length / res.length;
  if (frac(250) >= 0.75) return 250;
  for (let v = 160; v >= 80; v -= 10) if (frac(v) >= p) return v;
  return 0;
}
function bestOwnContract(g, seat, suits = SUITS) {
  let best = { v: 0, s: null, mean: 0 };
  for (const s of suits) {
    const res = bidSims(g, seat, { seat, value: 80, suit: s });
    const v = safeValue(res), mean = res.reduce((a, b) => a + b, 0) / (res.length || 1);
    if (v > best.v || (v === best.v && mean > best.mean)) best = { v, s, mean };
  }
  return best;
}
function expertBid(g, seat) {
  const opt = g.bidOptions(seat), c = g.contract, hand = g.hands[seat];
  const PASS = { kind: 'pass' };
  const can = v => opt.values.includes(v);
  if (opt.surcoinche) {
    const res = bidSims(g, seat, c, 24);
    return res.length && res.filter(x => x >= c.value).length / res.length >= 0.82 ? { kind: 'surcoinche' } : PASS;
  }
  if (!opt.values.length) return PASS;
  const auc = g.auction || [], part = partnerOf(seat);
  const lastOf = p => [...auc].reverse().find(a => a.seat === p);
  if (!c) {
    // Ouverture : 80 seulement si on a le valet (convention), sinon il faut un vrai jeu
    const best = bestOwnContract(g, seat);
    if (!best.s || best.v < 80) return PASS;
    if (hand.includes('J' + best.s)) return { kind: 'bid', value: 80, suit: best.s };
    return best.v >= 90 && can(best.v) ? { kind: 'bid', value: best.v, suit: best.s } : PASS;
  }
  if (c.seat === part) {
    const pb = lastOf(part);
    // Le partenaire vient de répondre à MON annonce : je conclus au bon niveau
    if (pb && pb.prev && pb.prev.seat === seat) {
      const res = bidSims(g, seat, { seat, value: c.value, suit: c.suit });
      const v = safeValue(res);
      return v > c.value && can(v) ? { kind: 'bid', value: v, suit: c.suit } : PASS;
    }
    // Le partenaire a annoncé : je réponds une seule fois, +10 par as (hors atout)
    const answered = auc.some(a => a.seat === seat && a.prev && a.prev.seat === part && a.prev.suit === c.suit);
    if (answered) return PASS;
    const aces = hand.filter(x => rankOf(x) === 'A' && suitOf(x) !== c.suit).length;
    const v = Math.min(TUNE.maxRaise, c.value + 10 * aces);
    return aces && can(v) ? { kind: 'bid', value: v, suit: c.suit } : PASS;
  }
  if (team(c.seat) !== team(seat)) {
    // Contre : on coinche quand l'adversaire chute dans la grande majorité des cas imaginés
    if (opt.coinche) {
      const res = bidSims(g, seat, c, 22);
      if (c.value >= TUNE.minCoin && res.length && res.filter(x => x < c.value).length / res.length >= TUNE.coin) return { kind: 'coinche' };
    }
    // Surenchère seulement si on la réussit vraiment
    const best = bestOwnContract(g, seat, SUITS.filter(s => s !== c.suit));
    if (best.s && best.v > c.value && can(best.v)) return { kind: 'bid', value: best.v, suit: best.s };
  }
  return PASS;
}

module.exports = { TUNE, REACTIONS, THROWS, expertPlay, expertBid, heurPlay, heurBid, botBid, botPlay, Game, legalCards, trickWinner, points, SUITS, BID_VALUES };
