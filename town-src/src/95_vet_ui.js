'use strict';
/* Night Shift Vet's town window: the same town after dark. A lamp marks the clinic in Old Market; the homes of
   the regular patients the vet has met get a label each. The game sends {vet: 'homes', clinic, homes: [...]}. */
(function () {
  SF.ui = false;
  const PLACES = { lane: [100, 50], college: [0, 50], station: [100, -50], market: [0, -50], ghats: [-100, 50], office: [-100, -50] };
  const SPOT = { lane: [-18, 26], college: [18, 20], station: [18, 22], market: [-14, 20], ghats: [20, 22], office: [18, 14] };
  const css = document.createElement('style');
  css.textContent = `.lbl{position:fixed;left:0;top:0;transform:translate(-50%,-100%);font:800 12px/1.1 Nunito,system-ui,sans-serif;color:#1c2533;
    background:#f6f3ec;border:2px solid #1c2533;border-radius:12px;padding:3px 8px;white-space:nowrap;cursor:pointer;user-select:none;
    box-shadow:0 2px 6px rgba(0,0,0,.4);transition:opacity .3s}
    .lbl.clinic{background:#ffc857}.lbl.clinic::before{content:"\\271A  ";color:#d9534a}
    .lbl.home::before{content:"\\1F43E ";font-size:10px}.lbl.hide{opacity:0;pointer-events:none}`;
  document.head.appendChild(css);
  let built = false, labels = [], glided = false;
  function make(id, text, place, cls, off) {
    const e = document.createElement('div'); e.className = 'lbl hide ' + cls; e.textContent = text;
    e.addEventListener('click', (ev) => { ev.stopPropagation(); try { parent.postMessage({ vet: 'tap', place: id }, '*'); } catch (x) {} if (SF.shot(place)) SF.glideTo(place); });
    document.body.appendChild(e);
    labels.push({ e, place, off });
  }
  window.addEventListener('message', (ev) => {
    const d = ev.data || {};
    if (d.vet !== 'homes') return;
    labels.forEach((l) => l.e.remove()); labels = [];
    make('clinic', 'The clinic', d.clinic || 'market', 'clinic', [-24, -6]);
    const per = {};
    for (const h of d.homes || []) { const k = per[h.home] = (per[h.home] || 0) + 1; make(h.id, h.name, h.home, 'home', [SPOT[h.home][0], SPOT[h.home][1] - k * 6]); }
    if (built) { labels.forEach((l) => l.e.classList.remove('hide')); home(); }
  });
  function home() {
    if (glided) return; glided = true;
    const s = SF.shot('market'); if (s) SF.glideTo({ z: 2.0, cx: s.cx, cy: s.cy + 60 }, 1400);
  }
  SF.on('explore', () => { built = true; labels.forEach((l) => l.e.classList.remove('hide')); home(); });
  function frame() {
    if (built) {
      const v = SF.view();
      for (const l of labels) {
        const [cx, cy] = PLACES[l.place], w = SF.prj(cx + l.off[0], cy + l.off[1], 12), p = SF.toScreen(w[0], w[1], v);
        l.e.style.transform = `translate(${Math.round(p[0])}px, ${Math.round(p[1])}px) translate(-50%, -100%)`;
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
