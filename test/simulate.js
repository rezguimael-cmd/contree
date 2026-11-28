// Simule des parties complètes entre 4 robots et vérifie les invariants.
const { Game, legalCards } = require('../game');
const assert = require('assert');

function runGame(n) {
  return new Promise((resolve, reject) => {
    let checks = 0;
    const g = new Game(() => {
      try {
        if (g.phase === 'playing' || g.phase === 'bidding') {
          const total = g.hands.reduce((s, h) => s + h.length, 0) + g.trick.length;
          const played = (g.tricks[0] + g.tricks[1]) * 4;
          assert.strictEqual(total + played, 32, 'nombre de cartes');
        }
        if (g.result && !g.checked) {
          g.checked = true; checks++;
          const r = g.result;
          if (r.capot === null) assert.strictEqual(r.cardPts[0] + r.cardPts[1], 162, 'total 162');
        }
        if (g.phase === 'handEnd') g.checked = false;
        if (g.phase === 'gameEnd') resolve({ hands: g.handNo, scores: g.scores, checks, hist: g.history });
      } catch (e) { reject(e); }
    });
    g.botDelay = 0; g.trickDelay = 0;
    for (let i = 0; i < 4; i++) g.players[i] = { pid: 'b' + i, name: 'B' + i, bot: true, online: true };
    g.hostPid = 'b0';
    g.scoring = n % 2 ? 'annonces' : 'faits';
    g.action('b0', { type: 'start' });
  });
}

// Tests unitaires des règles de pose
const T = 'H';
// Atout demandé : il faut monter
assert.deepStrictEqual(legalCards(['7H', 'JH', 'AS'], [{ seat: 1, card: '9H' }], T, 2), ['JH']);
// Pas de la couleur, adversaire maître : couper obligatoire
assert.deepStrictEqual(legalCards(['7H', 'AS'], [{ seat: 1, card: 'AC' }], T, 2), ['7H']);
// Partenaire maître : défausse libre
assert.deepStrictEqual(legalCards(['7H', 'AS'], [{ seat: 0, card: 'AC' }, { seat: 1, card: '7C' }], T, 2), ['7H', 'AS']);
// Surcoupe obligatoire si possible
assert.deepStrictEqual(legalCards(['7H', 'JH', 'AS'], [{ seat: 1, card: 'AC' }, { seat: 0, card: '8C' }, { seat: 3, card: '9H' }].slice(0, 1).concat([{ seat: 3, card: '9H' }]), T, 2), ['JH']);
// Fournir la couleur demandée
assert.deepStrictEqual(legalCards(['7C', 'JH', 'AS'], [{ seat: 1, card: 'AC' }], T, 2), ['7C']);
console.log('Règles de pose : OK');

// Belote : comptée seulement si annoncée
{
  const g = new Game(); g.trickDelay = 0;
  for (let i = 0; i < 4; i++) g.players[i] = { pid: 'p' + i, name: 'P' + i, bot: false, online: true };
  g.hostPid = 'p0'; g.deal();
  g.hands[0] = ['KH', 'QH', '7S', '8S', '9S', 'TS', 'JS', 'QS'];
  g.contract = { seat: 0, value: 80, suit: 'H', mult: 1 }; g.startPlay();
  assert.strictEqual(g.belote, 0);
  g.turn = 0; g.play(0, 'KH', false);
  assert.strictEqual(g.beloteSaid, -1, 'belote non annoncée = perdue');
  const g2 = new Game(); g2.trickDelay = 0;
  for (let i = 0; i < 4; i++) g2.players[i] = { pid: 'p' + i, name: 'P' + i, bot: false, online: true };
  g2.deal(); g2.hands[0] = ['KH', 'QH', '7S', '8S', '9S', 'TS', 'JS', 'QS'];
  g2.contract = { seat: 0, value: 80, suit: 'H', mult: 1 }; g2.startPlay(); g2.turn = 0;
  g2.play(0, 'KH', true); assert.strictEqual(g2.beloteSaid, 1);
  assert.strictEqual(g2.view('p1').beloteSeat, 0);
  assert.strictEqual(g.view('p1').beloteSeat, null);
  console.log('Belote à annoncer : OK');
  // Contre à la volée
  const g3 = new Game();
  for (let i = 0; i < 4; i++) g3.players[i] = { pid: 'p' + i, name: 'P' + i, bot: false, online: true };
  g3.hostPid = 'p0'; g3.dealer = 3; g3.deal();
  g3.action('p0', { type: 'bid', kind: 'bid', value: 90, suit: 'S' });
  assert.throws(() => g3.action('p3', { type: 'bid', kind: 'bid', value: 100, suit: 'S' }), /tour/);
  g3.action('p3', { type: 'bid', kind: 'coinche' }); // p3 coinche alors que c'est à p1 de parler
  assert.strictEqual(g3.contract.mult, 2);
  assert.ok(g3.bidOptions('p2' && 2).surcoinche, 'le partenaire du preneur peut surcoincher');
  assert.strictEqual(g3.bidOptions(1), null);
  g3.action('p2', { type: 'bid', kind: 'surcoinche' });
  assert.strictEqual(g3.contract.mult, 4); assert.strictEqual(g3.phase, 'playing');
  console.log('Contre à la volée : OK');
  // Chat et emojis
  g3.action('p1', { type: 'chat', text: '  Bien   joué <b>!</b> ' });
  assert.strictEqual(g3.chat[0].text, 'Bien joué <b>!</b>');
  assert.throws(() => g3.action('p1', { type: 'chat', text: 'spam' }), /Doucement/);
  g3.action('p2', { type: 'emote', emoji: 'tomato', to: 1 });
  assert.throws(() => { g3.lastSpeak = {}; g3.action('p2', { type: 'emote', emoji: 'tomato', to: 2 }); }, /invalide/);
  assert.throws(() => { g3.lastSpeak = {}; g3.action('p2', { type: 'emote', emoji: 'X' }); }, /invalide/);
  assert.strictEqual(g3.view('p0').emotes.length, 1);
  console.log('Chat et emojis : OK');
}

(async () => {
  for (let i = 0; i < 30; i++) {
    const r = await runGame(i);
    if (i < 4) console.log(`Partie ${i + 1} (${i % 2 ? 'annoncés' : 'faits'}): ${r.hands} donnes, score ${r.scores.join(' - ')}`);
  }
  console.log('30 parties complètes simulées sans erreur.');
})().catch(e => { console.error('ÉCHEC', e); process.exit(1); });
