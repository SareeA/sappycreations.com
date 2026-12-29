// Pogo Arena home page: rider and power-up pickers, screenshot slider, headlines punching in. No libraries.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
document.documentElement.classList.add('js');
addEventListener('load', () => setTimeout(() => document.documentElement.classList.add('ready'), 300));

// One picker for all three sections: a strip of buttons, back and next, arrow keys.
function picker(box, items, face, show, first = 5) {
  const strip = $('.strip', box);
  strip.innerHTML = items.map(x => `<button type="button" aria-label="${x.name}">${face(x)}</button>`).join('');
  const all = $$('button', strip); let at = 0;
  const pick = (i, quiet) => {
    at = (i + items.length) % items.length;
    all.forEach((b, n) => b.setAttribute('aria-pressed', n === at));
    const b = all[at];
    strip.scrollTo({ left: b.offsetLeft + b.offsetWidth / 2 - strip.clientWidth / 2, behavior: still || quiet ? 'auto' : 'smooth' });
    $('.say h3', box).textContent = items[at].name;
    $('.say p', box).textContent = items[at].line;
    show(items[at], quiet);
  };
  all.forEach((b, i) => b.onclick = () => pick(i));
  $('.nav.back', box).onclick = () => pick(at - 1);
  $('.nav.on', box).onclick = () => pick(at + 1);
  strip.addEventListener('keydown', e => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (step) { e.preventDefault(); pick(at + step); all[at].focus({ preventScroll: true }); }
  });
  pick(first, true);   // the long rows start in the middle, with neighbours on both sides
  addEventListener('resize', () => { const b = all[at]; strip.scrollLeft = b.offsetLeft + b.offsetWidth / 2 - strip.clientWidth / 2; });
  return step => pick(at + step);
}

// Riders. Each move is a see-through animated picture, fetched only when that rider is picked.
const riders = [
  [2, 'Clawdia', 'Common', 'Wears a live crab and a scowl. Only the crab is scary.'],
  [45, 'Shuriken', 'Epic', 'The least stealthy ninja around. You can hear her ears flapping.'],
  [26, 'Croak', 'Rare', 'Treats every match like an Olympic leap-frog final.'],
  [60, 'Pebble', 'Legendary', 'Waddles on land. Pure grace in mid-air.'],
  [8, 'Static', 'Common', 'Live from his own head. Expect technical difficulties.'],
  [46, 'Ignis', 'Legendary', 'Roars a tiny dragon roar after every basic jump.'],
  [35, 'Flynn', 'Epic', 'All attitude, and no regard for landing zones.'],
  [11, 'Patch', 'Rare', 'Tries an evil laugh mid-jump. Chokes on the dust.'],
  [56, 'Hop', 'Legendary', 'Twitches her nose, then stomps your score.'],
  [5, 'Boxhead', 'Common', "Proof you don't need a face to be a menace."],
  [38, 'Nova', 'Epic', 'Nobody knows who is under the helmet.'],
  [23, 'Kieran', 'Rare', 'Would like everyone to bow. Everyone is mid-air.'],
].map(([id, name, tier, line]) => ({ id, name, tier, line }));
const mover = $('.mover'), spot = $('.spot'), ridersBox = $('.riders'), moves = {};
let turn = 0, seen = false, shown = riders[5], url;
$('.burst').innerHTML = Array.from({ length: 12 }, (_, i) => {
  const a = i / 12 * 6.283 + 0.2, d = 190 + i % 3 * 45;
  return `<i style="--w:${14 + i % 4 * 7}px;--x:${Math.round(Math.cos(a) * d)}px;--y:${Math.round(Math.sin(a) * d)}px"></i>`;
}).join('');
async function perform(r) {
  const mine = ++turn, file = `img/moves/${r.id}.webp`;
  mover.src = `img/moves/${r.id}-still.webp`;
  if (still || !seen) return;
  // A new address each time makes the move start from its first frame.
  let next = `${file}?${mine}`;
  if (location.protocol !== 'file:') {
    try { const b = await (moves[r.id] ??= fetch(file).then(x => { if (!x.ok) throw x.status; return x.blob(); })); next = URL.createObjectURL(b); }
    catch { delete moves[r.id]; return; }
  }
  const pre = new Image(); pre.src = next;
  try { await pre.decode(); } catch { return; }
  if (mine !== turn) return;
  mover.src = next;
  if (url) URL.revokeObjectURL(url);
  url = next.startsWith('blob:') ? next : null;
}
const step = picker(ridersBox, riders, r => `<img src="img/face/${r.id}.webp" alt="" loading="lazy">`, (r, quiet) => {
  shown = r; ridersBox.dataset.tier = r.tier; $('.say b', ridersBox).textContent = r.tier; mover.alt = r.name;
  if (!quiet) { spot.classList.remove('swap'); void spot.offsetWidth; spot.classList.add('swap'); }
  perform(r);
});
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); seen = true; perform(shown); } }, { rootMargin: '300px' }).observe(spot);
let from = null;
spot.addEventListener('pointerdown', e => { from = e.clientX; });
spot.addEventListener('pointerup', e => { const d = e.clientX - from; if (from !== null && Math.abs(d) > 40) step(d < 0 ? 1 : -1); from = null; });
mover.draggable = false;

