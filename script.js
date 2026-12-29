'use strict';
{
  const $ = id => document.getElementById(id), root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width: 700px)');
  const signs = { play: 'M7 4.5v15L20 12z', pause: 'M6.5 5h4v14h-4zM13.5 5h4v14h-4z', next: 'M3 5.5v13L12 12zM12 5.5v13L21 12z', back: 'M21 5.5v13L12 12zM12 5.5v13L3 12z', sound: 'M4 9v6h4l6 5V4L8 9zM16.5 8.5a5 5 0 0 1 0 7l1.4 1.4a7 7 0 0 0 0-9.8z', mute: 'M4 9v6h4l6 5V4L8 9z', moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z' };
  let now = 0, playing = false, position = 0, startedAt = 0, volume = 70, muted = false, rows = [], chosen = 0;

  // Playing
  const place = () => playing ? position + (performance.now() - startedAt) / 1000 : position;
  const colors = song => ['ground', 'ink', 'panel', 'panel-ink', 'accent'].forEach((name, i) => root.style.setProperty('--' + name, song.colors[i]));
  const show = () => {
    const song = songs[now];
    [['title', song.title], ['artist', song.artist], ['cardTitle', song.title], ['cardArtist', song.artist]].forEach(([id, text]) => $(id).textContent = text);
    ['art', 'cover', 'label', 'mini'].forEach(id => song.square($(id)));
    $('sign').setAttribute('d', playing ? signs.pause : signs.play); $('toggle').setAttribute('aria-label', playing ? 'Pause' : 'Play');
    colors(song); document.querySelector('meta[name=theme-color]').content = song.colors[0];
    document.title = playing ? song.title + ' · TuneLite' : 'TuneLite'; wake();
  };
  const play = i => { if (i !== undefined) { if (i !== now) sweep(i); now = i; position = 0; } startedAt = performance.now(); playing = true; band.play(now, position); show(); };
  const pause = slowly => { position = place(); playing = false; band.stop(slowly); show(); };
  const toggle = () => playing ? pause() : play();
  const skip = by => play((now + by + songs.length) % songs.length);
  const loud = () => { band.turn(muted ? 0 : volume / 100); $('mute').textContent = muted ? 'unmute' : 'mute'; };

  // Searching. A slip of the finger is forgiven, as in the app.
  const plain = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, 'and').replace(/[^a-z0-9 ]/g, '').trim();
  // How many slips lie between two words; two swapped letters are one.
  const slips = (a, b) => {
    const table = [[...Array(b.length + 1).keys()]];
    for (let i = 1; i <= a.length; i++) {
      table[i] = [i];
      for (let j = 1; j <= b.length; j++) {
        table[i][j] = Math.min(table[i - 1][j] + 1, table[i][j - 1] + 1, table[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) table[i][j] = Math.min(table[i][j], table[i - 2][j - 2] + 1);
      }
    }
    return table[a.length][b.length];
  };
  const score = (word, text) => Math.max(...text.split(' ').map(w => w.startsWith(word) ? 3 : word.length > 3 && slips(word, w.length > word.length + 1 ? w.slice(0, word.length) : w) <= 1 + (word.length > 6) ? 2 : word.length > 2 && w.includes(word) ? 1 : 0));
  const orders = text => {
    const [, word, number] = text.match(/^([a-z]+)(?: (\d+))?$/) || []; if (!word) return [];
    const all = [
      ['pause', signs.pause, 'Pause', songs[now].title, () => playing && pause()], ['play', signs.play, 'Play', songs[now].title, () => playing || play()],
      ['next', signs.next, 'Next song', songs[(now + 1) % songs.length].title, () => skip(1)], ['previous', signs.back, 'Previous song', songs[(now + songs.length - 1) % songs.length].title, () => skip(-1)],
      ['mute', signs.mute, 'Mute', 'The music plays on without a sound', () => { muted = true; loud(); }], ['unmute', signs.sound, 'Unmute', 'Back to ' + volume + '%', () => { muted = false; loud(); }],
      ['volume', signs.sound, number ? 'Volume ' + Math.min(number, 100) + '%' : 'Volume', number ? 'It was ' + volume + '%' : 'Add a number, like 40', () => { if (!number) return true; volume = Math.min(+number, 100); muted = false; loud(); }],
      ['sleep', signs.moon, number ? 'Sleep in ' + number + ' minutes' : 'Sleep', 'On this page it takes three seconds', sleep],
    ];
    return all.filter(([name]) => word.length > 1 && name.startsWith(word) && (!number || name === 'volume' || name === 'sleep')).map(([, sign, title, about, run]) => ({ sign, title, about, run }));
  };
  const find = () => {
    const typed = $('field').value, text = plain(typed), words = text.split(' ').filter(w => w && !['the', 'by', 'and', 'a'].includes(w));
    const found = songs.map((song, i) => ({ song, i, points: words.reduce((sum, w) => { const s = Math.max(score(w, plain(song.title)) * 2, score(w, plain(song.artist))); return s ? sum + s : -99; }, 0) })).filter(r => r.points >= 0);
    if (text) found.sort((a, b) => b.points - a.points);
    rows = [...(text ? orders(text) : []), ...(text && !words.length ? [] : found).map(({ song, i }) => ({ song, title: song.title, about: song.artist, run: () => play(i) }))].slice(0, 5);
    chosen = 0;
    $('rows').replaceChildren(...rows.map((row, n) => {
      const line = document.createElement('div'), words = document.createElement('div'), title = document.createElement('b'), about = document.createElement('span'), key = document.createElement('kbd');
      let mark;
      if (row.song) { mark = document.createElement('canvas'); mark.width = mark.height = 76; row.song.square(mark); }
      else { mark = document.createElement('span'); mark.className = 'mark'; mark.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + row.sign + '"/></svg>'; }
      title.textContent = row.title; about.textContent = row.about; key.textContent = '↩'; words.append(title, about); line.append(mark, words, key);
      line.className = 'row'; line.id = 'row' + n; line.setAttribute('role', 'option');
      line.addEventListener('pointermove', () => choose(n)); line.addEventListener('click', () => { choose(n); go(); });
      return line;
    }));
    if (!rows.length) {
      const box = document.createElement('div'), a = document.createElement('b'), b = document.createElement('span'); box.className = 'none';
      a.textContent = 'In the app, “' + (typed.trim().length > 40 ? typed.trim().slice(0, 40) + '…' : typed.trim()) + '” would be playing by now'; b.textContent = 'This page only knows five songs. TuneLite searches Apple’s whole catalog and your own library.'; box.append(a, b); $('rows').append(box);
      $('say').textContent = b.textContent;
    }
    choose(0);
  };
  const choose = n => { chosen = n; [...$('rows').children].forEach((line, i) => { line.classList.toggle('on', i === n); if (line.id) line.setAttribute('aria-selected', i === n); }); if (rows[n]) $('field').setAttribute('aria-activedescendant', 'row' + n); else $('field').removeAttribute('aria-activedescendant'); };
  const go = () => { const row = rows[chosen]; if (!row) return; $('say').textContent = row.title; if (row.run() === true) return; $('field').value = ''; find(); };

  // The panel opens, closes and moves like the real one
  const open = yes => { $('panel').classList.toggle('away', !yes); $('open').hidden = yes; if (yes) { $('field').focus({ preventScroll: true }); } else { $('field').blur(); } wake(); };
  const isOpen = () => !$('panel').classList.contains('away');
  let moved = [0, 0], grip = null;
  const move = (x, y) => { moved = [x, y]; $('panel').style.translate = x + 'px ' + y + 'px'; };
  // It can be taken anywhere, but only a real pull moves it: a click stays a click.
  $('panel').addEventListener('pointerdown', e => {
    if (e.button || e.pointerType === 'touch' || narrow.matches || e.target.closest('button') || e.target === $('field') && $('field').value) return;
    grip = { x: e.clientX - moved[0], y: e.clientY - moved[1], fromX: e.clientX, fromY: e.clientY, pulls: false };
    if (e.target !== $('field')) e.preventDefault();
  });
  addEventListener('pointermove', e => {
    if (!grip) return;
    if (!grip.pulls) { if (Math.hypot(e.clientX - grip.fromX, e.clientY - grip.fromY) < 5) return; grip.pulls = true; $('panel').setPointerCapture(e.pointerId); $('panel').classList.add('held'); }
    e.preventDefault();
    const area = $('hero').getBoundingClientRect(), it = $('panel').getBoundingClientRect(), left = it.left - moved[0], top = it.top - moved[1];
    move(Math.min(Math.max(e.clientX - grip.x, area.left - left + 8), area.right - left - it.width - 8), Math.min(Math.max(e.clientY - grip.y, area.top - top + 8), area.bottom - top - it.height - 8));
  });
  ['pointerup', 'pointercancel'].forEach(name => addEventListener(name, () => {
    if (grip?.pulls) { $('panel').classList.remove('held'); addEventListener('click', stopClick, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stopClick, true), 0); }
    grip = null;
  }));
  const stopClick = e => { e.stopPropagation(); e.preventDefault(); };

  // Good night
  let nap = null, napping = false;
  function sleep() { napping = true; $('night').hidden = false; $('field').blur(); band.stop(3); nap = setTimeout(() => { if (playing) { pause(); } $('wake').focus(); }, 3000); }
  const rise = () => { if (!napping) return false; napping = false; clearTimeout(nap); $('night').hidden = true; if (playing) { position = place(); startedAt = performance.now(); band.play(now, position); } return true; };
  $('night').addEventListener('click', rise);

  $('toggle').addEventListener('click', toggle); $('next').addEventListener('click', () => skip(1)); $('open').addEventListener('click', () => open(true));
  $('field').addEventListener('input', () => { typing = 0; find(); });
  addEventListener('keydown', e => {
    if (napping) { if (!['Shift', 'Alt', 'Meta', 'Control'].includes(e.key)) { e.preventDefault(); rise(); } return; }
    if (e.code === 'Space' && e.altKey && e.shiftKey) { e.preventDefault(); if (!isOpen()) scrollTo({ top: 0 }); return open(!isOpen()); }
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
    const inField = document.activeElement === $('field'), onButton = document.activeElement?.closest?.('button, a');
    if (inField && e.key === 'ArrowDown' || inField && e.key === 'ArrowUp') { e.preventDefault(); if (rows.length) choose((chosen + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length); }
    else if (inField && e.key === 'Enter') { e.preventDefault(); go(); }
    else if (e.key === 'Escape') { if ($('field').value) { $('field').value = ''; find(); } else if (isOpen()) open(false); }
    else if (e.key.length === 1 && e.key !== ' ' && !inField) { scrollTo({ top: 0 }); open(true); } // The letter still lands in the field.
    else if (e.key === ' ' && !inField && !onButton && scrollY < innerHeight / 2) { e.preventDefault(); toggle(); }
  });

  // A click on an order types it into the panel, so everybody sees what happens
  let typing = 0;
  $('orders').addEventListener('click', async e => {
    const text = e.target.closest('button')?.textContent; if (!text) return;
    const mine = typing = Date.now(), wait = ms => new Promise(done => setTimeout(done, ms));
    scrollTo({ top: 0 }); $('panel').classList.remove('away'); $('open').hidden = true; $('field').value = ''; find();
    if (!playing) play(); // Something has to be playing before it can be told anything.
    await wait(still.matches ? 200 : 900);
    for (let i = 1; i <= text.length; i++) { if (typing !== mine) return; $('field').value = text.slice(0, i); find(); await wait(85); }
    await wait(650); if (typing === mine) go();
  });

  // The album on the desktop
  const wear = id => { ['cover', 'record', 'small', 'card'].forEach(name => $(name).classList.toggle('on', name === id)); $('looks').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.look === id)); };
  $('looks').addEventListener('click', e => { const look = e.target.closest('button')?.dataset.look; if (look) { wear(look); wake(); } });
  $('album').addEventListener('click', () => { scrollTo({ top: 0 }); open(true); });
  wear('record');

  // The wave: a picture seen through its bars, as on the desktop
  const chance = (a, b) => Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1, frames = 96;
  const dance = count => Array.from({ length: count }, (_, bar) => {
    const at = bar / (count - 1), out = []; let height = .1;
    for (let f = 0; f < frames * 2; f++) {
      const n = f % frames, time = n / frames * 2 * Math.PI, beat = n % 6, pulse = Math.exp(-beat * .6) * (Math.floor(n / 6) % 2 ? .68 : 1);
      const hills = [[.28 + .2 * Math.sin(time), .17, 1], [.66 + .22 * Math.sin(time * 2 + 2), .13, .95], [.5 + .42 * Math.sin(time * 3 + 4), .09, .75]].reduce((top, h) => Math.max(top, h[2] * Math.exp(-(((at - h[0]) / h[1]) ** 2))), 0);
      height = Math.max(Math.min(Math.max((.34 + 1.02 * hills) * (.46 + .54 * pulse) * (.8 + .2 * Math.sin(time * 2 + .6)) * (.55 + .6 * chance(bar, Math.floor(n / 2))), .1), 1), height * .84);
      if (f >= frames) out.push(height);
    }
    return out;
  });
  const rest = (bar, count, low) => low + .5 * Math.sin(Math.PI * bar / (count - 1)) ** .8 * (.35 + .65 * chance(bar, 7)) + (low > .2 ? .26 * chance(bar, 3) : 0);
  const waves = [{ canvas: $('wave'), wide: true, low: .3 }, { canvas: $('small'), low: .14 }].map(w => Object.assign(w, { seen: true, pointer: null }));
  const size = w => {
    const box = { width: w.canvas.offsetWidth, height: w.canvas.offsetHeight }, scale = Math.min(devicePixelRatio || 1, 2), count = w.wide && narrow.matches ? 13 : 23;
    w.canvas.width = Math.round(box.width * scale); w.canvas.height = Math.round(box.height * scale);
    if (w.count !== count) Object.assign(w, { count, dance: dance(count), heights: Array.from({ length: count }, (_, i) => rest(i, count, w.low)), joined: Array(count).fill(0), song: Array(count).fill(now) });
  };
  let sweepFrom = 0, sweeping = null;
  const sweep = i => { sweeping = i; sweepFrom = performance.now(); if (still.matches) { waves.forEach(w => w.song.fill(i)); sweeping = null; } };
  const draw = (w, time) => {
    const c = w.canvas.getContext('2d'), W = w.canvas.width, H = w.canvas.height, room = W / w.count, frame = place() * band.beat(now) * 6;
    let busy = false; const paths = new Map();
    for (let bar = 0; bar < w.count; bar++) {
      const list = w.dance[bar], a = Math.floor(frame) % frames, part = frame % 1;
      let to = playing && !still.matches ? list[a] * (1 - part) + list[(a + 1) % frames] * part : rest(bar, w.count, w.low);
      if (playing && w.wide) to = .16 + to * .84;
      // The big wave rises where the pointer is. The small one joins into the whole cover, as it does in the app.
      const near = w.pointer === null ? 0 : w.wide ? Math.exp(-((((bar + .5) / w.count - w.pointer) * w.count / 3) ** 2)) : 1;
      to += (1 - to) * near;
      if (sweeping !== null && w.song[bar] !== sweeping) { const t = time - sweepFrom - bar / w.count * 420; if (t > 0) to = 0; if (t > 150) w.song[bar] = sweeping; }
      const gap = (w.wide ? 0 : near) - w.joined[bar], rise = to - w.heights[bar];
      w.joined[bar] += gap * .2; w.heights[bar] += rise * (to === 0 ? .4 : .28); if (Math.abs(gap) > .002 || Math.abs(rise) > .002) busy = true;
      const width = room * (.71 + .29 * w.joined[bar]) + (w.joined[bar] > .97 ? 2 : 0), height = Math.max(H * w.heights[bar], Math.min(width, H * .05)), round = Math.min(width / 2 * (1 - w.joined[bar]), height / 2);
      const path = paths.get(w.song[bar]) || new Path2D(); paths.set(w.song[bar], path); path.roundRect(bar * room + (room - width) / 2, (H - height) / 2, width, height, round);
    }
    c.clearRect(0, 0, W, H);
    paths.forEach((path, i) => {
      const { wide, at } = songs[i]; c.save(); c.clip(path);
      if (w.wide && W > H * 1.2) { const s = Math.max(W / 1600, H / 900); c.drawImage(wide, (W - 1600 * s) / 2, (H - 900 * s) / 2, 1600 * s, 900 * s); }
      else c.drawImage(wide, Math.max(at - 360, 0), 90, 720, 720, 0, 0, W, H);
      c.restore();
    });
    return busy;
  };
  let asked = 0, turn = 0, lastTime = 0;
  const wake = () => { if (!asked) asked = requestAnimationFrame(tick); };
  function tick(time) {
    asked = 0; let busy = false;
    if (sweeping !== null && time - sweepFrom > 700) { waves.forEach(w => w.song.fill(sweeping)); sweeping = null; }
    waves.forEach(w => { if (w.seen && (w.wide || w.canvas.classList.contains('on')) && draw(w, time)) busy = true; });
    const share = Math.min(place() / songs[now].length, 1); $('line').style.transform = $('cardLine').style.transform = 'scaleX(' + share + ')';
    if (playing && !still.matches) { turn = (turn + Math.min(time - lastTime, 60) * .09) % 360; $('record').style.rotate = turn + 'deg'; }
    lastTime = time;
    if (playing || busy || sweeping !== null) wake();
  }
  setInterval(() => { if (playing && !napping && place() >= songs[now].length) skip(1); }, 500); // Also while the page is hidden.
  const look = new IntersectionObserver(seen => { seen.forEach(s => waves.find(w => w.canvas === s.target).seen = s.isIntersecting); wake(); }); waves.forEach(w => look.observe(w.canvas));
  const fit = new ResizeObserver(() => { waves.forEach(size); if (moved[0] || moved[1]) move(0, 0); wake(); });
  const point = (w, x) => { w.pointer = x; wake(); };
  $('stage').addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const box = waves[0].canvas.getBoundingClientRect(); point(waves[0], e.target.closest('.panel') ? null : (e.clientX - box.left) / box.width); });
  $('stage').addEventListener('pointerleave', () => point(waves[0], null));
  $('album').addEventListener('pointerenter', () => point(waves[1], .5)); $('album').addEventListener('pointerleave', () => point(waves[1], null));

  waves.forEach(size); fit.observe($('hero')); fit.observe($('small')); loud(); find(); show();
}
