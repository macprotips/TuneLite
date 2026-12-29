'use strict';
// One wave for the whole page. Its lines are always the same; scrolling only tells them where to stand:
// across the screen, around the search panel, around the record, in the lanes of the queue, and at last in one silent line.
const wave = (() => {
  const canvas = document.getElementById('wave'), c = canvas.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)');
  const TAU = Math.PI * 2, clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, ease = v => v * v * (3 - 2 * v), mix = (a, b, t) => a + (b - a) * t;
  const chance = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
  const noise = x => { const i = Math.floor(x); return mix(chance(i), chance(i + 1), ease(x - i)); };
  let W = 0, H = 0, count = 0, loud = [], places = [], pointer = null, energy = 0, lastScroll = scrollY, lastTime = 0, taps = [], heard = new Uint8Array(256), tint = { one: [255, 122, 102], two: [165, 64, 238] }, goal = tint, playing = false, beat = 2, share = () => 0, asked = 0;

  // Where line `u` of 0…1 stands: middle, direction, length. `a` is how loud it is there.
  const across = (r, u, a) => [r.left + r.width * u, r.top + r.height * .52, Math.PI / 2, 3 + r.height * .94 * a * Math.sin(Math.PI * clamp(u * .94 + .03)) ** .75];
  const around = (r, u, a) => {
    const R = 24, w = r.width - 2 * R, h = r.height - 2 * R, arc = Math.PI / 2 * R, far = 13, long = 5 + a * (W < 760 ? 34 : 104);
    let s = (u + .125) % 1 * (2 * (w + h) + 4 * arc), x, y, t;
    const sides = [[w, d => [r.left + R + d, r.top, -Math.PI / 2]], [arc, d => corner(r.right - R, r.top + R, -Math.PI / 2 + d / R)], [h, d => [r.right, r.top + R + d, 0]], [arc, d => corner(r.right - R, r.bottom - R, d / R)], [w, d => [r.right - R - d, r.bottom, Math.PI / 2]], [arc, d => corner(r.left + R, r.bottom - R, Math.PI / 2 + d / R)], [h, d => [r.left, r.bottom - R - d, Math.PI]], [arc, d => corner(r.left + R, r.top + R, Math.PI + d / R)]];
    const corner = (cx, cy, angle) => [cx + Math.cos(angle) * R, cy + Math.sin(angle) * R, angle];
    for (const [length, at] of sides) { if (s <= length) { [x, y, t] = at(s); break; } s -= length; }
    if (x === undefined) [x, y, t] = [r.left + R, r.top, -Math.PI / 2];
    return [x + Math.cos(t) * (far + long / 2), y + Math.sin(t) * (far + long / 2), t, long];
  };
  const circle = (r, u, a) => { const t = u * TAU - Math.PI / 2 + scrollY * .0006, long = 5 + a * r.width * .34, R = r.width / 2 + 12 + long / 2; return [r.left + r.width / 2 + Math.cos(t) * R, r.top + r.height / 2 + Math.sin(t) * R, t, long]; };
  const lanes = (all, u, a, i) => {
    const each = count / all.length, lane = Math.min(Math.floor(i / each), all.length - 1), v = (i - lane * each) / (each - 1), r = all[lane];
    // A recorded song: it doesn't dance, it is simply there.
    const tall = (v, n) => 3 + r.height * ((.1 + .9 * noise(v * 11 + lane * 31) * (.4 + .6 * chance(n + lane * 7)) * (.45 + .55 * Math.min(Math.sin(Math.PI * clamp(v)) * 2.4, 1))) * .95 + a * .1);
    return [r.left + r.width * (v * .985 + .0075), r.top + r.height / 2, Math.PI / 2, tall(v, i), lane, v, r.width / each, [tall(v, i + 500), tall(v, i + 900)]];
  };
  const silent = (r, u) => [r.left + r.width * u, r.top + r.height / 2, Math.PI / 2, 2];

  const rect = e => e.getBoundingClientRect(), $ = id => document.getElementById(id);
  const stages = [
    { of: () => rect($('open-sea')), stand: across },
    { of: () => rect($('panel')), stand: around },
    { of: () => rect($('disc')), stand: circle },
    { of: () => [...document.querySelectorAll('#lanes i')].map(rect), stand: lanes, middle: r => (r[0].top + r[r.length - 1].bottom) / 2 },
    { of: () => rect($('silence')), stand: silent },
  ];

  const size = () => {
    const scale = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; canvas.width = W * scale; canvas.height = canvas.clientHeight * scale; c.setTransform(scale, 0, 0, scale, 0, 0);
    const n = W < 760 ? 116 : Math.min(Math.round(W / 6.4 / 4) * 4, 280); if (n !== count) { count = n; loud = Array(n).fill(0); }
    ask();
  };
  const listen = (time, step) => {
    const spoken = playing && band.hear(heard), t = still.matches ? 4 : time / 1000, pulse = playing && !still.matches ? Math.exp(-(time / 1000 * beat % 1) * 3.2) : 0;
    taps = taps.filter(tap => time - tap < 1400);
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1), side = Math.abs(u - .5) * 2, grain = chance(i * 3.7);
      let a = (.14 + .86 * noise(u * 5 + t * .22) ** 1.5) * (.42 + .58 * noise(u * 38 - t * .5)) * (.5 + .5 * grain);
      a *= 1 + energy * 1.5; a += energy * .22 * noise(u * 24 + t * 5);
      if (playing) a += (spoken ? (heard[3 + Math.floor(side ** 1.4 * 110)] / 255) ** 1.7 * .62 : 0) * (.45 + .55 * grain) + pulse * .2 * noise(u * 14 + Math.floor(t * beat) * 9.3);
      for (const tap of taps) { const age = (time - tap) / 1000; a += .5 * Math.exp(-(((side - age * 1.15) / .1) ** 2)) * (1 - age / 1.4) * (.4 + .6 * grain); }
      a = Math.min(a, 1); loud[i] += (a - loud[i]) * (a > loud[i] ? .4 : .13) * step;
    }
  };
  const line = (x, y, dx, dy, ink, seenAs) => { c.strokeStyle = 'rgba(' + ink + ',' + seenAs.toFixed(3) + ')'; c.beginPath(); c.moveTo(x - dx, y - dy); c.lineTo(x + dx, y + dy + .01); c.stroke(); };
  const draw = time => {
    asked = 0;
    const step = Math.min((time - lastTime) / 16.7, 3); lastTime = time;
    const speed = Math.abs(scrollY - lastScroll); lastScroll = scrollY; energy = Math.max(energy * .94 ** step, Math.min(speed / 70, 1)); if (still.matches) energy = 0;
    for (const k of ['one', 'two']) tint[k] = tint[k].map((v, i) => mix(v, goal[k][i], .06 * step));
    listen(time, still.matches ? 3 : step);

    // Between which two stages is the middle of the window?
    const seen = stages.map(s => { const r = s.of(); return { r, y: s.middle ? s.middle(r) : r.top + r.height / 2, stand: s.stand }; });
    let k = 0; while (k < seen.length - 2 && seen[k + 1].y < H / 2) k++;
    const from = seen[k], to = seen[k + 1], way = clamp(((H / 2 - from.y) / (to.y - from.y) - .24) / .5);
    const now = share(), lanesOn = k === 3 ? 1 - way : k === 2 ? way : 0;

    c.clearRect(0, 0, W, H); c.lineCap = 'round';
    const thick = W < 760 ? 1.7 : 2.3;
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1), t = ease(clamp(way * 1.55 - Math.abs(u - .5) * 1.1)), a = loud[i];
      let p = t < 1 ? from.stand(from.r, u, a, i) : null; const q = t > 0 ? to.stand(to.r, u, a, i) : null;
      let [x, y, angle, long] = p || q;
      if (p && q) {
        let turn = (q[2] - p[2]) % Math.PI; if (turn > Math.PI / 2) turn -= Math.PI; if (turn < -Math.PI / 2) turn += Math.PI;
        const lift = Math.sin(t * Math.PI); x = mix(p[0], q[0], t); y = mix(p[1], q[1], t); angle = p[2] + turn * t; long = mix(p[3], q[3], t) * (1 - lift * .35);
      }
      if (pointer && !still.matches) long *= 1 + .7 * Math.exp(-(((x - pointer[0]) ** 2 + (y - pointer[1]) ** 2) / 14000));
      if (y < -long || y > H + long) continue;
      // Quiet lines are gray. Loud ones, and what has been played in the queue, take the colors of the song.
      const spot = q && q.length > 4 ? q : p && p.length > 4 ? p : null, played = spot && (spot[4] === 0 && spot[5] <= now) ? lanesOn : 0;
      const hot = Math.max(clamp((a - .1) * 2.4) * (1 - lanesOn), played), warm = clamp(1 - Math.abs(u - .5) * 1.9), quiet = k === 3 ? way : 0;
      const color = [0, 1, 2].map(n => Math.round(mix(mix(104, 226, quiet * t), mix(tint.two[n], tint.one[n], warm), hot * (1 - quiet * t))));
      const dx = Math.cos(angle) * long / 2, dy = Math.sin(angle) * long / 2, ink = color.join();
      // On the way from one place to the next they step back, so words stay easy to read.
      const seenAs = 1 - .72 * (p && q ? Math.sin(t * Math.PI) : 0);
      c.lineWidth = thick; line(x, y, dx, dy, ink, seenAs);
      // In the queue every line splits into three: four songs need more of them than one wave.
      if (lanesOn > .02 && spot) for (const side of [-1, 1]) {
        const wide = spot[6] / 3 * side, tall = (mix(spot[3], spot[7][side > 0 ? 1 : 0], .8)) / 2, lit = spot[4] === 0 && spot[5] + side * .004 <= now;
        line(x + wide * lanesOn, y, 0, mix(Math.abs(dy), tall, lanesOn), lit ? ink : '104,104,104', seenAs * lanesOn);
      }
    }
    if (!still.matches) ask();
  };
  const ask = () => { if (!asked && !document.hidden) asked = requestAnimationFrame(draw); };
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  addEventListener('resize', size); addEventListener('scroll', ask, { passive: true }); document.addEventListener('visibilitychange', ask);
  addEventListener('pointermove', e => { pointer = e.pointerType === 'touch' ? null : [e.clientX, e.clientY]; ask(); }, { passive: true }); document.documentElement.addEventListener('pointerleave', () => pointer = null);
  return {
    start(progress) { share = progress; size(); },
    tap() { taps.push(performance.now()); if (taps.length > 6) taps.shift(); ask(); },
    play(on, song, perSecond) { playing = on; beat = perSecond; goal = { one: rgb(song.one), two: rgb(song.two) }; if (still.matches) tint = goal; ask(); },
  };
})();
