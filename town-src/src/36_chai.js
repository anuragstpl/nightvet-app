'use strict';
/* Shared pieces for the chai town: the player's chai cart (a wooden cart under a striped canopy, a brass pan with
   steam), a row of small painted houses, and a person holding a glass of chai. */
const CH = {
  cart: { t: '#C98A4E', l: '#B9773E', r: '#A06432' },
  trim: '#2F6F62', canopyA: '#D9533A', canopyB: '#F4E9D4', brass: '#C98B3A', glass: '#E9D2A8',
  houses: [['#F0B7A4', '#D9907C'], ['#A8D3C4', '#7FB3A2'], ['#F2D27A', '#D9B456'], ['#B9C8E8', '#8FA3CF'], ['#E8C4E0', '#C79BC0'], ['#F4E1C1', '#D9C29A']],
};
/* the chai cart, centred on (x, y), its counter facing +y (the lower left); `steam` draws a wisp over the pan */
K.chaiCart = function (g, x, y, o) {
  o = o || {};
  g.at(x, y, 0, (g2) => {
    // two big wheels at the far side
    for (const wx of [-3.2, 3.2]) { const c = g2.p(wx, -1.9, 1.5); g2.disc2(c, 5.2, '#3A2F28'); g2.ring2(c, 5.2, { w: 0.6 }); g2.disc2(c, 1.6, '#C9A53A'); }
    K.box(g2, -3.6, -1.8, 3.6, 1.8, 0.9, 3.4, CH.cart, { w: 0.8 });
    K.box(g2, -3.7, -1.9, 3.7, 1.9, 3.4, 3.7, { t: '#EFE3C8', l: '#E6D7B6', r: '#D6C49E' }, { w: 0.6 });
    g2.fill([[-3.6, 1.8, 1.6], [3.6, 1.8, 1.6], [3.6, 1.8, 2.1], [-3.6, 1.8, 2.1]], CH.trim);
    // the pan and the glasses on the counter
    K.cyl(g2, 0.4, 0, 0.9, 3.7, 4.5, { t: '#8A5A2E', l: CH.brass, r: shade(CH.brass, 0.15) }, { w: 0.55, n: 14 });
    for (let i = 0; i < 4; i++) K.cyl(g2, 2.2 + (i % 2) * 0.6, -0.8 + Math.floor(i / 2) * 0.9, 0.25, 3.7, 4.4, { t: '#B9814C', l: '#E6EFEE', r: '#CFDCDB' }, { w: 0.3, n: 8 });
    // posts and the striped canopy
    const posts = []; for (const [px, py] of [[-3.6, -1.8], [3.6, -1.8], [-3.6, 1.8], [3.6, 1.8]]) { const a = g2.p(px, py, 3.7), b = g2.p(px, py, 8.2); posts.push(a[0], a[1], b[0], b[1]); }
    g2.segs2(posts, '#4A3F36', 0.55);
    const n = 6;
    for (let i = 0; i < n; i++) {
      const x0 = -4.4 + 8.8 * i / n, x1 = -4.4 + 8.8 * (i + 1) / n;
      g2.fill([[x0, -2.6, 8.9], [x1, -2.6, 8.9], [x1, 2.9, 7.9], [x0, 2.9, 7.9]], i % 2 ? CH.canopyB : CH.canopyA);
    }
    g2.outline([[-4.4, -2.6, 8.9], [4.4, -2.6, 8.9], [4.4, 2.9, 7.9], [-4.4, 2.9, 7.9]], { w: 0.7, c: '#7A2E22', boil: false });
    g2.fill([[-4.4, 2.9, 7.9], [4.4, 2.9, 7.9], [4.4, 2.9, 7.2], [-4.4, 2.9, 7.2]], shade(CH.canopyA, 0.1));
    K.sign(g2, 'L', 2.95, -2.6, 2.6, 7.25, 7.85, '#2F6F62', 'CHAI', { ink: '#FBF3DF' });
  });
};
/* a steam wisp over a pan at (x, y, z): an actor so it can drift */
K.steam = function (T, x, y, z) {
  T.actor({ grow: false, sample: 5, at(t) { const f = Math.floor((t * 0.9 % 1) * 8); return { x, y, z, key: f, ph: f / 8 }; },
    draw(g, st) {
      for (let k = 0; k < 3; k++) {
        const pts = []; const o = g.p(0, 0, 0);
        for (let j = 0; j <= 6; j++) { const u = j / 6; pts.push([o[0] + Math.sin((st.ph + u + k * 0.33) * TAU) * 1.6 + (k - 1) * 1.4, o[1] - u * 12 - k * 1.5]); }
        g.line2(pts, { w: 0.45, c: '#FFFFFF', boil: false, ext: 0, taper: 0.6 });
      }
    } });
};
/* a little two-storey house with its door on the face that looks at +y */
K.house = function (g, x0, y0, x1, y1, h, k, o) {
  o = o || {}; const [c, d] = CH.houses[k % CH.houses.length];
  K.box(g, x0, y0, x1, y1, 0, h, { t: shade(c, -0.25), l: c, r: d }, { w: 0.9 });
  K.box(g, x0 - 0.3, y0 - 0.3, x1 + 0.3, y1 + 0.3, h, h + 0.8, { t: '#F4EEE2', l: '#EFE7D6', r: '#D9CDB6' }, { w: 0.6 });   // the parapet
  const w = x1 - x0, door = x0 + w * 0.5;
  K.win(g, 'L', y1, door - 1.2, door + 1.2, 0, 4.6, { style: 'dark' });
  for (const a of [x0 + w * 0.18, x1 - w * 0.18 - 2]) K.win(g, 'L', y1, a, a + 2, h * 0.62, h * 0.62 + 2.6, { style: 'navy' });
  K.win(g, 'R', x1, y0 + (y1 - y0) * 0.3, y0 + (y1 - y0) * 0.3 + 2, h * 0.62, h * 0.62 + 2.6, { style: 'navy' });
  if (o.balcony) {
    K.box(g, door - 2.6, y1, door + 2.6, y1 + 1.6, h * 0.52, h * 0.52 + 0.4, { t: '#E9E2D3', l: '#DED5C2', r: '#CFC3AC' }, { w: 0.5 });
    const rail = []; for (let a = door - 2.4; a <= door + 2.5; a += 0.8) { const p = g.p(a, y1 + 1.6, h * 0.52 + 0.4), q = g.p(a, y1 + 1.6, h * 0.52 + 1.9); rail.push(p[0], p[1], q[0], q[1]); }
    g.segs2(rail, '#2F6F62', 0.4);
    g.line([[door - 2.6, y1 + 1.6, h * 0.52 + 1.9], [door + 2.6, y1 + 1.6, h * 0.52 + 1.9]], { w: 0.5, c: '#2F6F62', boil: false });
  }
  if (o.sign) K.awning(g, 'L', y1, x0 + 0.4, x1 - 0.4, 4.9, 1.6, o.sign, { stripe: '#F6F1E6' });
};
/* someone with a glass of chai: an idle person who drinks */
K.sipper = function (T, seed, x, y, o) {
  o = o || {};
  return K.idle(T, K.who(seed, Object.assign({ dir: o.dir == null ? 1 : o.dir, cup: CH.glass, sit: o.sit }, o.who || {})), x, y, { z: o.z, acts: o.acts || ['drink', 'look', 'talk', 'drink', 'laugh'] });
};
/* an auto-rickshaw: a green tub on three wheels, open sides, a yellow canvas hood; heading ang (0 = +x) */
K.auto = function (g, ang, o) {
  o = o || {}; const col = o.col || '#2F8F4E', hood = o.hood || '#E9C543', L = 2.7, Wd = 1.5;
  const sh = K.rbox(g, 0, 0, L, Wd, ang, 0, 0.01, col, { line: false, nt: true }); K.shadow(g, sh);
  K.wheels(g, sh, [-L * 0.55, L * 0.7], 0.8, 'far');
  K.rbox(g, 0, 0, L, Wd, ang, 0.7, 2.3, K.tones(col), { w: 0.7 });
  K.wheels(g, sh, [-L * 0.55, L * 0.7], 0.8, 'near', { arch: shade(col, 0.5) });
  const ca = Math.cos(ang), sa = Math.sin(ang), top = K.rbox(g, -0.25 * ca, -0.25 * sa, L * 0.85, Wd, ang, 2.3, 2.31, col, { line: false, nt: true });
  const posts = []; for (const [u, v] of [[-0.95, -0.95], [-0.95, 0.95], [0.85, -0.95], [0.85, 0.95]]) { const a = g.p(...top.pt(u * L * 0.85, v * Wd, 2.3)), b = g.p(...top.pt(u * L * 0.85, v * Wd, 4.6)); posts.push(a[0], a[1], b[0], b[1]); }
  g.segs2(posts, '#2A2622', 0.5);
  K.rbox(g, -0.25 * ca, -0.25 * sa, L * 0.85, Wd * 1.04, ang, 4.6, 5.3, K.tones(hood), { w: 0.7 });
};
