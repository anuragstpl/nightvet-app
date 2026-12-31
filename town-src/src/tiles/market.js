'use strict';
/* Old Market: two rows of narrow shops under striped awnings (cloth, spices, brass), fruit and vegetable stalls in the
   lane between them, lanterns strung across, shoppers bargaining, a cloth merchant at his door, the chai cart where
   the shopkeepers drink theirs. */
SF.tile('market', 0, -50, { rim: 28 }, function (T) {
  const H = 37;
  T.ground(function (g) {
    K.slab(g, H, { top: '#E4D3B4' });
    g.scuff(K.rect(-H, -H, H, H), { dir: -0.9, len: 1.4, c: '#F1E5CC', dens: 0.5, w: 0.6, spread: 1.4 });
  }, { rim: true });
  const AW = ['#3F8F6B', '#D46A3A', '#5F8FC9', '#C9504A', '#E6C24F', '#8E79C0'];
  // the far row of shops, door faces +y
  for (let i = 0; i < 6; i++) {
    const a = -35 + i * 11.8, b = a + 11.2, k = i;
    T.obj([a, -35, b, -22], (g) => {
      K.house(g, a, -35, b, -22, 11 + (i % 2) * 2.5, k + 2);
      K.awning(g, 'L', -22, a + 0.4, b - 0.4, 4.6, 2.2, AW[i], { stripe: '#F6F1E6' });
    }, { name: 'shop' + i });
  }
  // the near-left row, doors face +x
  for (let i = 0; i < 3; i++) {
    const a = -12 + i * 14, b = a + 13;
    T.obj([-35, a, -24, b], (g) => {
      K.box(g, -35, a, -24, b, 0, 10, { t: '#EFD6B0', l: '#F4E2C4', r: '#DCC199' }, { w: 0.9 });
      K.win(g, 'R', -24, a + 3, b - 3, 0, 4.6, { style: 'dark' });
      K.win(g, 'R', -24, a + 3, b - 3, 6, 8.4, { style: 'navy' });
      K.awning(g, 'R', -24, a + 0.4, b - 0.4, 4.6, 2.2, AW[(i + 3) % 6], { stripe: '#F6F1E6' });
    }, { name: 'row' + i });
  }
  // stalls of fruit and vegetables in the lane
  const fruit = (cols) => (g2, D, L) => { for (let i = 0; i < 8; i++) { const p = g2.p(-D * 0.5 + (i % 2) * D, -L * 0.75 + Math.floor(i / 2) * L * 0.5, 2.9); g2.disc2(p, 1.05, cols[i % cols.length]); g2.ring2(p, 1.05, { w: 0.3 }); } };
  T.obj([-8, -12, -4, -4], (g) => K.stall(g, -6, -8, { face: 'L', a: '#D46A3A', goods: fruit(['#E08A3C', '#E9C543', '#C9584B']) }), { on: true });
  T.obj([10, -12, 14, -4], (g) => K.stall(g, 12, -8, { face: 'L', a: '#3F8F6B', goods: fruit(['#8FBF73', '#6FAE6A', '#E9C543']) }), { on: true });
  T.obj([22, 6, 32, 12], (g) => K.chaiCart(g, 27, 9), { name: 'cart' });
  K.steam(T, 27.4, 9, 4.6);
  K.idle(T, K.who(101, { dir: 1, top: '#F0EDE4' }), 26.6, 3.4, { acts: ['talk', 'rest', 'point', 'talk'] });
  K.sipper(T, 102, 24, 16, { dir: 2 });
  K.sipper(T, 103, 30.5, 16.4, { dir: 3 });
  // lanterns strung across the lane
  T.obj([-30, -20, 30, -18], (g) => {
    const pts = []; for (let i = 0; i <= 20; i++) { const x = -30 + i * 3, z = 9 - Math.sin(Math.PI * i / 20) * 2.2; pts.push([x, -19, z]); }
    g.line(pts, { w: 0.4, c: '#5A4A3C', boil: false });
    for (let i = 1; i < 20; i += 2) { const p = g.p(pts[i][0], -19, pts[i][2] - 0.8); g.disc2(p, 1.6, ['#E24B3B', '#E9C543', '#E08A3C'][i % 3]); g.ring2(p, 1.6, { w: 0.35 }); }
  }, { noHide: true });
  // shopkeepers and shoppers
  K.idle(T, K.who(104, { dir: 1, top: '#F0EDE4', glasses: true }), -6, -3, { acts: ['talk', 'point', 'rest', 'talk'] });
  K.idle(T, K.who(105, { dir: 2, dress: '#D98AA4' }), -5, 2, { acts: ['point', 'talk', 'look', 'point'] });
  K.idle(T, K.who(106, { dir: 1 }), 12, -3, { acts: ['talk', 'rest', 'look'] });
  K.group(T, [{ who: K.who(107, { dir: 0 }), x: 4, y: 12 }, { who: K.who(108, { dir: 2 }), x: 7.6, y: 12.4 }]);
  K.walker(T, K.who(109), [[-20, 30], [-20, -16], [20, -16], [20, 30]], 1.6);
  K.walker(T, K.who(110, { dress: '#E6C24F' }), [[34, -14], [-16, -14]], 1.4, { phase: 0.4 });
  K.walker(T, K.who(111), [[-16, 24], [34, 24]], 1.9, { phase: 0.7 });
  K.pigeons(T, 8, 26, 4, { seed: 5 });
});
