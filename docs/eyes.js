// The sleepy eyes of Sloth Studio. Every measure is a share of the eye's height, H = 100.
// Colours: --mask (stripe, ring and lid), --white (the opening), --pupil. On dark ground the mask gets a middle tone,
// so the eye keeps the same expression: light opening, dark pupil.
const FACE = '"Schibsted Grotesk"', WEIGHT = 600, ruler = document.createElement('canvas').getContext('2d');
const OPEN = 37, LID = .3, PUPIL = 13, REACH = 15;
let made = 0;
const opening = () => { const id = `open${made++}`; return `<clipPath id="${id}"><circle r="${OPEN + 2.5}"/></clipPath><circle r="${OPEN - .5}" fill="var(--white)"/><g clip-path="url(#${id})"><circle class="pu" r="${PUPIL}" fill="var(--pupil)"/></g><g clip-path="url(#${id})"><g class="up"><rect x="-40" y="-120" width="80" height="120"/></g><g class="lo"><rect x="-40" y="0" width="80" height="80"/></g></g><path class="arc" d="M-25 -5Q0 21 25 -5" fill="none" stroke="var(--white)" stroke-width="8" stroke-linecap="round" display="none"/><circle r="${OPEN}" fill="none" stroke="var(--mask)" stroke-width="3"/>`; };
const STRIPE = 'M49.5 7A50 50 0 1 0 23.5 44.1Q54 60 91 64.6A8 8 0 0 0 96.4 49.9Q66 35 49.5 7Z', DISC = 'M-50 0A50 50 0 1 1 50 0A50 50 0 1 1 -50 0Z';
const oneEye = (x, side, shape, small) => `<g class="eye" data-side="${side}" fill="var(--mask)" transform="translate(${x} 0) scale(${side} 1)"><path d="${shape}"/>${small ? `<path d="M-31.5 -5H31.5A32 32 0 0 1 -31.5 -5Z" fill="var(--white)"/>` : opening()}</g>`;
const pair = ({ small = false, stripe = true } = {}) => { const s = stripe ? STRIPE : DISC, w = stripe ? 164 : 112; return `<svg class="eyes" viewBox="${-w} -52 ${2 * w} ${stripe ? 119 : 104}" aria-hidden="true">${oneEye(-60, -1, s, small)}${oneEye(60, 1, s, small)}</svg>`; };
const TEXT = 'sloth studio', font = () => { ruler.font = `${WEIGHT} 200px ${FACE}`; }, wide = (t) => ruler.measureText(t).width;
const letter = (c, x) => `<text x="${x.toFixed(1)}" font-family='${FACE}' font-weight="${WEIGHT}" font-size="200" fill="currentColor">${c}</text>`;
const nameWithEyes = (small = false) => { font(); const o = ruler.measureText('o'), l = ruler.measureText('l').actualBoundingBoxAscent, r = (o.actualBoundingBoxAscent + o.actualBoundingBoxDescent) / 2, mid = (o.actualBoundingBoxDescent - o.actualBoundingBoxAscent) / 2, half = (o.actualBoundingBoxRight + o.actualBoundingBoxLeft) / 2, extra = Math.max(0, r - half); let push = 0;
  const parts = [...TEXT].map((c, i) => { const x = wide(TEXT.slice(0, i + 1)) - wide(c) + push; if (c !== 'o') return c === ' ' ? '' : letter(c, x); push += 2 * extra; return `<g transform="translate(${(x - o.actualBoundingBoxLeft + r).toFixed(1)} ${mid}) scale(${(r / 50).toFixed(3)})">${oneEye(0, 1, DISC, small)}</g>`; }).join('');
  return `<svg class="eyes" viewBox="0 ${-l - 8} ${(wide(TEXT) + push).toFixed(0)} ${(l + 16).toFixed(0)}" role="img" aria-label="Sloth Studio">${parts}</svg>`; };