// All 60 rider cards in one belt, written twice so the loop has no seam.
new IntersectionObserver((e, o) => {
  if (!e.some(x => x.isIntersecting)) return;
  o.disconnect();
  const row = Array.from({ length: 60 }, (_, i) => `<img src="img/riders/${i + 1}.webp" width="260" height="390" alt="">`).join('');
  $('.marquee').innerHTML = `<div class="belt">${row}${still ? '' : row}</div>`;
}, { rootMargin: '400px' }).observe($('.marquee'));

// A video whose clip changes with the pick. Fetched and played only while on screen.
function clip(video) {
  let onScreen = false;
  if (still) video.controls = true;
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (still) return; onScreen ? video.play().catch(() => {}) : video.pause(); }, { threshold: 0.2 }).observe(video.parentElement);
  return (file, label) => {
    video.poster = `${file}.webp`; video.src = `${file}.mp4`; video.setAttribute('aria-label', label);
    if (onScreen && !still) video.play().catch(() => {});
  };
}

// Rider abilities: a band of match video across the page, cut by the page's own stepped edge. Swipe or drag it sideways.
// Clips: video/abilities/<id>.mp4 (16:9) and <id>-s.mp4 (square, for phones); the .webp of each is its first picture.
const abilities = [
  ['trailblazer', 'Trailblazer', '5th hop in a line claims 3 wide'], ['brawler', 'Brawler', 'Rocket a rival, take all their squares'],
  ['sprinter', 'Sprinter', 'Quick boxes give a speed burst'], ['dasher', 'Dasher', 'Tap to leap 2 squares'],
].map(([id, name, line]) => ({ id, name, line }));
const band = $('.band'), cut = $('.cut', band), many = abilities.length, small = matchMedia('(max-width: 760px)');
let pos = 0, want = 0, inView = false, glide;   // pos: where the row is; 1.5 is half way between the second and the third
cut.innerHTML = abilities.map(() => '<div class="reel"><img alt="" draggable="false"><video muted loop playsinline preload="none"></video></div>').join('') + '<button class="btn go" type="button" aria-label="Play the clip"></button>';
const reels = $$('.reel', cut), films = reels.map(r => $('video', r)), playBtn = $('.go', cut);
// The row is a ring: every reel sits at its shortest way round from the middle.
const ring = d => ((d + many / 2) % many + many) % many - many / 2;
const place = p => { pos = p; reels.forEach((r, i) => { const d = ring(i - p); r.style.transform = `translate3d(${d * 100}%, 0, 0)`; r.style.visibility = Math.abs(d) < 1 ? 'visible' : 'hidden'; }); };
const file = i => `video/abilities/${abilities[i].id}${small.matches ? '-s' : ''}`;
const dress = () => reels.forEach((r, i) => { $('img', r).src = `${file(i)}.webp`; r.classList.remove('live'); films[i].removeAttribute('src'); films[i].load(); });
function rest(v) { v.pause(); v.parentElement.classList.remove('live'); if (v.readyState) v.currentTime = 0; }
function roll() {
  const v = films[want];
  films.forEach(f => { if (f !== v) rest(f); });
  if (!inView) return v.pause();
  if (!v.getAttribute('src')) v.src = `${file(want)}.mp4`;
  // The picture stays on top until the video has really drawn something, so there is never a black moment.
  const live = () => { if (!v.paused) v.parentElement.classList.add('live'); };
  v.requestVideoFrameCallback ? v.requestVideoFrameCallback(live) : v.addEventListener('timeupdate', live, { once: true });
  v.play().then(() => { playBtn.hidden = true; }, e => { if (e.name === 'NotAllowedError') playBtn.hidden = false; });
}
function slideTo(target) {
  cancelAnimationFrame(glide);
  const from = pos, way = ring(target - pos), t0 = performance.now(), time = still ? 0 : 260 + 90 * Math.min(2, Math.abs(way));
  const tick = now => {
    const k = time ? Math.min(1, (now - t0) / time) : 1;
    place(from + way * (1 - (1 - k) ** 3));
    if (k < 1) glide = requestAnimationFrame(tick); else { place(target); if (!still) roll(); else films.forEach(rest), playBtn.hidden = false; }
  };
  time ? glide = requestAnimationFrame(tick) : tick(t0);
}
playBtn.hidden = !still; playBtn.onclick = roll;
const turnTo = picker($('.abilities'), abilities, a => `<img class="lit" src="img/abilities/${a.id}.webp" alt=""><img class="grey" src="img/abilities/${a.id}-grey.webp" alt="">`, (a, quiet) => {
  want = abilities.indexOf(a);
  reels.forEach((r, i) => r.setAttribute('aria-hidden', i !== want)); films[want].setAttribute('aria-label', `${a.name} in a match`);
  quiet ? place(want) : slideTo(want);
}, 0);
new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); dress(); small.addEventListener('change', () => { dress(); if (!still) roll(); }); } }, { rootMargin: '900px' }).observe(band);
new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (!still) roll(); else if (!inView) films.forEach(v => v.pause()); }, { threshold: 0.2 }).observe(band);
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); band.classList.add('in'); } }, { rootMargin: '0px 0px -38% 0px' }).observe(band);
// Dragging: sideways moves the row, up and down still scrolls the page (touch-action in the styles).
let hold = null;
cut.addEventListener('pointerdown', e => { if (e.button || e.target === playBtn) return; cancelAnimationFrame(glide); hold = { id: e.pointerId, x: e.clientX, at: pos, last: e.clientX, when: e.timeStamp, speed: 0, moved: false }; });
cut.addEventListener('pointermove', e => {
  if (!hold || e.pointerId !== hold.id) return;
  const dx = e.clientX - hold.x;
  if (!hold.moved) { if (Math.abs(dx) < 8) return; hold.moved = true; hold.x = e.clientX; cut.setPointerCapture(e.pointerId); cut.classList.add('held'); return; }
  if (e.timeStamp > hold.when) hold.speed = 0.6 * (e.clientX - hold.last) / (e.timeStamp - hold.when) + 0.4 * hold.speed;
  hold.last = e.clientX; hold.when = e.timeStamp;
  place(hold.at - Math.max(-1, Math.min(1, dx / cut.clientWidth)));
});
const drop = e => {
  if (!hold || e.pointerId !== hold.id) return;
  const { moved, speed, at, when } = hold; hold = null; cut.classList.remove('held');
  const gone = ring(pos - at), quick = e.type === 'pointerup' && e.timeStamp - when < 90 && Math.abs(speed) > 0.35;
  const to = moved && (quick ? (speed < 0) === (gone > 0) : Math.abs(gone) > 0.22) ? Math.sign(gone) : 0;
  to && e.type === 'pointerup' ? turnTo(Math.round(ring(at + to - want))) : slideTo(want);
};
cut.addEventListener('pointerup', drop); cut.addEventListener('pointercancel', drop);

