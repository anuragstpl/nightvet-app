'use strict';
/* Railway Station: a long platform under a red tin roof on blue columns, a blue-and-yellow train standing at it, the
   station building with its sign and clock, travellers with suitcases, a porter in red, the chai cart on the
   platform doing a roaring trade. */
SF.tile('station', 100, -50, { rim: 18 }, function (T) {
  const H = 37;
  T.ground(function (g) {
    K.slab(g, H, { top: '#D8D2C4', cut: 'x' });
    g.fill(K.rect(-H, -H, -14, H), '#C9C2B3');                                // the trackbed, far side
    for (let y = -H + 1; y < H; y += 2.2) g.line([[-33, y, 0], [-19, y, 0]], { w: 0.5, c: '#8C7F6C', boil: false });   // sleepers
    for (const x of [-30, -22]) g.line([[x, -H, 0], [x, H, 0]], { w: 0.7, c: '#6E6A64', boil: false });
    g.fill(K.rect(-14, -H, -12.5, H), '#E9C543');                            // the platform edge
  }, { rim: true });
  // the train: four cars along the track, far to near
  for (let i = 0; i < 4; i++) {
    const y0 = -36 + i * 18.4, y1 = y0 + 17.6;
    T.obj([-31, y0, -21, y1], (g) => {
      K.box(g, -31, y0, -21, y1, 0.8, 9, { t: '#E9EEF2', l: '#2F5F9E', r: '#244C80' }, { w: 0.9 });
      g.fill([[-21, y0, 4.2], [-21, y1, 4.2], [-21, y1, 5.4], [-21, y0, 5.4]], '#E9C543');
      for (let k = 0; k < 4; k++) { const a = y0 + 1.6 + k * 4; K.win(g, 'R', -21, a, a + 2.6, 5.8, 7.8, { style: 'glass' }); }
    }, { name: 'train' + i });
  }
  // the platform roof: posts and a long red roof (people walk under it)
  T.obj([-12, -34, -2, 34], (g) => {
    const posts = []; for (let y = -32; y <= 32; y += 8) { const a = g.p(-6, y, 0), b = g.p(-6, y, 10); posts.push(a[0], a[1], b[0], b[1]); }
    g.segs2(posts, '#3F6B8F', 1.2);
    g.fill([[-12, -34, 10.5], [-2, -34, 9.5], [-2, 34, 9.5], [-12, 34, 10.5]], '#C9504A');
    g.outline([[-12, -34, 10.5], [-2, -34, 9.5], [-2, 34, 9.5], [-12, 34, 10.5]], { w: 0.8, c: '#7A2E22' });
    g.fill([[-2, -34, 9.5], [-2, 34, 9.5], [-2, 34, 8.8], [-2, -34, 8.8]], '#A8403A');
  }, { under: 8 });
  // the station building, near side
  T.obj([8, -32, 32, -14], (g) => {
    K.box(g, 8, -32, 32, -14, 0, 11, { t: '#F0E2C6', l: '#F6EBD6', r: '#E0CDA8' }, { w: 1 });
    for (let i = 0; i < 4; i++) { const a = 10 + i * 5.6; K.win(g, 'L', -14, a, a + 3, 1.5, 6.5, { style: i === 1 ? 'dark' : 'glass', arch: true }); }
    K.gable(g, 7.6, -32.4, 32.4, -13.6, 11, 4.5, 'x', '#C9504A');
    K.sign(g, 'L', -14, 11, 29, 7.2, 9.6, '#E9C543', 'STATION', { ink: '#2C271C' });
    const c = g.p(32.4, -23, 14); g.disc2(c, 4, '#FBF8F0'); g.ring2(c, 4, { w: 0.7 });
    g.segs2([c[0], c[1], c[0] + 0.3, c[1] - 2.8, c[0], c[1], c[0] + 2, c[1] + 0.6], C.ink, 0.6);
  }, { name: 'building' });
  // the chai cart on the platform and its crowd
  T.obj([-1, 4, 7, 10], (g) => K.chaiCart(g, 3, 7), { name: 'cart' });
  K.steam(T, 3.4, 7, 4.6);
  K.idle(T, K.who(81, { dir: 1, top: '#F0EDE4' }), 2.6, 1.4, { acts: ['talk', 'point', 'rest', 'talk'] });
  K.sipper(T, 82, 0, 15, { dir: 2 });
  K.sipper(T, 83, 6.6, 15.6, { dir: 3 });
  K.sipper(T, 84, 10.5, 12, { dir: 1, acts: ['drink', 'phone', 'drink', 'look'] });
  // travellers, a porter with a trunk on his head, suitcases
  for (const [x, y, c] of [[-8, -22, '#7A4B8F'], [-9, 22, '#C9584B'], [14, 22, '#3F5F8F']]) T.obj([x, y], (g) => K.box(g, x - 1, y - 0.6, x + 1, y + 0.6, 0, 2.4, K.tones(c), { w: 0.5 }), { on: true });
  K.idle(T, K.who(85, { dir: 0 }), -7, -19, { acts: ['phone', 'look', 'rest', 'phone'] });
  K.idle(T, K.who(86, { dir: 1 }), -7.6, 25, { acts: ['look', 'wave', 'look', 'rest'] });
  K.walker(T, K.who(87, { top: '#C9504A' }), [[-9, -30], [-9, 30]], 1.4);
  K.walker(T, K.who(88), [[-4, 32], [-4, -30]], 2.0, { phase: 0.5 });
  K.walker(T, K.who(89), [[34, 30], [10, 30], [10, -8], [34, -8]], 1.8);
  for (const [x, y] of [[20, 0], [20, 26]]) T.obj([x, y], (g) => K.bench(g, x, y, { face: 'L', L: 3 }), { on: true });
  K.sipper(T, 90, 20, 1.5, { sit: true, dir: 1 });
});
