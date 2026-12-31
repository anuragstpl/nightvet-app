'use strict';
/* College Gate: a red-brick wall with a tall gate arch, the college hall beyond it with its rows of windows, a lawn,
   students in a hurry with bags, a rack of bicycles, a chai cart by the gate where they gather between lectures. */
SF.tile('college', 0, 50, { rim: 10 }, function (T) {
  const H = 37, BRICK = { t: '#C8806A', l: '#B5624B', r: '#96503E' }, STONE = { t: '#EFE8DA', l: '#F4EEE2', r: '#DDD2BE' };
  T.ground(function (g) {
    K.slab(g, H, { top: C.pave, cut: 'y' });
    K.lawn(g, -35, -35, 35, -16);
    g.fill(K.rect(-5, -16, 5, H), '#E2DACA');
  }, { rim: true });
  // the hall, far back
  T.obj([-30, -35, 30, -24], (g) => {
    K.box(g, -30, -35, 30, -24, 0, 15, { t: '#E8C98E', l: '#F0D7A4', r: '#D9B677' }, { w: 1 });
    for (let i = 0; i < 9; i++) { const a = -27.5 + i * 6.2; for (const z of [2.5, 8.5]) K.win(g, 'L', -24, a, a + 3, z, z + 4, { style: 'glass', arch: z > 5 }); }
    K.hip(g, -30.5, -35.5, 30.5, -23.5, 15, 5, '#B5624B');
    K.sign(g, 'L', -24, -9, 9, 12, 14.4, '#7A2E22', 'COLLEGE', { ink: '#FBF3DF' });
  }, { name: 'hall' });
  // the brick wall with the gate in the middle (split so people pass in front of each piece)
  T.obj([-35, -16, -7, -14], (g) => { K.box(g, -35, -16, -7, -14, 0, 4.5, BRICK, { w: 0.8 }); K.box(g, -35.3, -16.3, -6.7, -13.7, 4.5, 5.1, STONE, { w: 0.5 }); });
  T.obj([7, -16, 35, -14], (g) => { K.box(g, 7, -16, 35, -14, 0, 4.5, BRICK, { w: 0.8 }); K.box(g, 6.7, -16.3, 35.3, -13.7, 4.5, 5.1, STONE, { w: 0.5 }); });
  T.obj([-9, -17, 9, -13], (g) => {
    K.box(g, -9, -17, -6, -13, 0, 11, STONE, { w: 0.8 }); K.box(g, 6, -17, 9, -13, 0, 11, STONE, { w: 0.8 });
    K.box(g, -9.5, -17.5, 9.5, -12.5, 11, 13, BRICK, { w: 0.8 });
  }, { name: 'gate' });
  for (const [x, y] of [[-26, -24], [24, -22], [-18, -20]]) T.obj([x, y], (g) => K.tree(g, x, y, { r: 4.6, h: 5 }), { on: true });
  // bicycles in a rack
  T.obj([14, 0, 26, 3], (g) => { for (let i = 0; i < 4; i++) g.at(15 + i * 3, 1.5, 0, (g2) => K.bike(g2, Math.PI / 2, { col: ['#C9584B', '#5F8FC9', '#E6C24F', '#5FA58F'][i], seed: i })); });
  // the chai cart by the gate and the students round it
  T.obj([-23, -4, -15, 2], (g) => K.chaiCart(g, -19, -1), { name: 'cart' });
  K.steam(T, -18.6, -1, 4.6);
  K.idle(T, K.who(61, { dir: 1, top: '#F0EDE4' }), -19.4, -6.4, { acts: ['talk', 'rest', 'point', 'talk'] });
  K.group(T, [{ who: K.who(62, { dir: 0, cup: CH.glass }), x: -24, y: 7 }, { who: K.who(63, { dir: 2, cup: CH.glass }), x: -20.5, y: 7.6 }, { who: K.who(64, { dir: 3 }), x: -16.4, y: 6.4 }]);
  K.sipper(T, 65, -11, 10, { dir: 1, acts: ['drink', 'read', 'drink', 'look'] });
  K.walker(T, K.who(66), [[0, 34], [0, -12]], 2.4);
  K.walker(T, K.who(67), [[2, -12], [2, 34]], 2.2, { phase: 0.3 });
  K.walker(T, K.who(68), [[30, 10], [-30, 26]], 1.6, { phase: 0.6 });
  K.idle(T, K.who(69, { dir: 0, sit: true }), 28, -26, { acts: ['read', 'rest', 'look', 'read'] });
  K.toss(T, K.who(70), K.who(71), 12, 22, 24, 30, {});
});
