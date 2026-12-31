'use strict';
/* The game's town window: names over the six places (the one the stall stands at marked, the ones not open yet
   faded), a tap on a name or a place tells the game which it was, and once the town has drawn itself the camera
   glides to where the stall is. The game sends {chai: 'spots', spots: [{id, owned, here}]} whenever they change. */
(function () {
  SF.ui = false;
  const PLACES = { lane: ['Neem Tree Lane', 100, 50], college: ['College Gate', 0, 50], station: ['Railway Station', 100, -50],
    market: ['Old Market', 0, -50], ghats: ['River Ghats', -100, 50], office: ['Tech Park', -100, -50] };
  const css = document.createElement('style');
  css.textContent = `.lbl{position:fixed;left:0;top:0;transform:translate(-50%,-100%);font:800 12px/1.1 Nunito,system-ui,sans-serif;color:#2b2118;
    background:#fffaf0;border:2px solid #2b2118;border-radius:12px;padding:3px 8px;white-space:nowrap;cursor:pointer;user-select:none;
    box-shadow:0 2px 0 rgba(43,33,24,.25);transition:opacity .3s}
    .lbl.locked{opacity:.62;background:#efe6d4}.lbl.locked::before{content:"\\1F512 ";font-size:10px}
    .lbl.here{background:#2f6f62;color:#fff;border-color:#1d4a41}.lbl.here::before{content:"\\2615  ";}
    .lbl.hide{opacity:0;pointer-events:none}`;
  document.head.appendChild(css);
  const els = {};
  let spots = null, built = false, glided = null;
  for (const [id, [name]] of Object.entries(PLACES)) {
    const e = document.createElement('div'); e.className = 'lbl hide'; e.textContent = name;
    e.addEventListener('click', (ev) => { ev.stopPropagation(); tap(id); });
    document.body.appendChild(e); els[id] = e;
  }
  function tap(id) {
    try { parent.postMessage({ chai: 'tap', place: id }, '*'); } catch (e) {}
    if (SF.shot(id)) SF.glideTo(id);
  }
  function paint() {
    for (const [id, e] of Object.entries(els)) {
      const s = spots && spots.find((x) => x.id === id);
      e.classList.toggle('here', !!(s && s.here));
      e.classList.toggle('locked', !!(spots && !(s && s.owned)));
      e.classList.toggle('hide', !built);
    }
  }
  function home() {
    const here = spots && spots.find((x) => x.here);
    if (!here || glided === here.id || !built) return;
    glided = here.id;
    const s = SF.shot(here.id);
    if (s) SF.glideTo({ z: Math.min(s.z, 2.3), cx: s.cx, cy: s.cy - 20 }, 1400);
  }
  window.addEventListener('message', (ev) => {
    const d = ev.data || {};
    if (d.chai !== 'spots') return;
    spots = d.spots; paint(); home();
  });
  SF.on('explore', () => { built = true; paint(); home(); });
  // a tap on a place itself (not its name) also tells the game
  SF.on('arrive', (cam) => {
    let best = null, bd = 1e9;
    for (const id of Object.keys(PLACES)) { const s = SF.shot(id); if (!s) continue; const d = Math.hypot(s.cx - cam.cx, s.cy - cam.cy); if (d < bd) { bd = d; best = id; } }
    if (best && bd < 60 && cam.z > 2.5) try { parent.postMessage({ chai: 'tap', place: best }, '*'); } catch (e) {}
  });
  function frame() {
    if (built) {
      const v = SF.view();
      for (const [id, [, x, y]] of Object.entries(PLACES)) {
        const w = SF.prj(x - 30, y - 30, 22), p = SF.toScreen(w[0], w[1], v), e = els[id];
        e.style.transform = `translate(${Math.round(p[0])}px, ${Math.round(p[1])}px) translate(-50%, -100%)`;
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  // the game's own fonts are not in this page: Nunito falls back to the system font
})();
