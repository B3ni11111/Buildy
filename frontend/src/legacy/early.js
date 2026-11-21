// Extracted from the mobile prototype: theme, time of day and colour helpers (window.setThemePref, setTodPref, __flyFace ...).

// Theme: Light, Dark or Auto (follows the phone). Applied before the first paint.
(function () {
  let pref = 'auto';
  try { pref = localStorage.getItem('buildy-theme') || 'auto'; } catch (e) {}
  const mq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  function apply() {
    const p = window.__themePref;
    document.documentElement.dataset.theme = (p === 'dark' || (p === 'auto' && mq && mq.matches)) ? 'dark' : 'light';
  }
  // Dark mode: a card flying into a Rive animation starts dark and ends as the white paper or folder.
  window.__flyFace = function (p, light, dark, cream, darkEnd) {
    const d = document.documentElement.dataset;
    let from = null, to = light;
    if (d.theme === 'dark') { from = dark; to = darkEnd || dark; }   // dark objects: the card eases into the object gray
    else if (d.tod === 'night' && cream) from = cream;
    if (!from) return light;
    const k = Math.max(0, Math.min(1, (p - 0.1) / 0.6));
    const a = parseInt(from.slice(1), 16), b = parseInt(to.slice(1), 16);
    const ch = (sh) => Math.round(((a >> sh) & 255) + (((b >> sh) & 255) - ((a >> sh) & 255)) * k);
    return 'rgb(' + ch(16) + ',' + ch(8) + ',' + ch(0) + ')';
  };
  window.__themePref = pref;
  window.setThemePref = function (p) { window.__themePref = p; try { localStorage.setItem('buildy-theme', p); } catch (e) {} apply(); };
  if (mq && mq.addEventListener) mq.addEventListener('change', apply);
  apply();
})();


// Time of day: Auto (by the clock), Day or Night. It decides which 3D building model shows, and is independent of Light / Dark.
// The night hours are a placeholder here; they will come from the server later. Default is Day, so nothing changes by surprise.
(function () {
  const NIGHT_FROM = 20, NIGHT_TO = 6;
  let pref = 'day';
  try { pref = localStorage.getItem('buildy-tod') || 'day'; } catch (e) {}
  window.__todPref = pref;
  function apply() {
    const h = new Date().getHours(), night = window.__todPref === 'night' || (window.__todPref === 'auto' && (h >= NIGHT_FROM || h < NIGHT_TO));
    document.documentElement.dataset.tod = night ? 'night' : 'day';
  }
  window.setTodPref = function (p) { window.__todPref = p; try { localStorage.setItem('buildy-tod', p); } catch (e) {} apply(); };
  setInterval(apply, 60000);
  apply();
})();


(function () {
  let vivid = false;
  try { vivid = localStorage.getItem('buildy-p3') === '1'; } catch (e) {}
  window.__vivid = vivid;
  if (!vivid) return;
  document.documentElement.classList.add('p3');
  const orig = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, opts) {
    const ctx = orig.call(this, type, opts);
    if (ctx && (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') && 'drawingBufferColorSpace' in ctx) {
      try { ctx.drawingBufferColorSpace = 'display-p3'; } catch (e) {}
    }
    return ctx;
  };
})();


export {};
