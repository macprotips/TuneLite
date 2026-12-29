'use strict';
// One wave for the whole page. Its lines are always the same; scrolling only tells them where to stand:
// across the screen, around the record and the trackpad, and at last in one silent line.
const wave = (() => {
  const canvas = document.getElementById('wave'), c = canvas.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)');
  const TAU = Math.PI * 2, clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, ease = v => v * v * (3 - 2 * v), mix = (a, b, t) => a + (b - a) * t;
  const chance = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
  const noise = x => { const i = Math.floor(x); return mix(chance(i), chance(i + 1), ease(x - i)); };
  let W = 0, H = 0, count = 0, loud = [], places = [], pointer = null, energy = 0, lastScroll = scrollY, lastTime = 0, pointerMoved = false, taps = [], clock = 7, volume = .7, life = 0, moving = true, tint = { one: [255, 122, 102], two: [165, 64, 238] }, goal = tint, playing = false, beat = 2, asked = 0;

  // Where line `u` of 0…1 stands: middle, direction, length. `a` is how loud it is there.
  const across = (r, u, a) => [r.left + r.width * u, r.top + r.height * .52, Math.PI / 2, 3 + r.height * .97 * a * Math.sin(Math.PI * clamp(u * .94 + .03)) ** .5];
  const circle = (r, u, a) => { const t = u * TAU - Math.PI / 2 + scrollY * .0006, long = 5 + a * r.width * .34, R = r.width / 2 + 12 + long / 2; return [r.left + r.width / 2 + Math.cos(t) * R, r.top + r.height / 2 + Math.sin(t) * R, t, long]; };
  // Around a cover or a card with round corners
  const around = (r, u, a) => {
    const R = 24, w = r.width - 2 * R, h = r.height - 2 * R, arc = Math.PI / 2 * R, long = 5 + a * (W < 760 ? 44 : 84);
    const corner = (x, y, angle) => [x + Math.cos(angle) * R, y + Math.sin(angle) * R, angle];
    const sides = [[w, d => [r.left + R + d, r.top, -Math.PI / 2]], [arc, d => corner(r.right - R, r.top + R, -Math.PI / 2 + d / R)], [h, d => [r.right, r.top + R + d, 0]], [arc, d => corner(r.right - R, r.bottom - R, d / R)], [w, d => [r.right - R - d, r.bottom, Math.PI / 2]], [arc, d => corner(r.left + R, r.bottom - R, Math.PI / 2 + d / R)], [h, d => [r.left, r.bottom - R - d, Math.PI]], [arc, d => corner(r.left + R, r.top + R, Math.PI + d / R)]];
    let s = u * .999 * (2 * (w + h) + 4 * arc), k = 0; while (k < 7 && s > sides[k][0]) s -= sides[k++][0];
    const [x, y, t] = sides[k][1](s); return [x + Math.cos(t) * (12 + long / 2), y + Math.sin(t) * (12 + long / 2), t, long];
  };
  // The app's own wave: 23 bars. Here each of them is a bundle of lines.
  const bundles = (r, u, a, i) => {
    const each = count / 23, bar = Math.min(Math.floor(i / each), 22), at = (i - bar * each) / each, room = r.width * 1.16 / 23, mid = loud[Math.min(Math.round((bar + .5) * each), count - 1)], v = bar / 22;
    const p = [r.left - r.width * .08 + room * (bar + .145 + at * .71), r.top + r.height / 2, Math.PI / 2, r.height * Math.min(.1 + .5 * Math.sin(Math.PI * v) ** .8 * (.35 + .65 * chance(bar * 3.1)) + mid * .75, 1)]; p.lit = 1;
    const half = room * .355, off = Math.min(Math.abs(at + .5 / each - .5) * room * .71, half); p[3] = Math.max(p[3] - 2 * (half - Math.sqrt(half * half - off * off)), 2); return p; // With round ends
  };
  const styles = { record: ['disc', circle], cover: ['cover', around], card: ['card', around], bars: ['disc', bundles] }; let look = 'record', lookBefore = 'record', lookSince = -9999, lookAt = 1, lookRects = [];
  const blend = (p, q, t) => {
    let turn = (q[2] - p[2]) % Math.PI; if (turn > Math.PI / 2) turn -= Math.PI; if (turn < -Math.PI / 2) turn += Math.PI;
    const out = [mix(p[0], q[0], t), mix(p[1], q[1], t), p[2] + turn * t, mix(p[3], q[3], t)]; out.lit = mix(p.lit || 0, q.lit || 0, t); return out;
  };
  const album = (r, u, a, i) => {
    const t = ease(clamp(lookAt * 1.4 - u * .4)), q = styles[look][1](lookRects[1], u, a, i);
    return t < 1 ? blend(styles[lookBefore][1](lookRects[0], u, a, i), q, t) : q;
  };
  const silent = (r, u) => [r.left + r.width * u, r.top + r.height / 2, Math.PI / 2, 2];

  const rect = e => e.getBoundingClientRect(), $ = id => document.getElementById(id);
  const stages = [
    { of: () => rect($('open-sea')), stand: across },
    { of: () => rect($('disc')), stand: album },
    { of: () => rect($('glass')), stand: around },
    { of: () => rect($('silence')), stand: silent },
  ];

  const size = () => {
    const scale = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; canvas.width = W * scale; canvas.height = canvas.clientHeight * scale; c.setTransform(scale, 0, 0, scale, 0, 0);
    const n = W < 760 ? 116 : Math.min(Math.round(W / 6.4 / 4) * 4, 280); if (n !== count) { count = n; loud = Array(n).fill(0); }
    ask();
  };
  // There is no sound on this page. The lines move the way a song would move them: a drum on every beat,
  // a second one in between, and a melody that wanders. Paused, they stand still.
  const listen = (time, step) => {
    life += ((playing ? 1 : 0) - life) * .09 * step; clock += step / 60 * (life + energy * .8);
    const beats = clock * beat, kick = Math.exp(-(beats % 1) * 4.2), snare = Math.exp(-((beats + 1) % 2) * 3.4), hat = Math.exp(-(beats * 4 % 1) * 2), bar = Math.floor(beats * 2);
    const size = Math.sqrt(volume / .7); let rest = 0;
    taps = taps.filter(tap => time - tap < 1400);
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1), side = Math.abs(u - .5) * 2, grain = chance(i * 3.7);
      const calm = (.2 + .72 * noise(u * 5 + 1.5 + clock * .25) ** 1.5) * (.42 + .58 * noise(u * 38 - clock * .6)) * (.5 + .5 * grain);
      const drums = .5 * kick * Math.exp(-((side / .42) ** 2)) + .42 * snare * Math.exp(-(((side - .5) / .26) ** 2)) + .2 * hat * noise(u * 60 + bar);
      const tune = [0, 1, 2].reduce((sum, n) => sum + .62 * Math.exp(-(((u - .08 - .84 * noise(bar / 2 * .7 + n * 17)) / .055) ** 2)) * (1 - beats * 2 % 1 * .45), 0);
      let a = calm * (1 - life * .35) + life * (drums + tune + .1) * (.4 + .6 * chance(i * 1.9 + bar)) * (.65 + .35 * grain);
      a = a * size * (1 + energy * .9) + energy * .16 * noise(u * 24 + clock * 5);
      for (const tap of taps) { const age = (time - tap) / 1000; a += .5 * Math.exp(-(((side - age * 1.15) / .1) ** 2)) * (1 - age / 1.4) * (.4 + .6 * grain); }
      a = Math.min(a, 1); const change = a - loud[i]; rest = Math.max(rest, Math.abs(change)); loud[i] += change * Math.min((change > 0 ? .42 : .15) * step, 1);
    }
    moving = playing || life > .01 || energy > .01 || taps.length > 0 || rest > .002;
  };
  const line = (x, y, dx, dy, ink, seenAs) => { c.strokeStyle = 'rgba(' + ink + ',' + seenAs.toFixed(3) + ')'; c.beginPath(); c.moveTo(x - dx, y - dy); c.lineTo(x + dx, y + dy + .01); c.stroke(); };
  const draw = time => {
    asked = 0;
    const step = lastTime ? Math.min((time - lastTime) / 16.7, 3) : 1; lastTime = time;
    const speed = Math.abs(scrollY - lastScroll); lastScroll = scrollY; energy = Math.max(energy * .94 ** step, Math.min(speed / 70, 1)); if (still.matches) energy = 0;
    for (const k of ['one', 'two']) tint[k] = tint[k].map((v, i) => mix(v, goal[k][i], .06 * step));
    const tinting = tint.one.some((v, i) => Math.abs(v - goal.one[i]) > 1) || tint.two.some((v, i) => Math.abs(v - goal.two[i]) > 1);
    if (still.matches) { const was = playing; playing = false; listen(time, 3); playing = was; } else listen(time, step);

    // Between which two stages is the middle of the window?
    const seen = stages.map(s => { const r = s.of(); return { r, y: r.top + r.height / 2, stand: s.stand }; });
    let k = 0; while (k < seen.length - 2 && seen[k + 1].y < H / 2) k++;
    const from = seen[k], to = seen[k + 1], way = clamp(((H / 2 - from.y) / (to.y - from.y) - .24) / .5);
    lookAt = still.matches ? 1 : clamp((time - lookSince) / 900); lookRects = [lookBefore, look].map(l => rect($(styles[l][0])));

    c.clearRect(0, 0, W, H); c.lineCap = 'round';
    const thick = W < 760 ? 1.7 : 2.3;
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1), t = ease(clamp(way * 1.55 - Math.abs(u - .5) * 1.1)), a = loud[i];
      let p = t < 1 ? from.stand(from.r, u, a, i) : null; const q = t > 0 ? to.stand(to.r, u, a, i) : null;
      const both = p && q ? blend(p, q, t) : p || q; let [x, y, angle, long] = both;
      if (p && q) long *= 1 - Math.sin(t * Math.PI) * .35;
      if (pointer && !still.matches) long *= 1 + .7 * Math.exp(-(((x - pointer[0]) ** 2 + (y - pointer[1]) ** 2) / 14000));
      if (y < -long || y > H + long) continue;
      // Quiet lines are gray. Loud ones take the colors of the song.
      const hot = Math.max(clamp((a - .1) * 2.4), both.lit || 0), warm = clamp(1 - Math.abs(u - .5) * 1.9), quiet = k === 2 ? way : 0;
      const color = [0, 1, 2].map(n => Math.round(mix(mix(104, 226, quiet * t), mix(tint.two[n], tint.one[n], warm), hot * (1 - quiet * t))));
      const dx = Math.cos(angle) * long / 2, dy = Math.sin(angle) * long / 2, ink = color.join();
      // On the way from one place to the next they step back, so words stay easy to read.
      const seenAs = 1 - .72 * (p && q ? Math.sin(t * Math.PI) : 0);
      c.lineWidth = thick; line(x, y, dx, dy, ink, seenAs);
    }
    if (still.matches ? moving && !playing : moving || pointerMoved || tinting || lookAt < 1) ask(); else lastTime = 0;
    pointerMoved = false;
  };
  const ask = () => { if (!asked && !document.hidden) asked = requestAnimationFrame(draw); };
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  addEventListener('resize', size); addEventListener('scroll', ask, { passive: true }); document.addEventListener('visibilitychange', ask);
  addEventListener('pointermove', e => { pointer = e.pointerType === 'touch' ? null : [e.clientX, e.clientY]; pointerMoved = true; ask(); }, { passive: true }); document.documentElement.addEventListener('pointerleave', () => { pointer = null; ask(); });
  return {
    wear(name) { if (name === look) return; lookBefore = look; look = name; lookSince = performance.now(); ask(); },
    start() { size(); },
    tap() { taps.push(performance.now()); if (taps.length > 6) taps.shift(); ask(); },
    // Louder and quieter can only be seen here.
    turn(to) { volume = to; ask(); },
    play(on, song, perSecond) { playing = on; beat = perSecond; goal = { one: rgb(song.one), two: rgb(song.two) }; if (still.matches) tint = goal; ask(); },
  };
})();
