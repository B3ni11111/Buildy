// Extracted from the mobile prototype and adapted to the web Home: the figures, what needs attention, recent activity, the building menu, the side menu.

(function () {
  // Five slides. Each one dims the screen and lights up the thing it talks about.
  const STEPS = [
    { sel: '#statsCard', t: 'Your building at a glance', d: 'The state of the building in three numbers: this month\'s fees, the issues that are still active, and the documents that are new since your last visit.' },
    { sel: '#attnCard', t: 'Needs attention', d: 'What is waiting for you: apartments that have not paid, or issues nobody has picked up yet. Tap one to go straight to it.' },
    { sel: '#activityCard', t: 'Recent activity', d: 'What changed lately: issues moving along and new documents. Tap any of them to open it.' },
    { sel: '#navBuilding', t: 'This building', d: 'The door code opens in a small window, tap it to show it for a few seconds. Building info has the 3D building, the facts and the committee.' },
    { sel: '.sidenav', t: 'Everything else', d: 'The menu has Money, Issues, Documents and Settings. The strip on the far left switches buildings, and the residents are on the right. Report an issue or upload a document: rules, contracts, receipts.' }
  ];
  const $ = (id) => document.getElementById(id);
  const tour = $('tour'), spot = $('tourSpot'), card = $('tourCard');
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let i = 0, raf = 0, firstShow = true;
  $('tourDots').innerHTML = STEPS.map(() => '<i></i>').join('');

  function rectOf(st) {
    const el = document.querySelector(st.sel); if (!el) return null;
    let r = el.getBoundingClientRect(), left = r.left, top = r.top, right = r.right, bottom = r.bottom;
    const cs = getComputedStyle(el), rad = parseFloat(cs.borderTopLeftRadius) || 24;
    return { left, top, width: right - left, height: bottom - top, rad };
  }
  function place() {
    const st = STEPS[i], r = rectOf(st); if (!r) return;
    const pad = st.sel === '#scene' ? 0 : 8, H = window.innerHeight, W = window.innerWidth;
    const L = r.left - pad, T = r.top - pad, w = r.width + pad * 2, h = r.height + pad * 2;
    Object.assign(spot.style, { left: L + 'px', top: T + 'px', width: w + 'px', height: h + 'px', borderRadius: Math.min(r.rad + pad, Math.min(w, h) / 2) + 'px' });
    // The card goes under the spotlight when there is room, otherwise above it.
    const ch = card.offsetHeight, gap = 14, safeT = 12, safeB = 16;
    let top;
    if (H - (T + h) - safeB >= ch + gap) top = T + h + gap;
    else if (T - safeT >= ch + gap) top = T - gap - ch;
    else top = Math.max(safeT, H - ch - safeB);
    card.style.top = top + 'px';
  }
  function follow(ms) {   // keep the spotlight on the target while the page scrolls
    cancelAnimationFrame(raf); const t0 = performance.now();
    (function loop() { place(); if (performance.now() - t0 < ms) raf = requestAnimationFrame(loop); })();
  }
  function go(n) {
    i = Math.max(0, Math.min(STEPS.length - 1, n));
    const st = STEPS[i];
    $('tourTitle').textContent = st.t; $('tourText').textContent = st.d;
    $('tourBack').hidden = i === 0;
    $('tourNext').textContent = i === STEPS.length - 1 ? 'Done' : 'Next';
    $('tourDots').querySelectorAll('i').forEach((d, k) => d.classList.toggle('on', k === i));
    // bring the target into view, high enough that the card fits under it
    const el = document.querySelector(st.sel);
    if (el) el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    if (firstShow) { card.style.transition = 'none'; spot.style.transition = 'none'; place(); void card.offsetHeight; card.style.transition = ''; spot.style.transition = ''; firstShow = false; }
    follow(reduce ? 60 : 800);
  }
  function open() {
    if (window.showTab) window.showTab('home');
    window.scrollTo(0, 0);
    tour.hidden = false; firstShow = true;
    $('tourNext').focus();
    setTimeout(() => go(0), 120);   // after the Home page is on screen
  }
  function close() {
    tour.hidden = true; cancelAnimationFrame(raf);
    $('openTour').focus({ preventScroll: true });
  }
  $('openTour').addEventListener('click', open);
  $('tourSkip').addEventListener('click', close);
  $('tourBack').addEventListener('click', () => go(i - 1));
  $('tourNext').addEventListener('click', () => { if (i === STEPS.length - 1) close(); else go(i + 1); });
  window.addEventListener('resize', () => { if (!tour.hidden) follow(120); });
  tour.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('keydown', (e) => {
    if (tour.hidden) return;
    const rtl = document.documentElement.dir === 'rtl' || document.documentElement.lang === 'he';
    if (e.key === 'Escape') close();
    else if (e.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) { if (i === STEPS.length - 1) close(); else go(i + 1); }
    else if (e.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) go(i - 1);
  });
})();


export {};
