{
const root = document.documentElement, $ = (q) => document.querySelector(q), clamp = (v) => Math.max(-1, Math.min(1, v)), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sky = () => { $('#sky').textContent = root.dataset.sky === 'night' ? 'Day' : 'Night'; }; $('#sky').onclick = () => { root.dataset.sky = root.dataset.sky === 'night' ? 'day' : 'night'; sky(); }; sky();
eyesReady.then(() => { $('.brand').innerHTML = nameWithEyes(innerWidth < 560); poseAll($('.brand')); });
$('.glow').innerHTML = Array.from({ length: 16 }, (_, i) => `<i style="left:${i % 2 ? 46 + (i * 23) % 50 : (i * 31 + 3) % 94}%;top:${i % 2 ? 9 + (i * 13) % 56 : 62 + (i * 7) % 32}%;--t:${5 + i % 5}s;--d:-${(i * 1.7) % 9}s;--x:${(i % 2 ? 1 : -1) * (18 + i * 3)}px;--y:${-14 - (i * 7) % 40}px"></i>`).join('');

const cover = (w, h, ax = .5, ay = .5, zoom = 1) => (W, H) => { const k = Math.max(W / w, H / h) * zoom; return [(W - w * k) * ax, (H - h * k) * ay, w * k, h * k]; };
const zzz = '<g class="zs"><text class="z">z</text><text class="z" x="14">z</text><text class="z" x="28">z</text></g>';
const HERO = { src: 'toon/hero.webp', size: [1360, 768], head: [785, 300, 170, 170], nose: [775, 345, 70], back: [1140, 220, 150, 90], paws: [{ at: [615, 520, 60, 70], by: 7 }, { at: [985, 530, 60, 75], by: 7 }, { at: [1225, 510, 50, 60], by: 6 }],
  eyes: [{ at: [689, 292], r: 26 }, { at: [854, 281], r: 26 }], mouth: { at: [776, 378], scale: .73, turn: -3.5 }, extra: zzz, reach: .405,
  fit: (W, H) => { const tall = W < H * 1.25, edge = Math.max(W * .05, 20, (W - 1720) / 2), words = edge + 5.5 * Math.min(120, Math.max(44, W * .059)), w = tall ? Math.min(Math.max(W * 1.3, 800), (H - 300) * 1.9) : Math.min(W * .98, H * 1.7, (W - edge - words - 40) / .56), h = w * 768 / 1360; return [tall ? Math.max(W * .5 - w * .585, W * 1.004 - w) : W - edge - w * .97, H - h * (tall ? .98 : .91), w, h]; } };
const CHAT = { src: 'toon/chat.webp', size: [1360, 768], head: [410, 240, 130, 130], nose: [480, 262, 50], back: [740, 470, 130, 70], paws: [{ at: [870, 680, 60, 50], by: 5 }, { at: [1070, 500, 60, 60], by: 5 }], eyes: [{ at: [381, 258], r: 25, turn: -22 }, { at: [513, 196], r: 23, turn: -22 }], mouth: { at: [497, 290], scale: .68, turn: -24 }, fit: cover(1360, 768, 0, .5, 1.02) };
const SCREEN = '<g class="fixed"><g transform="matrix(.9958 -.025 -.0559 .997 753 99)"><clipPath id="scr"><rect width="480" height="340"/></clipPath><g clip-path="url(#scr)"><rect width="480" height="340" fill="#F3EFE2"/><image href="toon/person.webp" x="-66" y="-2" width="616" height="350"/><g id="swap"><clipPath id="wipe"><rect id="cutw" width="0" height="340"/></clipPath><g clip-path="url(#wipe)"><rect width="480" height="340" fill="#E4EFD9"/><image href="toon/portrait.webp" x="-66" y="-2" width="616" height="350"/></g><rect id="line" y="0" width="5" height="340" fill="#2FA56F"/></g><g id="track" fill="none" stroke="#2FA56F" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M0 34V0H34M176 0H210V34M210 206V240H176M34 240H0V206"/><g id="dots" fill="#2FA56F" stroke="none"></g></g><g id="tag"><rect x="14" y="296" width="150" height="32" rx="16" fill="#0F2F27"/><text x="89" y="318" text-anchor="middle" fill="#F5F9F0" font-size="18" font-weight="600" font-family="Schibsted Grotesk, sans-serif"></text></g></g></g></g>';
const DESK = { src: 'toon/desk.webp', size: [1360, 768], head: [480, 290, 130, 130], nose: [500, 335, 50], back: [330, 500, 90, 110], paws: [{ at: [520, 560, 46, 34], by: 4 }], eyes: [{ at: [425, 304], r: 22 }, { at: [552, 287], r: 21 }], mouth: { at: [500, 368], scale: .575, turn: -8 }, extra: SCREEN, fit: cover(1360, 768, .5, 1, 1) };
const TRIP = { src: 'toon/trip.webp', size: [1360, 768], head: [610, 270, 170, 140], nose: [597, 350, 64], back: [1000, 210, 150, 100], eyes: [{ at: [481, 304], r: 31 }, { at: [685, 270], r: 32 }], mouth: { at: [605, 398], scale: .86, turn: -7 }, fit: cover(1360, 768, .5, .6, 1.01) };

const near = (toon) => { const r = toon.stage.getBoundingClientRect(); return r.bottom > -60 && r.top < innerHeight + 60; };
const hero = $('.hero'), fly = $('#fly'), sloth = startToon($('#hero'), HERO), chat = startToon($('#chat'), CHAT), desk = startToon($('#desk'), DESK), trip = TRIP && startToon($('#trip'), TRIP), zs = $('.zs');
// the computer screen: a person is found, then turns into a sloth, and back again
const dots = [[46, 88], [88, 86], [122, 86], [164, 88], [70, 113], [139, 113], [104, 130], [70, 160], [138, 160], [104, 180], [30, 122], [178, 122], [48, 182], [160, 182], [104, 205]], track = $('#track'), line = $('#line'), cut = $('#cutw'), tag = $('#tag text'); $('#dots').innerHTML = dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.6"/>`).join('');
const smooth = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const screen = (T) => { const t = T % 9, w = t < 6.6 ? smooth((t - 2.6) / 1.5) : 1 - smooth((t - 7.2) / 1.1), on = w > .02 && w < .98; cut.setAttribute('width', 480 * w); line.setAttribute('x', 480 * w - 2.5); line.setAttribute('opacity', on ? 1 : 0); track.setAttribute('transform', `translate(${135 + Math.sin(T * 1.3) * 3} ${42 + Math.cos(T * 1.7) * 3})`); track.setAttribute('opacity', smooth((t - .5) / .5)); tag.textContent = w > .5 ? 'Sloth found' : t < .7 ? 'Looking' : 'Face found'; };
const talk = $('#talk'), lines = [...talk.children]; screen(calm ? 5 : 0);
if (!calm) {
  talk.classList.add('play'); addEventListener('visibilitychange', () => { last = performance.now(); });
  let mouse = null, moved = -1e9, last = 0, f = null; const born = performance.now(), at = new WeakMap();
  addEventListener('pointermove', (e) => { mouse = [e.clientX, e.clientY]; moved = performance.now(); }, { passive: true });
  const brains = [
    [sloth, alive(sloth, { looksAt: () => { const [x, y] = sloth.point(770, 320), h = hero.getBoundingClientRect(); const see = mouse && performance.now() - moved < 4800 ? [mouse[0] - h.left, mouse[1] - h.top] : f; return see ? [clamp((see[0] - x) / (h.width * .26)), clamp((see[1] - y) / (h.height * .34))] : [0, 0]; } })],
    [chat, alive(chat, { sleeps: false, looksAt: (n) => Math.sin(n / 2900) > .86 ? [-.2, .7] : [.9, -.35], mood: 'smile' })],
    [desk, alive(desk, { sleeps: false, looksAt: (n) => Math.sin(n / 3300) > .88 ? [-.3, .6] : [.95, -.25] })],
    ...(trip ? [[trip, alive(trip, { sleeps: false, looksAt: (n) => [Math.sin(n / 1900) * .7, .75], mood: 'smile' })]] : [])];
  const halt = $('#pause'); let paused = false; halt.onclick = () => { paused = !paused; halt.textContent = paused ? 'Play animation' : 'Pause animation'; root.classList.toggle('paused', paused); if (!paused) { last = performance.now(); requestAnimationFrame(step); } };
  const step = (now) => { if (paused) return; const dt = Math.min(.05, (now - last) / 1000 || .016), ease = (t) => 1 - Math.exp(-dt / t), rest = now - Math.max(moved, born), T = now / 1000; last = now; let dozing = false;
    const h = hero.getBoundingClientRect(); if (h.bottom > 0) { const [nx, ny] = sloth.point(772, 306), land = rest > 4800, [hx, hy, k] = sloth.point(785, 300);
      const to = land ? [nx, ny] : mouse ? [mouse[0] - h.left, mouse[1] - h.top] : [hx - h.width * .2 + Math.sin(T * .6) * h.width * .1, hy - 120 * k + Math.sin(T * 1.1) * 40]; f ??= [h.width * .1, h.height * .55]; f = f.map((v, i) => v + (to[i] - v) * ease(land ? .7 : .26));
      const far = Math.min(1, Math.hypot(to[0] - f[0], to[1] - f[1]) / 70 + (land ? 0 : .4)); fly.style.transform = `translate(${f[0] - 29 + Math.sin(T * 4.6) * 10 * far}px,${f[1] - 40 + Math.cos(T * 7) * 11 * far}px) rotate(${clamp((to[0] - f[0]) / 160) * 26}deg)`; fly.classList.toggle('sit', land && far < .15);
      document.querySelectorAll('.hero .wood').forEach((w) => { w.style.transform = `translate(${-sloth.s.x * 14}px,${-sloth.s.y * 8}px)`; }); }
    for (const [toon, mind] of brains) if (near(toon)) { const asleep = mind(now, dt, rest); if (toon === sloth) dozing = asleep; }
    if (near(desk)) screen(T); const [zx, zy] = sloth.point(960, 150); zs.setAttribute('transform', `translate(${zx} ${zy})`); zs.classList.toggle('dream', dozing);
    const beat = T % 11; lines.forEach((l, i) => l.classList.toggle('on', beat > .6 + i * 1.7 && beat < 10.2));
    document.querySelectorAll('svg.eyes').forEach((s) => { const r = s.getBoundingClientRect(); if (r.bottom < -80 || r.top > innerHeight + 80) return; const p = at.get(s) ?? { x: 0, y: 0, z: 0 }, reach = Math.max(170, innerWidth * .26), t = (v, c) => mouse && !dozing ? clamp((v - c) / reach) : 0; p.x += (t(mouse?.[0], r.left + r.width / 2) - p.x) * ease(.35); p.y += (t(mouse?.[1], r.top + r.height / 2) - p.y) * ease(.35); p.z += ((rest > 9600 ? 1 : 0) - p.z) * ease(.5); const b = Math.max(0, Math.sin(T * .9) - .993) * 140; at.set(s, p); s.querySelectorAll('.eye').forEach((e) => pose(e, p.x, p.y, LID, Math.max(p.z, Math.min(.8, b)))); });
    requestAnimationFrame(step); };
  requestAnimationFrame(step);
} else $('#pause').remove(), [sloth, chat, desk, trip].filter(Boolean).forEach((t) => { Object.assign(t.s, { mouth: [...MOUTHS.smile] }); t.draw(); });
}
