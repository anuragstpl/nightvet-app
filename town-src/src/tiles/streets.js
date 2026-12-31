'use strict';
/* The roads of the town: two lanes running into the distance between the columns of places, and the main road
   across the middle. Autos and a bus run a timetable on the main road; bicycles on the lanes. */
SF.tile('streets', 0, 0, { order: -99 }, function (T) {
  const LIP = 1.1, VX = [-50, 50], HW = 13, YE = 87, XE = 137;
  T.ground(function (g) {
    for (const vx of VX) g.fill(K.rect(vx - HW, -YE, vx + HW, YE), C.street);
    g.fill(K.rect(-XE, -HW, XE, HW), C.street);
    // the cut edges where the map ends at the front
    for (const vx of VX) {
      g.fill([[vx - HW, YE, -LIP], [vx + HW, YE, -LIP], [vx + HW, YE, 0], [vx - HW, YE, 0]], C.slab);
      g.line([[vx - HW, YE, 0], [vx - HW, YE, -LIP], [vx + HW, YE, -LIP], [vx + HW, YE, 0]], { w: 0.9 });
    }
    g.fill([[XE, -HW, -LIP], [XE, HW, -LIP], [XE, HW, 0], [XE, -HW, 0]], C.slabD);
    g.line([[XE, -HW, 0], [XE, -HW, -LIP], [XE, HW, -LIP], [XE, HW, 0]], { w: 0.9 });
    g.scuff2(g.P(K.rect(-XE, -HW, XE, HW)), { dir: Math.atan2(AY, AX), len: 8, c: '#E7E2D6', dens: 0.4, w: 0.55, spread: 0.05 });
    for (let x = -XE + 4; x < XE - 4; x += 9) if (Math.abs(Math.abs(x) - 50) > 16) g.line([[x, 0, 0], [x + 4.2, 0, 0]], { c: C.dash, w: 1.1, boil: false, ext: 0.3 });
    for (const vx of VX) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const y = s * 15, x = vx - 10 + i * 3.6; g.fill(K.rect(x, y - 1.2, x + 1.8, y + 1.2), C.streetMark); }
  });
  // autos and a bus on the main road: periodic, one lane each way (traffic keeps left here)
  const L = 2 * XE + 16, lane = (x0, dirn, col, ph, V, kind) => {
    const P = L / V;
    T.actor({ cast: false, sample: 0.2, period: P, grow: false,
      at(t) {
        const s = ((((ph + t / P) % 1) + 1) % 1) * L - L / 2, x = dirn * s, edge = Math.min(1, (L / 2 - Math.abs(s)) / 6);
        if (edge <= 0.02) return null;
        return { x, y: x0, key: kind + dirn, alpha: edge < 1 ? edge : null, ang: dirn > 0 ? 0 : Math.PI, ext: kind === 'bus' ? [6, 2] : [3, 1.5] };
      },
      draw(g, st) {
        if (kind === 'bus') K.bus(g, st.ang, { band: '#D9533A' });
        else K.auto(g, st.ang, { col });
      } });
  };
  lane(-5.5, 1, '#2F8F4E', 0, 8, 'auto'); lane(-5.5, 1, '#2F8F4E', 0.5, 8, 'auto2');
  lane(5.5, -1, '#E9C543', 0.2, 6, 'bus'); lane(5.5, -1, '#2F8F4E', 0.7, 8, 'auto');
  // bicycles up and down the lanes
  for (const [vx, ph, seed] of [[-50, 0, 3], [50, 0.5, 8]]) {
    const Lb = 2 * YE, P = Lb / 3.2;
    T.actor({ cast: false, sample: 0.2, period: P,
      at(t) { const s = ((((ph + t / P) % 1) + 1) % 1) * Lb - YE, edge = Math.min(1, (YE - Math.abs(s)) / 6); if (edge <= 0.02) return null; return { x: vx + 4, y: s, key: 'b', alpha: edge < 1 ? edge : null }; },
      draw(g) { K.bike(g, Math.PI / 2, { col: '#5F8FC9', seed }); } });
  }
});
