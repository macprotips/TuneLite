'use strict';
// The five made-up covers. Each is painted as a wide picture; `at` is where its square is cut out.
const songs = (() => {
  const shape = (c, fill, points) => { c.fillStyle = fill; c.beginPath(); points.forEach(p => p.length === 2 ? c.lineTo(...p) : c.bezierCurveTo(...p)); c.closePath(); c.fill(); };
  const disc = (c, fill, x, y, r) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const box = (c, fill, x, y, w, h, r = 0) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const fade = (c, y0, y1, ...colors) => { const g = c.createLinearGradient(0, y0, 0, y1); colors.forEach((k, i) => g.addColorStop(i / (colors.length - 1), k)); return g; };
  const chance = n => { const v = Math.sin(n * 78.233) * 43758.5453; return v - Math.floor(v); };

  const tide = c => {
    box(c, fade(c, 0, 520, '#ff5f57', '#ff9a6e', '#ffc58a'), 0, 0, 1600, 900);
    disc(c, '#ffb27c', 330, 430, 300); disc(c, '#fff0c9', 330, 430, 215);
    shape(c, '#e0567c', [[1000, 520], [1100, 420, 1180, 330, 1290, 300], [1400, 270, 1500, 330, 1600, 300], [1600, 520]]);
    shape(c, '#b83a86', [[1180, 520], [1270, 430, 1370, 410, 1450, 400], [1520, 390, 1560, 420, 1600, 400], [1600, 520]]);
    box(c, fade(c, 500, 900, '#a13bc4', '#5a1f9c', '#3a1273'), 0, 500, 1600, 400);
    for (let i = 0; i < 9; i++) { const w = 380 - i * 26 + chance(i) * 90; box(c, i % 2 ? '#ffd9a0' : '#ff9d86', 330 - w / 2 + chance(i + 5) * 30, 522 + i * 40, w, 11 + i, 9); }
    for (let i = 0; i < 16; i++) box(c, 'rgb(255 160 200 / .28)', 640 + chance(i) * 900, 540 + chance(i + 40) * 330, 90 + chance(i + 9) * 130, 9, 5);
    shape(c, '#fff3e2', [[1300, 270], [1300, 610], [1130, 610], [1190, 520, 1260, 400, 1300, 270]]);
    shape(c, '#ffc2a8', [[1316, 330], [1370, 420, 1410, 520, 1430, 610], [1316, 610]]);
    shape(c, '#2c0d55', [[1090, 630], [1470, 630], [1440, 690, 1400, 710, 1360, 710], [1200, 710], [1150, 710, 1110, 680, 1090, 630]]);
  };
  const bus = c => {
    box(c, fade(c, 0, 700, '#0b5a55', '#1b8a78', '#6cc7a0'), 0, 0, 1600, 900);
    for (let i = 0; i < 60; i++) disc(c, '#d9fff0', chance(i) * 1600, chance(i + 99) * 380, 2 + chance(i + 7) * 4);
    disc(c, '#ffb3cb', 1290, 250, 170); disc(c, '#ff8fb3', 1240, 210, 34); disc(c, '#ff8fb3', 1350, 300, 48); disc(c, '#ff8fb3', 1300, 160, 18);
    shape(c, '#13705f', [[0, 520], [180, 380, 330, 360, 520, 470], [760, 600, 980, 400, 1180, 440], [1380, 480, 1500, 540, 1600, 470], [1600, 900], [0, 900]]);
    shape(c, '#0d5147', [[0, 620], [300, 540, 560, 620, 800, 610], [1100, 600, 1330, 560, 1600, 640], [1600, 900], [0, 900]]);
    box(c, '#08332d', 0, 730, 1600, 170); for (let i = 0; i < 9; i++) box(c, '#ffd3e0', 30 + i * 190, 815, 100, 12, 6);
    box(c, '#ff7ba6', 90, 420, 560, 310, 44); box(c, '#e2588a', 90, 620, 560, 110, [0, 0, 44, 44]); box(c, '#ffe9a8', 126, 460, 400, 120, 18); box(c, '#ffe9a8', 548, 460, 76, 210, 18);
    [222, 322, 422].forEach(x => box(c, '#ff7ba6', x, 460, 14, 120)); disc(c, '#0d5147', 175, 552, 26); box(c, '#0d5147', 145, 565, 60, 15, 7); disc(c, '#0d5147', 375, 548, 26); box(c, '#0d5147', 342, 564, 66, 16, 7);
    box(c, '#fff6d4', 622, 640, 30, 34, 10); shape(c, 'rgb(255 246 212 / .26)', [[652, 640], [1060, 730], [1060, 800], [652, 676]]);
    [210, 530].forEach(x => { disc(c, '#062621', x, 735, 56); disc(c, '#9fd9c4', x, 735, 24); });
  };
  const citrus = c => {
    box(c, '#ff7a1a', 0, 0, 1600, 900);
    shape(c, '#f2620c', [[0, 560], [400, 420, 700, 760, 1100, 620], [1300, 550, 1450, 480, 1600, 540], [1600, 900], [0, 900]]);
    const slice = (x, y, r, turn, rind, flesh, light) => {
      disc(c, 'rgb(150 40 0 / .35)', x + r * .09, y + r * .12, r); disc(c, rind, x, y, r); disc(c, '#fff3d0', x, y, r * .9);
      for (let i = 0; i < 9; i++) { const a = turn + i * Math.PI * 2 / 9, b = a + Math.PI * 2 / 9; c.save(); c.translate(x + Math.cos((a + b) / 2) * r * .1, y + Math.sin((a + b) / 2) * r * .1); c.fillStyle = i % 3 ? flesh : light; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r * .7, a + .07, b - .07); c.closePath(); c.fill(); c.restore(); }
    };
    const leaf = (x, y, s, turn) => { c.save(); c.translate(x, y); c.rotate(turn); c.scale(s, s); shape(c, '#1f7a3a', [[0, 0], [60, -90, 190, -90, 260, 0], [190, 90, 60, 90, 0, 0]]); shape(c, '#38a052', [[0, 0], [60, -90, 190, -90, 260, 0]]); c.restore(); };
    leaf(480, 230, 1, -.5); leaf(1010, 700, 1.1, 2.6); leaf(1350, 150, .8, .3);
    slice(330, 440, 300, .2, '#ff9d0a', '#ffb12b', '#ffc65a'); slice(1290, 520, 290, .6, '#ff5a4e', '#ff7466', '#ff9484'); slice(800, 170, 150, 0, '#c8d92c', '#d9e65c', '#e6f08a'); slice(830, 780, 180, .4, '#ffc21a', '#ffd85a', '#ffe68c');
  };
  const snow = c => {
    box(c, fade(c, 0, 640, '#2f7fb5', '#7fbfe0', '#cfeaf5'), 0, 0, 1600, 900);
    shape(c, '#5d9fc6', [[0, 560], [260, 300], [420, 440], [640, 190], [900, 500], [1130, 260], [1330, 430], [1470, 330], [1600, 450], [1600, 900], [0, 900]]);
    shape(c, '#fff', [[640, 190], [760, 333], [700, 320], [660, 370], [610, 310], [545, 330]]); shape(c, '#fff', [[1130, 260], [1220, 337], [1170, 340], [1130, 380], [1090, 330], [1040, 352]]);
    shape(c, '#2c6d99', [[0, 640], [200, 470], [380, 610], [560, 500], [800, 660], [1060, 520], [1290, 640], [1430, 540], [1600, 640], [1600, 900], [0, 900]]);
    shape(c, '#f4fbff', [[0, 670], [300, 590, 560, 680, 820, 690], [1100, 700, 1330, 620, 1600, 670], [1600, 900], [0, 900]]);
    shape(c, '#cfe6f2', [[0, 800], [400, 730, 800, 830, 1600, 760], [1600, 900], [0, 900]]);
    const tree = (x, y, s) => { box(c, '#4a2c22', x - 9 * s, y, 18 * s, 40 * s); [0, 1, 2].forEach(i => { const w = (62 + i * 32) * s, t = y - (210 - i * 62) * s; shape(c, '#0f4f52', [[x, t], [x + w, t + 100 * s], [x - w, t + 100 * s]]); shape(c, '#eaf7fc', [[x, t], [x + w * .5, t + 50 * s], [x + w * .1, t + 42 * s], [x - w * .5, t + 50 * s]]); }); };
    tree(90, 680, 1.05); tree(560, 700, 1.25); tree(1060, 690, 1.1); tree(1500, 690, 1.4); tree(1390, 700, .85);
    box(c, '#c92f38', 210, 520, 250, 180); box(c, '#9c1f2b', 400, 520, 60, 180); shape(c, '#fff', [[180, 535], [320, 400], [350, 400], [490, 535], [460, 545], [335, 430], [210, 545]]); shape(c, '#c92f38', [[212, 545], [335, 432], [458, 545]]);
    box(c, '#ffd66b', 245, 580, 56, 56, 5); box(c, '#5a1420', 330, 590, 50, 110, 5); box(c, '#5a1420', 410, 400, 30, 70); disc(c, 'rgb(255 255 255 / .75)', 436, 350, 22); disc(c, 'rgb(255 255 255 / .55)', 468, 305, 32);
    for (let i = 0; i < 90; i++) disc(c, '#fff', chance(i + 3) * 1600, chance(i + 61) * 860, 4 + chance(i + 17) * 8);
  };
  const kite = c => {
    box(c, fade(c, 0, 760, '#7fd0ff', '#c9efff', '#fff7dc'), 0, 0, 1600, 900);
    const cloud = (x, y, s) => { [[0, 0, 60], [70, -34, 78], [160, -14, 66], [225, 12, 44]].forEach(p => disc(c, '#fff', x + p[0] * s, y + p[1] * s, p[2] * s)); box(c, '#fff', x - 50 * s, y, 310 * s, 58 * s, 29 * s); };
    cloud(660, 210, 1.1); cloud(1000, 470, .8); cloud(40, 600, .9); cloud(1420, 130, .9);
    shape(c, '#8fd16a', [[0, 720], [300, 620, 600, 720, 900, 690], [1200, 650, 1400, 560, 1600, 610], [1600, 900], [0, 900]]); shape(c, '#4fae57', [[0, 830], [400, 740, 900, 860, 1600, 730], [1600, 900], [0, 900]]);
    const fly = (x, y, size, turn, [one, two, three, four], end) => {
      c.save(); c.translate(x, y); c.scale(size, size); c.rotate(turn);
      c.strokeStyle = '#1a3f7a'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 268); c.bezierCurveTo(...end); c.stroke();
      shape(c, one, [[0, -270], [190, -50], [0, -50]]); shape(c, two, [[0, -270], [-190, -50], [0, -50]]); shape(c, three, [[0, -50], [190, -50], [0, 270]]); shape(c, four, [[0, -50], [-190, -50], [0, 270]]);
      [[14, 350, .2, one], [58, 440, .9, three], [150, 492, 1.5, four]].forEach(([bx, by, t, color]) => { c.save(); c.translate(bx, by); c.rotate(t); shape(c, color, [[-44, -23], [0, 0], [44, -23], [44, 23], [0, 0], [-44, 23]]); c.restore(); });
      c.restore();
    };
    fly(340, 350, 1, -.35, ['#f2383f', '#ff6a5e', '#ffd02e', '#1f6fe0'], [0, 420, 110, 520, 330, 500]);
    fly(1290, 330, .72, .3, ['#ffd02e', '#ffe07a', '#f2383f', '#ff8a3c'], [0, 420, 110, 520, 330, 500]);
  };

  return [
    { title: 'Low Tide', artist: 'The Harbor Lights Committee', length: 168, at: 330, paint: tide, colors: ['#ffe2d9', '#35123f', '#fffaf8', '#35123f', '#c92a4b'] },
    { title: 'Last Bus Home', artist: 'Margo & the Timetables', length: 192, at: 370, paint: bus, colors: ['#06332e', '#eafff5', '#0f4a43', '#eafff5', '#ff9dbd'] },
    { title: 'Orange Season', artist: 'Tío Naranja', length: 154, at: 330, paint: citrus, colors: ['#ffd23f', '#3b1c00', '#fffbea', '#3b1c00', '#c44100'] },
    { title: 'First Snow', artist: 'Little Cabin Radio', length: 201, at: 335, paint: snow, colors: ['#dff0f8', '#12324a', '#fbfeff', '#12324a', '#c92f38'] },
    { title: 'Kite Weather', artist: 'Long Weekend Club', length: 176, at: 360, paint: kite, colors: ['#1558c0', '#ffffff', '#f6fbff', '#0d2d62', '#d3262e'] },
  ].map(song => {
    const wide = document.createElement('canvas'); wide.width = 1600; wide.height = 900; song.paint(wide.getContext('2d'));
    // The square around the main thing in the picture, for small covers.
    song.square = canvas => { const c = canvas.getContext('2d'), s = 720; c.drawImage(wide, Math.max(song.at - s / 2, 0), 90, s, s, 0, 0, canvas.width, canvas.height); };
    return Object.assign(song, { wide });
  });
})();
