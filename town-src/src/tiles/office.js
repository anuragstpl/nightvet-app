'use strict';
/* Tech Park: glass towers with bands of white, a clipped lawn with palms, a sign on a low wall, office people on their
   phones and laptops, scooters parked in a row, the chai cart by the gate where they come for something strong. */
SF.tile('office', -100, -50, { rim: 46 }, function (T) {
  const H = 37, GLASS = { t: '#CFE0EA', l: '#9DC2DA', r: '#7FA7C6' };
  T.ground(function (g) {
    K.slab(g, H, { top: '#E2E4E2' });
    K.lawn(g, -10, -4, 34, 22);
    g.fill(K.rect(-H, 24, H, 30), '#D2D5D3');
  }, { rim: true });
  const tower = (x0, y0, x1, y1, h, name) => T.obj([x0, y0, x1, y1], (g) => {
    K.box(g, x0, y0, x1, y1, 0, h, GLASS, { w: 1 });
    for (let z = 4; z < h; z += 4) {
      g.fill([[x0, y1, z], [x1, y1, z], [x1, y1, z + 0.6], [x0, y1, z + 0.6]], '#F2F5F7');
      g.fill([[x1, y0, z], [x1, y1, z], [x1, y1, z + 0.6], [x1, y0, z + 0.6]], '#DDE4EA');
    }
    for (let a = x0 + 3; a < x1; a += 3) g.fine([[a, y1, 0], [a, y1, h]], { w: 0.3, c: '#6F95B4' });
    K.rooftop(g, x0, y0, x1, y1, h, { seed: x0 | 0 });
  }, { name });
  tower(-35, -35, -15, -18, 34, 'tower0');
  tower(-8, -35, 12, -22, 26, 'tower1');
  tower(18, -35, 34, -16, 20, 'tower2');
  T.obj([-34, -10, -20, -2], (g) => {
    K.box(g, -34, -10, -20, -2, 0, 2.2, { t: '#4A5560', l: '#3B4652', r: '#2F3842' }, { w: 0.8 });
    K.text(g, 'L', -2, -32.6, 0.5, 1.3, 'TECH PARK', '#FBF3DF', {});
  }, { name: 'sign' });
  for (const [x, y] of [[-4, 2], [30, 0], [14, 20], [-6, 18]]) T.obj([x, y], (g) => K.palm(g, x, y, { h: 9, r: 4 }), { on: true });
  // scooters in a row along the near edge
  T.obj([-30, 26, -8, 29], (g) => { for (let i = 0; i < 5; i++) g.at(-28 + i * 4.4, 27.5, 0, (g2) => K.bike(g2, Math.PI / 2, { col: ['#F0EDE4', '#C9584B', '#3F5F8F', '#E6C24F', '#5FA58F'][i], seed: 20 + i })); });
  // the chai cart by the gate
  T.obj([-24, 4, -16, 10], (g) => K.chaiCart(g, -20, 7), { name: 'cart' });
  K.steam(T, -19.6, 7, 4.6);
  K.idle(T, K.who(151, { dir: 1, top: '#F0EDE4' }), -20.4, 1.4, { acts: ['talk', 'rest', 'point'] });
  K.sipper(T, 152, -24, 15, { dir: 2, who: { top: '#3B3F47', jacket: '#F0EDE4', tie: '#7A2E2A' } });
  K.sipper(T, 153, -17, 15.4, { dir: 3, acts: ['drink', 'phone', 'drink', 'scroll'] });
  K.idle(T, K.who(154, { dir: 0, sit: true }), 8, 12, { acts: ['scroll', 'rest', 'drink', 'phone'] });
  K.idle(T, K.who(155, { dir: 1, sit: true }), 11, 12.6, { acts: ['talk', 'laugh', 'drink'] });
  K.walker(T, K.who(156, { top: '#3B3F47', jacket: '#F0EDE4' }), [[-33, 25], [34, 25]], 2.2);
  K.walker(T, K.who(157), [[34, -12], [-12, -12]], 1.8, { phase: 0.5 });
  K.walker(T, K.who(158, { dress: '#5F8FC9' }), [[-12, -12], [-12, 30]], 1.6, { phase: 0.2 });
});
