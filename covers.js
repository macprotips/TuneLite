'use strict';
// Five made-up songs. Their covers are drawn from waves too.
const songs = (() => {
  const S = 400, TAU = Math.PI * 2;
  const blend = (c, one, two, down = true) => { const g = c.createLinearGradient(0, 0, down ? 0 : S, S); g.addColorStop(0, one); g.addColorStop(1, two); return g; };
  const covers = {
    // Lines of water, closer and closer to the shore
    ridges(c, ink) {
      c.lineWidth = 3.4;
      for (let row = 0; row < 17; row++) {
        const y = 86 + row * 17; c.beginPath();
        for (let x = 40; x <= 360; x += 3) { const near = Math.exp(-(((x - 200) / 62) ** 2)), h = near * (30 + 26 * Math.abs(Math.sin(x * .09 + row * 1.7) * Math.sin(x * .047 - row * .8))); c.lineTo(x, y - h); }
        c.fillStyle = '#0d0d10'; c.fill(); c.strokeStyle = ink; c.stroke();
      }
    },
    rings(c, ink) { c.strokeStyle = ink; for (let i = 0; i < 15; i++) { c.lineWidth = 2 + i * .42; c.beginPath(); c.arc(200 + i * 5.5, 200 - i * 3, 14 + i * 13.5, 0, TAU); c.stroke(); } },
    bars(c, ink) { c.fillStyle = ink; for (let i = 0; i < 15; i++) { const x = 47 + i * 21, h = Math.sqrt(Math.max(154 ** 2 - (x + 7 - 200) ** 2, 0)); c.beginPath(); c.roundRect(x, 200 - h, 14, h * 2, 7); c.fill(); } },
    dots(c, ink) { c.fillStyle = ink; for (let x = 0; x < 15; x++) for (let y = 0; y < 15; y++) { const d = Math.hypot(x - 7, y - 7), r = 1.6 + 8.6 * (.5 + .5 * Math.cos(d * 1.02 - .4)) ** 1.5; c.beginPath(); c.arc(46 + x * 22, 46 + y * 22, r, 0, TAU); c.fill(); } },
    weave(c, ink) { c.strokeStyle = ink; c.lineWidth = 2.6; for (let i = 0; i < 26; i++) { c.beginPath(); for (let x = 0; x <= S; x += 5) c.lineTo(x, 200 + Math.sin(x / S * TAU * 1.05 + i * .11) * (165 - i * 12.4)); c.stroke(); } },
  };
  return [
    { title: 'Low Tide', beat: 1.55, artist: 'Marea Norte', length: 168, cover: 'ridges', one: '#ff7a66', two: '#a540ee' },
    { title: 'Night Signal', beat: 1.75, artist: 'Halden', length: 192, cover: 'rings', one: '#7fdcff', two: '#3a63ff' },
    { title: 'Afterglow', beat: 1.95, artist: 'Ivory Relay', length: 154, cover: 'bars', one: '#ffd27a', two: '#ff5a36' },
    { title: 'Slow Orbit', beat: 1.25, artist: 'Okta Vale', length: 201, cover: 'dots', one: '#b9f7d8', two: '#1fa58f' },
    { title: 'Red Shift', beat: 2.1, artist: 'Nera Sol', length: 176, cover: 'weave', one: '#ffa3c4', two: '#ef2f55' },
  ].map(song => {
    const own = document.createElement('canvas'); own.width = own.height = S; const c = own.getContext('2d');
    c.fillStyle = '#0d0d10'; c.fillRect(0, 0, S, S); c.lineCap = c.lineJoin = 'round'; covers[song.cover](c, blend(c, song.one, song.two));
    song.square = canvas => canvas.getContext('2d').drawImage(own, 0, 0, canvas.width, canvas.height);
    return song;
  });
})();
