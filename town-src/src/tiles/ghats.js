'use strict';
/* River Ghats: broad stone steps going down to the river, wooden boats pulled in at the water and one being rowed,
   a small temple with an orange flag, big straw umbrellas over the steps where priests sit, pilgrims bathing at the
   edge, the chai cart at the top of the steps catching the sunrise crowd. The river runs along the far side. */
SF.tile('ghats', -100, 50, { rim: 38 }, function (T) {
  const H = 37, STEP = { t: '#E3D3B2', l: '#D6C49F', r: '#C4B08A' };
  T.ground(function (g) {
    K.slab(g, H, { top: '#E3D3B2', cut: 'y' });
    // the river: the far third of the tile, below the street level
    const w = K.rect(-H, -H, -12, H, -1.4);
    g.fill(w, C.water); g.water(w, { dens: 0.9 });
    g.line([[-12, -H, 0], [-12, H, 0]], { w: 0.8, c: '#8C7F6C', boil: false });
  }, { rim: true });
  // the steps: bands going down towards the water (far to near = deepest last is wrong: draw the lowest first)
  T.ground(function (g) {
    for (let i = 0; i < 5; i++) {
      const x0 = -12 + i * 2.4, z = -1.4 + i * 0.28;
      g.fill(K.rect(x0, -H, x0 + 2.4, H, z + 0.28), STEP.t);
      g.line([[x0, -H, z + 0.28], [x0, H, z + 0.28]], { w: 0.5, c: '#A8987A', boil: false });
    }
  });
  // boats: two pulled in, one rowed up and down the river
  for (const [y, c] of [[-24, '#8A3B2E'], [-10, '#2F6F62']]) T.obj([-20, y - 3, -13, y + 3], (g) => g.at(-16.5, y, -1.4, (g2) => K.boat(g2, Math.PI / 2, { kind: 'row', L: 4.4, W: 1.6, hull: c, rower: false })), { on: true });
  T.actor({ grow: false, sample: 0.25, period: 40,
    at(t) { const u = (t / 40) % 1, s = u < 0.5 ? u * 2 : 2 - u * 2, y = -30 + s * 60, f = Math.floor((t * 1.4 % 1) * 6); return { x: -26, y, z: -1.4, key: (u < 0.5 ? 'a' : 'b') + f, ang: u < 0.5 ? Math.PI / 2 : -Math.PI / 2, ph: f / 6, ext: [2, 5] }; },
    draw(g, st) { K.boat(g, st.ang, { kind: 'row', L: 4.6, W: 1.7, hull: '#C9504A', rower: K.who(121, { top: '#F0EDE4' }), ph: st.ph }); } });
  // the temple, near-right corner of the steps
  T.obj([16, -34, 30, -20], (g) => {
    K.box(g, 16, -34, 30, -20, 0, 9, { t: '#F4E8D2', l: '#F6EEDC', r: '#E2D2B4' }, { w: 0.9 });
    K.win(g, 'L', -20, 20.5, 25.5, 0, 6, { style: 'dark', arch: true });
    K.cone(g, 23, -27, 6.6, 9, 11, '#E8A35A', { w: 0.9 });
    K.pole(g, 23, -27, 23);
  }, { name: 'temple' });
  T.actor({ grow: false, sample: 5, at(t) { const f = Math.floor((t * 1.2 % 1) * 8); return { x: 23, y: -27, z: 22, key: f, ph: f / 8 }; },
    draw(g, st) { const o = g.p(0, 0, 0), pts = []; for (let i = 0; i <= 6; i++) { const u = i / 6; pts.push([o[0] + u * 11, o[1] + Math.sin(st.ph * TAU + u * 4) * 1.2 * u + u * 3]); } pts.push([o[0], o[1] + 5]); g.fill2(pts, '#F2701E'); g.outline2(pts, { w: 0.45, c: '#A8400E', boil: false }); } });
  // straw umbrellas with a priest under each
  for (const [x, y, s] of [[-2, -14, 131], [-2, 8, 132], [-3, 26, 133]]) {
    K.idle(T, K.who(s, { dir: 1, top: '#F2A23A', sit: true }), x + 1.5, y + 1.5, { acts: ['pray', 'talk', 'rest', 'pray'] });
    T.obj([x, y], (g) => { K.pole(g, x, y, 8.5); K.cone(g, x, y, 6.5, 7.4, 2.6, '#E3C46A', { w: 0.8 }); }, { on: true });
  }
  // bathers at the water's edge, pilgrims on the steps
  K.idle(T, K.who(134, { dir: 2, top: '#F0EDE4' }), -11.5, -4, { acts: ['pray', 'pray', 'look'] });
  K.idle(T, K.who(135, { dir: 3, dress: '#D46A3A' }), -11, 16, { acts: ['pray', 'look', 'wave'] });
  K.walker(T, K.who(136), [[8, -30], [8, 32]], 1.3);
  K.walker(T, K.who(137, { dress: '#8E79C0' }), [[12, 32], [12, -14]], 1.5, { phase: 0.5 });
  // the chai cart at the top of the steps
  T.obj([20, 4, 28, 10], (g) => K.chaiCart(g, 24, 7), { name: 'cart' });
  K.steam(T, 24.4, 7, 4.6);
  K.idle(T, K.who(138, { dir: 1, top: '#F0EDE4' }), 23.6, 1.4, { acts: ['talk', 'rest', 'point'] });
  K.sipper(T, 139, 21, 15, { dir: 2 });
  K.sipper(T, 140, 27.4, 15.2, { dir: 3, who: { cap: '#3F5F8F' } });
  K.pigeons(T, 18, 26, 5, { seed: 9 });
});