// Power-ups: real footage of each one.
const powers = [
  ['freeze', 'Freeze', 'Stop a rival cold.'], ['mortar', 'Mortar', 'Lob a bomb a few squares ahead.'], ['magnet', 'Magnet', 'Pull nearby squares to your colour.'],
  ['lightning', 'Lightning', 'Zap and stun your rivals.'], ['shield', 'Shield', 'Block the next hit.'], ['slam', 'Slam', 'Land hard and knock rivals back.'],
  ['ghost', 'Ghost', 'Hop straight through other riders.'], ['trap', 'Trap', 'Drop a mine where you land.'], ['splash', 'Splash', 'Claim every square around you.'],
  ['time', 'Time', 'Add seconds to the clock.'],
].map(([id, name, line]) => ({ id, name, line }));
const power = clip($('.powers .phone video'));
picker($('.powers'), powers, p => `<img src="img/powers/${p.id}.webp" alt="" loading="lazy">`, p => power(`video/powers/${p.id}`, `${p.name} in a match`));

// Slider
const track = $('.track'), slides = $$('.slide'), dots = $('.dots'), prev = $('.prev'), next = $('.next');
let at = 0, timer;
const go = i => {
  const s = slides[(i + slides.length) % slides.length];
  track.scrollTo({ left: s.offsetLeft - (track.clientWidth - s.clientWidth) / 2, behavior: still ? 'auto' : 'smooth' });
};
dots.innerHTML = slides.map((_, i) => `<button type="button" aria-label="Screenshot ${i + 1} of ${slides.length}"></button>`).join('');
const mark = () => {
  const mid = track.scrollLeft + track.clientWidth / 2;
  const gap = s => Math.abs(s.offsetLeft + s.clientWidth / 2 - mid);
  at = slides.reduce((best, s, i) => gap(s) < gap(slides[best]) ? i : best, 0);
  slides.forEach((s, i) => s.classList.toggle('on', i === at));
  $$('button', dots).forEach((d, i) => d.setAttribute('aria-current', i === at));
};
track.addEventListener('scroll', mark, { passive: true });
addEventListener('resize', mark);
// Turning the phone: the opening film has an upright and a wide version, and a video never swaps by itself.
small.addEventListener('change', () => { const v = $('.hero video'), on = !v.paused; v.load(); if (on) v.play().catch(() => {}); });
mark();
prev.hidden = next.hidden = false;
prev.onclick = () => go(at - 1);
next.onclick = () => go(at + 1);
$$('button', dots).forEach((d, i) => d.onclick = () => go(i));
track.addEventListener('keydown', e => {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (step) { e.preventDefault(); go(at + step); }
});
// Moves on by itself while on screen, until the visitor touches it.
if (!still) {
  const box = $('.slider');
  const watch = new IntersectionObserver(([e]) => { clearInterval(timer); if (e.isIntersecting) timer = setInterval(() => go(at + 1), 4000); }, { threshold: 0.5 });
  watch.observe(box);
  for (const ev of ['pointerdown', 'pointerenter', 'wheel', 'focusin', 'touchstart'])
    box.addEventListener(ev, () => { watch.disconnect(); clearInterval(timer); }, { once: true, passive: true });
}

