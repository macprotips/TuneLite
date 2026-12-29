'use strict';
// Five small tunes, played by the browser itself. Nothing is loaded.
const band = (() => {
  // Chords as notes, one per bar; 16 steps to a bar. `lead` picks notes of the chord, `-` rests.
  const tunes = [
    { bpm: 92, chords: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 64, 67], [55, 59, 62, 69]], lead: '0-2-3--1-2--3---', kick: 'x-----x-x-------', snare: '----x-------x---', hat: '--x---x---x---x-', wave: 'triangle', soft: 1 },
    { bpm: 104, chords: [[50, 57, 60, 65], [50, 57, 60, 65], [55, 58, 62, 65], [57, 61, 64, 67]], lead: '3--2--0-3--1----', kick: 'x---x---x---x---', snare: '----x-------x--x', hat: '--x---x---x---x-', wave: 'square', soft: .45 },
    { bpm: 118, chords: [[48, 55, 60, 64], [53, 57, 60, 65], [55, 59, 62, 67], [53, 57, 60, 65]], lead: '0--1--2-3--2-1--', kick: 'x--x--x-x--x--x-', snare: '---x--x----x--x-', hat: 'x-x-x-x-x-x-x-x-', wave: 'triangle', soft: 1 },
    { bpm: 76, chords: [[52, 59, 64, 68], [49, 56, 61, 64], [57, 61, 64, 68], [59, 63, 66, 71]], lead: '0---2---3---1-2-', kick: 'x---------------', snare: '----------------', hat: '--------x-------', wave: 'sine', soft: 1.3 },
    { bpm: 126, chords: [[50, 57, 62, 66], [57, 61, 64, 69], [47, 54, 59, 62], [55, 59, 62, 67]], lead: '3-2-3-0-3-2-1-0-', kick: 'x---x---x---x---', snare: '----x-------x---', hat: '--x---x---x---xx', wave: 'triangle', soft: .9 },
  ];
  let ctx, out, ear, song, noise, timer, tune = tunes[0], from = 0, step = 0, volume = .6;

  const wake = () => {
    if (ctx) return ctx.resume();
    ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = volume;
    const press = ctx.createDynamicsCompressor(); ear = ctx.createAnalyser(); ear.fftSize = 512; ear.smoothingTimeConstant = .72; out.connect(press).connect(ear).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate / 4, ctx.sampleRate); const data = noise.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    ctx.resume();
  };
  const voice = (at, long, loud, attack = .005) => { const g = ctx.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + attack); g.gain.exponentialRampToValueAtTime(.0004, at + long); g.connect(song); return g; };
  const tone = (at, note, long, loud, wave, attack) => { const o = ctx.createOscillator(); o.type = wave; o.frequency.value = 440 * 2 ** ((note - 69) / 12); o.connect(voice(at, long, loud, attack)); o.start(at); o.stop(at + long); return o; };
  const hiss = (at, long, loud, low) => { const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(); n.buffer = noise; f.type = 'highpass'; f.frequency.value = low; n.connect(f).connect(voice(at, long, loud, .001)); n.start(at); n.stop(at + long); };
  const strike = (n, at) => {
    const s = n % 16, bar = Math.floor(n / 16), chord = tune.chords[bar % 4], beat = 60 / tune.bpm, pick = tune.lead[(s + (bar % 8 > 3 ? 2 : 0)) % 16];
    if (s === 0) chord.forEach(note => tone(at, note + 12, beat * 4.2, .035, 'triangle', .25));
    if (s === 0 || s === 6 || s === 10) tone(at, chord[0] - 12, beat * 1.1, .26, 'triangle');
    if (pick !== '-') { tone(at, chord[pick] + 24, .5 * tune.soft + .16, .13 * (tune.wave === 'square' ? .4 : 1), tune.wave); tone(at + beat * .75, chord[pick] + 24, .4, .03, 'sine'); }
    if (tune.kick[s] === 'x') { const o = tone(at, 40, .22, .5, 'sine'); o.frequency.setValueAtTime(140, at); o.frequency.exponentialRampToValueAtTime(42, at + .12); }
    if (tune.snare[s] === 'x') hiss(at, .13, .14, 1500);
    if (tune.hat[s] === 'x') hiss(at, .045, .06, 7500);
  };
  const fill = () => {
    const length = 15 / tune.bpm, ahead = document.hidden ? 1.6 : .15; // A hidden page gets its turn only once a second.
    while (from + step * length < ctx.currentTime + ahead) { const at = from + step * length; if (at > ctx.currentTime - .02) strike(step, Math.max(at, ctx.currentTime)); step++; }
  };
  return {
    play(i, position) {
      wake(); this.stop(); tune = tunes[i]; song = ctx.createGain(); song.connect(out);
      from = ctx.currentTime + .06 - position; step = Math.ceil(position / (15 / tune.bpm)); fill(); timer = setInterval(fill, 40);
    },
    stop(slowly = .05) { clearInterval(timer); if (!song) return; const old = song; song = null; old.gain.setTargetAtTime(0, ctx.currentTime, slowly / 3); setTimeout(() => old.disconnect(), slowly * 1000 + 150); },
    turn(to) { volume = to * to; if (ctx) out.gain.setTargetAtTime(volume, ctx.currentTime, .03); },
    // How loud each pitch is right now. False when there is nothing to hear.
    hear(list) { if (!ear || !volume) return false; ear.getByteFrequencyData(list); return true; },
    beat: i => tunes[i].bpm / 60,
  };
})();
