'use strict';
{
  const $ = id => document.getElementById(id), root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width: 760px)');
  const signs = { play: 'M7 4.5v15L20 12z', pause: 'M6.5 5h4v14h-4zM13.5 5h4v14h-4z', next: 'M3 5.5v13L12 12zM12 5.5v13L21 12z', back: 'M21 5.5v13L12 12zM12 5.5v13L3 12z', sound: 'M4 9v6h4l6 5V4L8 9zM16.5 8.5a5 5 0 0 1 0 7l1.4 1.4a7 7 0 0 0 0-9.8z', mute: 'M4 9v6h4l6 5V4L8 9z', moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z' };
  let now = 0, playing = false, position = 0, startedAt = 0, volume = 70, muted = false, rows = [], chosen = 0;

  // Playing
  const place = () => playing ? position + (performance.now() - startedAt) / 1000 : position;
  const show = () => {
    const song = songs[now];
    $('title').textContent = song.title; $('artist').textContent = song.artist; $('cardTitle').textContent = song.title; $('cardArtist').textContent = song.artist;
    ['art', 'label', 'cover', 'mini'].forEach(id => song.square($(id)));
    $('sign').setAttribute('d', playing ? signs.pause : signs.play); $('toggle').setAttribute('aria-label', playing ? 'Pause' : 'Play');
    root.style.setProperty('--one', song.one); root.style.setProperty('--two', song.two); wave.play(playing, song, song.beat);
    document.title = playing ? song.title + ' · TuneLite' : 'TuneLite'; run();
  };
  const play = i => { if (i !== undefined) { now = i; position = 0; } startedAt = performance.now(); playing = true; show(); };
  const pause = () => { position = place(); playing = false; show(); };
  const toggle = () => playing ? pause() : play();
  const skip = by => play((now + by + songs.length) % songs.length);
  const loud = () => wave.turn(muted ? 0 : volume / 100);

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
      ['mute', signs.mute, 'Mute', 'The wave goes flat', () => { muted = true; loud(); }], ['unmute', signs.sound, 'Unmute', 'Back to ' + volume + '%', () => { muted = false; loud(); }],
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
  const open = yes => { $('panel').classList.toggle('away', !yes); $('open').hidden = yes; if (yes) { $('field').focus({ preventScroll: true }); } else { $('field').blur(); } };
  const near = () => { const r = $('stage').getBoundingClientRect(); return r.top < innerHeight * .6 && r.bottom > innerHeight * .4; };
  const come = () => { if (!near()) $('stage').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'center' }); };
  const isOpen = () => !$('panel').classList.contains('away');
  let moved = [0, 0], grip = null;
  const move = (x, y) => { moved = [x, y]; $('panel').style.translate = $('open').style.translate = x + 'px ' + y + 'px'; };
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
    const area = $('stage').getBoundingClientRect(), it = $('panel').getBoundingClientRect(), left = it.left - moved[0], top = it.top - moved[1];
    move(Math.min(Math.max(e.clientX - grip.x, area.left - left + 8), area.right - left - it.width - 8), Math.min(Math.max(e.clientY - grip.y, area.top - top + 8), area.bottom - top - it.height - 8));
  });
  ['pointerup', 'pointercancel'].forEach(name => addEventListener(name, () => {
    if (grip?.pulls) { $('panel').classList.remove('held'); addEventListener('click', stopClick, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stopClick, true), 0); }
    grip = null;
  }));
  const stopClick = e => { e.stopPropagation(); e.preventDefault(); };

  // Good night
  let nap = null, napping = false;
  function sleep() { napping = true; $('night').hidden = false; $('field').blur(); nap = setTimeout(() => { if (playing) { pause(); } $('wake').focus(); }, 3000); }
  const rise = () => { if (!napping) return false; napping = false; clearTimeout(nap); $('night').hidden = true; if (playing) { position = place(); startedAt = performance.now(); } return true; };
  $('night').addEventListener('click', rise);

  $('toggle').addEventListener('click', toggle); $('next').addEventListener('click', () => skip(1)); $('open').addEventListener('click', () => open(true));
  $('field').addEventListener('input', () => { wave.tap(); find(); });
  addEventListener('keydown', e => {
    if (napping) { if (!['Shift', 'Alt', 'Meta', 'Control'].includes(e.key)) { e.preventDefault(); rise(); } return; }
    if (e.code === 'Space' && e.altKey && e.shiftKey) { e.preventDefault(); const yes = !isOpen() || !near(); if (yes) come(); return open(yes); }
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
    const inField = document.activeElement === $('field'), onButton = document.activeElement?.closest?.('button, a');
    if (inField && e.key === 'ArrowDown' || inField && e.key === 'ArrowUp') { e.preventDefault(); if (rows.length) choose((chosen + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length); }
    else if (inField && e.key === 'Enter') { e.preventDefault(); go(); }
    else if (e.key === 'Escape') { if ($('field').value) { $('field').value = ''; find(); } else if (isOpen()) open(false); }
    else if (e.key.length === 1 && e.key !== ' ' && !inField) { come(); open(true); } // The letter still lands in the field.
    else if (e.key === ' ' && !inField && !onButton ) { e.preventDefault(); toggle(); }
  });

  // The album on the desktop, in all its styles
  const wear = look => { ['record', 'cover', 'card', 'bars'].forEach(id => $(id).classList.toggle('on', id === look)); $('looks').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.look === look)); wave.wear(look); };
  $('looks').addEventListener('click', e => { const look = e.target.closest('button')?.dataset.look; if (look) wear(look); });
  $('disc').addEventListener('click', () => { come(); open(true); });

  // The trackpad. The fingers come by themselves while it is in view, and at once when it is clicked.
  const hands = { 4: [[30, 53], [43, 37], [57, 34], [71, 45]], 5: [[21, 74], [33, 47], [46, 32], [60, 30], [74, 42]] };
  let fingers = 4, times = 1, gesture = 0, inView = false;
  const wait = ms => new Promise(done => setTimeout(done, ms));
  const setHand = () => [...$('glass').children].forEach((dot, i) => { const spot = hands[fingers][i]; dot.classList.toggle('on', !!spot); if (spot) { dot.style.setProperty('--x', spot[0]); dot.style.setProperty('--y', spot[1]); } });
  const tapPad = async () => {
    const mine = ++gesture, gone = () => mine !== gesture;
    $('pad').classList.remove('down'); $('mini-search').classList.remove('on'); await wait(320); if (gone()) return;
    for (let n = 0; n < times; n++) {
      $('pad').classList.add('down'); wave.tap(); await wait(190); if (gone()) return;
      $('pad').classList.remove('down'); if (n + 1 < times) await wait(190); if (gone()) return;
    }
    $('mini-search').classList.add('on'); await wait(2600); if (gone()) return;
    if (still.matches) return; // Shown once is enough there.
    $('mini-search').classList.remove('on'); await wait(1300); if (!gone() && inView) tapPad();
  };
  $('taps').addEventListener('click', e => { const button = e.target.closest('button'); if (!button) return; fingers = +button.dataset.fingers; times = +button.dataset.times; setGesture(); tapPad(); });
  const setGesture = () => { $('taps').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.fingers === fingers && +b.dataset.times === times)); setHand(); };
  $('pad').addEventListener('click', tapPad); setGesture();
  new IntersectionObserver(([entry]) => { const now = entry.isIntersecting; if (now === inView) return; inView = now; if (now) tapPad(); else { gesture++; $('pad').classList.remove('down'); $('mini-search').classList.remove('on'); } }, { threshold: .9 }).observe($('glass'));

  const share = () => Math.min(place() / songs[now].length, 1);
  const turn = () => { $('record').style.rotate = (scrollY * .12 + place() * 40) % 360 + 'deg'; $('line').style.transform = $('cardLine').style.transform = 'scaleX(' + share() + ')'; };
  const run = () => { turn(); if (playing && !still.matches) requestAnimationFrame(run); };
  addEventListener('scroll', () => { if (!playing) turn(); }, { passive: true });
  setInterval(() => { if (playing && !napping && place() >= songs[now].length) skip(1); }, 500); // Also while the page is hidden.
  addEventListener('resize', () => { if (moved[0] || moved[1]) move(0, 0); });

  loud(); find(); show(); wave.start(); wear('record');
}
