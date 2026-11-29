// Les robots Expert (sièges 0 et 2) contre les robots Normaux (1 et 3), sur de nombreuses parties.
const { Game } = require('../game');
function play(scoring, a, b) {
  return new Promise((resolve, reject) => {
    const g = new Game(() => { if (g.phase === 'gameEnd' && !g.done) { g.done = 1; clearTimeout(to); resolve(g.winner); } });
    g.botDelay = 0; g.trickDelay = 0; g.scoring = scoring; g.target = +(process.env.T || 1000);
    for (let i = 0; i < 4; i++) g.players[i] = { pid: 'b' + i, name: 'B' + i, bot: true, online: true, level: i % 2 ? b : a };
    g.hostPid = 'b0';
    const to = setTimeout(() => reject(new Error('partie bloquée')), 20000);
    const orig = console.error; console.error = (...x) => { orig(...x); reject(new Error('erreur robot')); };
    g.action('b0', { type: 'start' });
  });
}
(async () => {
  for (const [a, b] of (process.env.P ? [process.env.P.split(',')] : [['expert', 'normal'], ['normal', 'facile']])) {
    let w = 0; const N = +(process.env.N || 60);
    for (let i = 0; i < N; i++) if ((await play(i % 2 ? 'annonces' : 'faits', a, b)) === 0) w++;
    console.log(`${a} contre ${b} : ${w}/${N} parties gagnées par ${a}`);
  }
})().catch(e => { console.error('ÉCHEC', e.message); process.exit(1); });
