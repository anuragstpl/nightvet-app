'use strict';
/* Neem Tree Lane: where the stall starts. A row of small painted houses with balconies along the far side, a huge
   neem tree on a round platform where old men sit, the chai cart under the tree's shade, an auto parked by the
   wall, kids playing, a woman sweeping her step, people with glasses of chai. */
SF.tile('lane', 100, 50, { rim: 0 }, function (T) {
  const H = 37;
  T.ground(function (g) {
    K.slab(g, H, { top: '#E9DCC0', cut: 'xy' });
    g.scuff(K.rect(-H, -H, H, H), { dir: -0.9, len: 1.8, c: '#F4ECDA', dens: 0.4, w: 0.6, spread: 1.2 });
    g.fill(K.arc(-12, 4, 0, 9.5, 0, TAU, 32), '#DCCCAA');
  }, { rim: true });
  // the houses along the far side, back to front by x
  const row = [[-35, -19, 6.5], [-18.5, -3, 8], [-2.5, 13, 6.5], [13.5, 26, 7.5], [26.5, 35, 6]];
  row.forEach(([a, b, h], i) => T.obj([a, -35, b, -24], (g) => K.house(g, a, -35, b, -24, h + 4, i, { balcony: i % 2 === 1, sign: i === 3 ? '#2F6F62' : null }), { name: 'house' + i }));
  // the neem tree on its platform; two old men on the platform edge
  T.obj([-21, -5, -3, 13], (g) => {
    K.cyl(g, -12, 4, 8.5, 0, 1.3, { t: '#E6DCC6', l: '#EFE7D6', r: '#D6C8AC' }, { w: 0.8, n: 28 });
    K.tree(g, -12, 4, { r: 11, h: 9, z: 1.3 });
  }, { name: 'neem' });
  K.sipper(T, 41, -5.4, 10.6, { sit: true, dir: 0, who: { hair: '#8E8A84', glasses: true } });
  K.sipper(T, 42, -14.5, 12.9, { sit: true, dir: 1, who: { hair: '#8E8A84', beard: true } });
  // the chai cart, steam over the pan; the chaiwala behind it
  K.idle(T, K.who(43, { dir: 1, top: '#F0EDE4' }), 13.6, 3.4, { acts: ['talk', 'rest', 'point', 'wave', 'talk'] });
  T.obj([10, 6, 18, 12], (g) => K.chaiCart(g, 14, 9), { name: 'cart' });
  K.steam(T, 14.4, 9, 4.6);
  K.sipper(T, 44, 11, 17, { dir: 2 });
  K.sipper(T, 45, 17.5, 17.6, { dir: 3, acts: ['drink', 'talk', 'laugh', 'drink'] });
  T.obj([22, 13], (g) => K.bench(g, 22, 13, { face: 'L', L: 3 }), { on: true });
  K.sipper(T, 46, 22.4, 14.6, { sit: true, dir: 1 });
  // an auto parked by the wall
  T.obj([22, -20, 30, -16], (g) => g.at(26, -18, 0, (g2) => K.auto(g2, 0)), { on: true });
  // the lane's life: a woman sweeping, kids chasing, a dog, walkers
  K.idle(T, K.who(47, { dir: 1, dress: '#D98AA4' }), -26, -20, { acts: ['sweep', 'sweep', 'look', 'sweep'] });
  K.chase(T, [K.who(48, { k: 0.75 }), K.who(49, { k: 0.72 })], [[-30, 22], [-6, 30], [-30, 30]], 3.2);
  K.dogWalk(T, K.who(50), [[34, -10], [34, 30]], 1.1, '#C98A4A');
  K.walker(T, K.who(51), [[-33, -14], [33, -14]], 1.8);
  for (const [x, y] of [[-33, 30], [30, -8]]) T.obj([x, y], (g) => K.lamp(g, x, y, { n: 1 }), { on: true });
});