// Clips play only while on screen; headlines and characters come in once.
if (!still) {
  const clips = new IntersectionObserver(es => es.forEach(({ target, isIntersecting }) =>
    isIntersecting ? target.play().catch(() => {}) : target.pause()), { threshold: 0.15 });
  $$('.loop').forEach(v => clips.observe(v));
  const enter = new IntersectionObserver(es => es.forEach(({ target, isIntersecting }) => {
    if (isIntersecting) { target.classList.add('in'); enter.unobserve(target); }
  }), { rootMargin: '0px 0px -12% 0px' });
  $$('.punch, .slide-in').forEach(el => enter.observe(el));
} else $$('.phone .loop').forEach(v => { v.controls = true; });

// Trailer in a pop-up
const film = $('dialog'), reel = $('video', film);
$('#watch').onclick = () => { film.showModal(); reel.play().catch(() => {}); };
film.addEventListener('close', () => reel.pause());
film.addEventListener('click', e => { if (e.target === film) film.close(); });

// Posters open full size
const view = $('.view'), big = $('img', view);
$$('.wall button').forEach(b => b.onclick = () => { 
  // The small picture shows at once at full size; the sharp one replaces it when it has arrived.
  const small = $('img', b), full = new Image();
  big.src = small.currentSrc || small.src; big.alt = small.alt;
  big.style.setProperty('--shape', small.getAttribute('width') / small.getAttribute('height'));
  view.showModal();
  full.onload = () => { if (big.alt === small.alt) big.src = full.src; };
  full.src = b.dataset.full;
});
view.addEventListener('click', e => { if (e.target === view) view.close(); });