const lockup = (small) => { font(); const l = ruler.measureText('l').actualBoundingBoxAscent, xh = ruler.measureText('x').actualBoundingBoxAscent, k = xh / 100 * 1.12, w = 328 * k;
  return `<svg class="eyes" viewBox="0 ${-l - 8} ${(w + 30 + wide(TEXT)).toFixed(0)} ${(l + 24).toFixed(0)}" role="img" aria-label="Sloth Studio"><g transform="translate(${(w / 2).toFixed(1)} ${(-xh / 2).toFixed(1)}) scale(${k.toFixed(3)})">${oneEye(-60, -1, STRIPE, small)}${oneEye(60, 1, STRIPE, small)}</g>${letter(TEXT, w + 30)}</svg>`; };
// x and y from -1 to 1, lid as a share of the opening, sleep from 0 to 1
const pose = (eye, x, y, lid, sleep) => { const pu = eye.querySelector('.pu'); if (!pu) return; const rest = -OPEN + 2 * OPEN * LID, line = 7;
  pu.setAttribute('cx', (+eye.dataset.side * x * REACH).toFixed(2)); pu.setAttribute('cy', (rest + PUPIL * .92 + y * 6).toFixed(2));
  const shut = sleep > .82; eye.querySelector('.arc').setAttribute('display', shut ? 'inline' : 'none'); const edge = -OPEN + 2 * OPEN * lid; eye.querySelector('.up').setAttribute('transform', `translate(0 ${(shut ? OPEN + 4 : edge + (line - edge) * sleep).toFixed(2)})`); eye.querySelector('.lo').setAttribute('transform', `translate(0 ${(OPEN + (line + 5.5 - OPEN) * sleep).toFixed(2)})`); };
const poseAll = (root, x = 0, y = 0, lid = LID, sleep = 0) => root.querySelectorAll('.eye').forEach((e) => pose(e, x, y, lid, sleep));
// One mind for all eyes on a page: they look late, blink rarely and soon fall asleep again.
const watch = (root = document) => {
  poseAll(root); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let mouse = null, moved = -1e9, woke = -1e9, slept = false, last = 0, blink = 3500, lid = LID, sleep = 0; const at = new WeakMap(), born = performance.now();
  addEventListener('pointermove', (e) => { const now = performance.now(); if (slept) { woke = now; slept = false; } mouse = [e.clientX, e.clientY]; moved = now; }, { passive: true });
  const step = (now) => { const dt = Math.min(.05, (now - last) / 1000 || .016), ease = (t) => 1 - Math.exp(-dt / t), rest = now - Math.max(moved, born); last = now;
    if (rest > 6000) slept = true; const late = now - woke < 300, drowsy = rest > 3800 || now - woke < 1400;
    if (now > blink + 340) blink = now + 6000 + Math.random() * 4000;
    sleep += ((slept || late ? 1 : 0) - sleep) * ease(slept ? .7 : .3); lid += ((drowsy ? .62 : LID) - lid) * ease(.5);
    const b = now > blink && !slept ? Math.sin(Math.min(1, (now - blink) / 340) * Math.PI) : 0;
    root.querySelectorAll('svg.eyes').forEach((s) => { const r = s.getBoundingClientRect(); if (r.bottom < -80 || r.top > innerHeight + 80) return; const p = at.get(s) ?? { x: 0, y: 0 }, far = Math.max(160, innerWidth * .28), to = (m, c) => mouse && !slept ? Math.max(-1, Math.min(1, (m - c) / far)) : 0;
      p.x += (to(mouse?.[0], r.left + r.width / 2) - p.x) * ease(.38); p.y += (to(mouse?.[1], r.top + r.height / 2) - p.y) * ease(.38); at.set(s, p); s.querySelectorAll('.eye').forEach((e) => pose(e, p.x, p.y, lid, Math.max(sleep, b))); });
    requestAnimationFrame(step); };
  requestAnimationFrame(step);
};
const eyesReady = document.fonts.load(`${WEIGHT} 40px ${FACE}`, 'sloth udi');
