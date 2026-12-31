// The picture-book art. Every scene is drawn in code from the small pieces below, on a 400 x 320 page.
// A person's feet, an animal's feet and a building's base sit at the x, y you give.
(() => {
  'use strict';
  let uid = 0;
  const g = (x, y, s, inner, flip) => `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">${inner}</g>`;
  const c = (x, y, r, f, o = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${o}/>`;
  const e = (x, y, a, b, f, o = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${o}/>`;
  const r = (x, y, w, h, f, rx = 0, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${o}/>`;
  const p = (d, f, o = '') => `<path d="${d}" fill="${f}" ${o}/>`;
  const l = (d, s, w = 3, o = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
  const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
  const rnd = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

  /* ---------- skies ---------- */
  const SKIES = {
    day: ['#7CC6E4', '#E6F5EA'], dawn: ['#F4A97C', '#FDE9C4'], dusk: ['#54468A', '#F0A07E'], night: ['#1B2656', '#4C5FA6'], storm: ['#2F3A55', '#7889A0'],
    glory: ['#FFD978', '#FFF6DC'], dark: ['#0C102A', '#20284F'], deep: ['#1C7C98', '#0D3553'], warm: ['#F3D9A9', '#FBEFD6'], room: ['#C98F5E', '#E8BE8C'], stone: ['#6F6A7D', '#A39BAA'], grey: ['#59607C', '#A9A7B4']
  };
  const sky = name => {
    const id = 'sk' + (++uid), [a, b] = SKIES[name];
    return `<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>${r(-10, -10, 420, 340, `url(#${id})`)}`;
  };
  const stars = (n = 26, h = 170, f = '#FFF3C9') => many(n, i => c(rnd(i) * 400, rnd(i + 60) * h, .9 + rnd(i + 9) * 1.7, f, `opacity="${.5 + rnd(i + 3) * .5}"`));
  const glow = (x, y, rad, f = '#FFE9A6', o = .5) => { const id = 'gl' + (++uid); return `<defs><radialGradient id="${id}"><stop stop-color="${f}" stop-opacity="${o}"/><stop offset="1" stop-color="${f}" stop-opacity="0"/></radialGradient></defs>${c(x, y, rad, `url(#${id})`)}`; };
  const moon = (x = 320, y = 62, s = 1) => glow(x, y, 80 * s, '#FFF2C4', .45) + g(x, y, s, c(0, 0, 25, '#FFF1C2') + c(-8, -6, 5, '#F0DCA0') + c(8, 7, 3.500, '#F0DCA0') + c(9, -10, 2.500, '#F0DCA0'));
  const sun = (x = 320, y = 62, s = 1) => glow(x, y, 95 * s, '#FFF0B0', .8) + g(x, y, s, many(12, i => `<g transform="rotate(${i * 30})">${p('M-5 -33L0 -47L5 -33z', '#FFC75A')}</g>`) + c(0, 0, 27, '#FFCF66') + c(-3, -3, 21, '#FFDC85'));
  const cloud = (x, y, s = 1, f = '#fff', o = .92) => g(x, y, s, `<g opacity="${o}">` + e(0, 0, 38, 14, f) + c(-14, -9, 15, f) + c(8, -14, 19, f) + c(26, -4, 11, f) + '</g>');
  const clouds = f => cloud(70, 62, .9, f) + cloud(230, 40, .7, f) + cloud(345, 92, .8, f);
  const bigstar = (x = 200, y = 60, s = 1) => glow(x, y, 80 * s, '#FFF4C4', .85) + g(x, y, s, p('M0 -30L6 -7L28 0L6 7L0 46L-6 7L-28 0L-6 -7z', '#FFF3BF') + c(0, 0, 7, '#fff'));
  const rays = (x = 200, y = -20, f = '#FFF3C0', o = .32) => `<g opacity="${o}">` + many(9, i => { const a = (i - 4) * .3; return p(`M${x} ${y}L${x + Math.sin(a - .07) * 480} ${y + Math.cos(a - .07) * 480}L${x + Math.sin(a + .07) * 480} ${y + Math.cos(a + .07) * 480}z`, f); }) + '</g>';
  const rain = (n = 46) => many(n, i => { const x = rnd(i) * 420, y = rnd(i + 40) * 300; return l(`M${x} ${y}l-5 15`, '#C9DAEA', 2, 'opacity=".6"'); });
  const bolt = (x, y) => p(`M${x} ${y}l-20 40h15l-12 34 34-46H${x + 1}l14-28z`, '#FFE27A');
  const rainbow = (y = 250, R = 170) => `<g opacity=".88">` + ['#E8695C', '#F2A24E', '#F6D568', '#7DBE82', '#5CA3CF', '#8877BE'].map((f, i) => `<circle cx="200" cy="${y}" r="${R - i * 10}" fill="none" stroke="${f}" stroke-width="10.500"/>`).join('') + '</g>';

  /* ---------- ground ---------- */
  const LAND = { green: ['#9CC98A', '#74B07A', '#4F9468'], night: ['#3B5488', '#2D4374', '#21335F'], sand: ['#F2D19A', '#E6B878', '#D59E5E'], dusk: ['#A5698A', '#7C4F7D', '#573A69'], dim: ['#6B7A8C', '#536274', '#3F4C5E'], gold: ['#F3D27C', '#E3B655', '#C9973E'], grey: ['#8C8797', '#747083', '#5E5A6E'] };
  const hills = (name = 'green', y = 0) => { const [a, b, d] = LAND[name]; return g(0, y, 1, p('M-10 206C50 168 120 178 180 204S330 168 410 196V340H-10z', a) + p('M-10 238C70 210 150 246 230 232S350 214 410 236V340H-10z', b) + p('M-10 280C90 254 210 286 410 262V340H-10z', d)); };
  const floor = (f = '#A9713F', y = 236) => r(-10, y, 420, 120, f) + r(-10, y, 420, 6, '#000', 0, 'opacity=".12"');
  const sea = (y = 210, a = '#3E9AB8', b = '#2A7E9F', d = '#1D6486') => [[y, a], [y + 28, b], [y + 58, d]].map(([v, f], k) => p(`M-10 ${v}` + many(11, i => `q10 ${k % 2 ? 9 : -9} 20 0t20 0`) + 'V340H-10z', f)).join('');
  const bigsea = (y = 190) => [['#4C7FA0', 0, 30], ['#356888', 34, 26], ['#24506F', 72, 20]].map(([f, d, h]) => p(`M-40 ${y + d}` + many(5, () => `c25 ${-h} 45 ${-h} 60 0c12 -6 24 -6 36 0`) + 'V340H-40z', f) + l(`M-40 ${y + d}` + many(5, () => `c25 ${-h} 45 ${-h} 60 0c12 -6 24 -6 36 0`), '#DDEBF2', 3, 'opacity=".55"')).join('');
  const road = (f = '#F0D6A2') => p('M150 340C170 290 260 270 214 236C196 222 206 212 214 206L222 206C216 216 236 222 252 238C300 276 230 300 262 340z', f);

  /* ---------- plants and places ---------- */
  const tree = (x, y, s = 1, fruit, f = '#4C9A63') => g(x, y, s, p('M-7 0C-4 -22 -5 -36 -9 -52H9C5 -36 4 -22 8 0z', '#8A5A3A') + c(-20, -64, 23, f) + c(20, -66, 24, f) + c(0, -86, 27, f) + c(0, -62, 22, f) + `<g opacity=".25">${c(-8, -92, 13, '#fff')}${c(-26, -70, 8, '#fff')}</g>` + (fruit ? [[-24, -60], [-6, -76], [16, -58], [24, -78], [4, -98], [-14, -92]].map(([a, b]) => c(a, b, 4.500, fruit)).join('') : ''));
  const palm = (x, y, s = 1) => g(x, y, s, l('M0 0C4 -30 -4 -56 6 -88', '#9C6B42', 9) + [[-44, -78], [-30, -112], [8, -126], [46, -108], [52, -74]].map(([a, b]) => p(`M6 -90Q${(a + 6) / 2} ${b - 14} ${a} ${b}Q${(a + 6) / 2 + 4} ${b + 14} 6 -90z`, '#4F9A62')).join('') + c(3, -86, 4, '#7B4B2A') + c(10, -84, 4, '#7B4B2A'));
  const bush = (x, y, s = 1, f = '#5DA56C') => g(x, y, s, c(-18, -13, 16, f) + c(4, -20, 21, f) + c(24, -12, 14, f) + r(-32, -14, 68, 14, f, 7));
  const flowers = (y = 292, n = 9) => many(n, i => { const x = 18 + i * 372 / n + rnd(i) * 18, v = y + rnd(i + 5) * 20; return l(`M${x} ${v}v9`, '#3C7E55', 2) + c(x, v, 4.500, ['#F6C2CF', '#FCE28A', '#fff', '#F29A85'][i % 4]) + c(x, v, 1.800, '#E79A3C'); });
  const house = (x, y, s = 1, f = '#F2DDB8', lit) => g(x, y, s, r(-28, -46, 56, 46, f, 4) + r(-32, -52, 64, 9, '#C98A5B', 3) + p('M-8 0V-19A8 8 0 0 1 8 -19V0z', '#8A5A3A') + r(-22, -37, 10, 10, lit ? '#FFD66B' : '#7B6A6A', 2) + r(13, -37, 10, 10, lit ? '#FFD66B' : '#7B6A6A', 2));
  const town = (x, y, s = 1, lit) => house(x - 52 * s, y, .8 * s, '#EACB9B', lit) + house(x + 48 * s, y + 2, .85 * s, '#E7C08E', lit) + house(x, y + 5 * s, s, '#F5E2BF', lit);
  const tent = (x, y, s = 1, f = '#D98A5F') => g(x, y, s, p('M0 -72L62 0H-62z', f) + p('M0 -72L20 0H-20z', '#8C4F3B') + p('M0 -72L-20 0L-62 0z', '#fff', 'opacity=".14"') + l('M0 -72L-4 -82M0 -72L5 -82', '#7B4B2A', 3));
  const ark = (x, y, s = 1) => g(x, y, s, r(-44, -84, 88, 42, '#D7995F', 5) + p('M-54 -82L0 -108L54 -82z', '#A65F3B') + r(-32, -70, 14, 14, '#5B3826', 3) + r(-7, -70, 14, 14, '#5B3826', 3) + r(18, -70, 14, 14, '#5B3826', 3) + p('M-96 -46C-80 6 80 6 96 -46z', '#B87444') + l('M-88 -32H88M-76 -18H76', '#955A34', 3));
  const boat = (x, y, s = 1, sail = true) => g(x, y, s, (sail ? l('M0 -20V-116', '#7B4B2A', 5) + p('M5 -112C48 -96 48 -56 5 -36z', '#FBF0DA') + p('M-5 -104C-30 -84 -30 -60 -5 -40z', '#EED9B2') : '') + p('M-76 -26C-62 12 62 12 76 -26z', '#A9673D') + l('M-70 -13H70', '#844C2C', 3));
  const cross = (x, y, s = 1, f = '#6B4630') => g(x, y, s, r(-5, -92, 10, 92, f, 2) + r(-30, -72, 60, 10, f, 2));
  const tomb = (x, y, s = 1, open = true) => g(x, y, s, p('M-98 0C-98 -84 -48 -112 6 -108C62 -104 96 -64 98 0z', '#B9AE9E') + p('M-98 0C-94 -56 -72 -84 -46 -96C-60 -62 -62 -30 -58 0z', '#fff', 'opacity=".2"') + p('M-32 0V-40A32 34 0 0 1 32 -40V0z', open ? '#3A3140' : '#7E7468') + (open ? glow(0, -28, 44, '#FFF1B8', .95) + g(66, 0, 1, c(0, -33, 33, '#9A8F80') + c(-5, -38, 24, '#AFA494')) : c(0, -33, 34, '#958A7B') + c(-5, -38, 25, '#A89D8D')));
  const pillars = (f = '#EBDCC2') => [28, 372].map(x => r(x - 17, 30, 34, 216, f, 3) + r(x - 24, 22, 48, 14, '#D6C09B', 4) + r(x - 24, 238, 48, 14, '#D6C09B', 4)).join('');
  const throne = (x, y, s = 1) => g(x, y, s, r(-34, -120, 68, 120, '#A2473F', 12) + r(-34, -120, 68, 120, 'none', 12, 'stroke="#EDBE5A" stroke-width="6"') + c(0, -128, 8, '#EDBE5A'));
  const reeds = (x, y, s = 1) => g(x, y, s, many(6, i => l(`M${i * 9 - 22} 0Q${i * 9 - 24 + rnd(i) * 8} -30 ${i * 11 - 28} ${-52 - rnd(i + 2) * 26}`, '#5B9560', 4)) + many(3, i => e(i * 20 - 20, -66 - rnd(i) * 8, 4, 11, '#8A5A3A')));
  const window_ = (x, y, night) => r(x - 32, y - 36, 64, 72, '#7B4B2A', 6) + r(x - 26, y - 30, 52, 60, night ? '#27356F' : '#A8DCEE', 3) + (night ? c(x + 10, y - 12, 8, '#FFF1C2') + c(x - 12, y - 16, 1.800, '#fff') + c(x - 6, y + 10, 1.500, '#fff') : c(x + 10, y - 12, 9, '#FFD976'));

  /* ---------- things ---------- */
  const basket = (x, y, s = 1, inside = '') => g(x, y, s, inside + p('M-34 -26C-32 4 32 4 34 -26z', '#C78E4F') + l('M-32 -18H32M-28 -8H28', '#9E6A35', 2.500) + l('M-36 -26H36', '#DDA763', 6));
  const bread = (x, y, s = 1) => g(x, y, s, e(0, -9, 19, 10, '#D99A4E') + l('M-8 -13l5 7M0 -14l5 7M8 -13l4 6', '#B87632', 2));
  const fish = (x, y, s = 1, f = '#7FA8C9', flip) => g(x, y, s, p('M-22 0C-10 -15 12 -13 20 0C12 13 -10 15 -22 0z', f) + p('M16 0L32 -11V11z', f) + c(-12, -3, 2.200, '#22304A') + l('M-2 -6q5 6 0 12', '#fff', 1.500, 'opacity=".5"'), flip);
  const bigfish = (x, y, s = 1, f = '#5B7FB5', o = {}) => g(x, y, s, p('M-120 6C-116 -62 -44 -84 24 -66C66 -54 86 -30 108 -14C124 -40 142 -46 156 -44C148 -26 146 -10 152 12C134 12 120 8 108 2C78 40 10 66 -54 54C-96 46 -118 30 -120 6z', f) + p('M-118 16C-80 34 -20 36 40 34C8 56 -28 60 -54 54C-94 46 -112 32 -118 16z', '#D9E6F0') + (o.open ? p('M-122 4C-96 -4 -72 6 -66 18C-84 30 -108 26 -120 16z', '#7B3040') : l('M-117 12Q-92 26 -66 12', '#2B3F66', 3)) + c(-74, -18, 7, '#fff') + c(-76, -17, 4, '#22304A') + p('M-14 26C-4 52 22 58 34 52C30 38 14 26 2 22z', '#4A6CA0'), o.flip);
  const heart = (x, y, s = 1, f = '#E8695C') => g(x, y, s, p('M0 14C-34 -8 -20 -34 0 -17C20 -34 34 -8 0 14z', f));
  const crown = (x, y, s = 1) => g(x, y, s, p('M-20 0L-24 -20L-10 -9L0 -26L10 -9L24 -20L20 0z', '#F3C250') + c(0, -6, 3, '#D9534A') + c(-12, -5, 2.200, '#4C8CC0') + c(12, -5, 2.200, '#4C8CC0'));
  const lamp = (x, y, s = 1) => glow(x, y - 22 * s, 66 * s, '#FFE29A', .8) + g(x, y, s, p('M-22 -14C-20 3 14 3 18 -6L33 -17L14 -17z', '#B9744A') + p('M29 -16C21 -24 27 -31 29 -39C34 -31 37 -23 29 -16z', '#FFB73F'));
  const stone = (x, y, s = 1, f = '#A9A2AE') => g(x, y, s, e(0, -9, 16, 10, f) + e(-4, -12, 7, 4, '#fff', 'opacity=".25"'));
  const bed = (x, y, s = 1, f = '#7C93CF') => g(x, y, s, r(-66, -14, 132, 12, '#8A5A3A', 4) + r(-62, -2, 9, 12, '#7B4B2A') + r(53, -2, 9, 12, '#7B4B2A') + r(-62, -27, 34, 15, '#FFF6E4', 7)) ;
  const blanket = (x, y, s = 1, f = '#6E86C9') => g(x, y, s, p('M-32 -12C-30 -34 -4 -38 24 -34C52 -34 64 -26 64 -12z', f) + l('M-24 -20C10 -28 40 -26 62 -20', '#fff', 2.500, 'opacity=".4"'));
  const flame = (x, y, s = 1) => g(x, y, s, p('M0 0C-15 -4 -14 -20 -4 -32C-3 -24 2 -23 2 -30C14 -18 14 -3 0 0z', '#F58A3C') + p('M0 -2C-7 -5 -6 -13 0 -19C6 -13 7 -5 0 -2z', '#FFD565'));
  const manger = (x, y, s = 1) => g(x, y, s, glow(0, -34, 70, '#FFEFB0', .9) + l('M-28 0L-16 -24M28 0L16 -24M-16 0L-24 -20M16 0L24 -20', '#7B4B2A', 6) + p('M-38 -30H38L28 -10H-28z', '#A9713F') + p('M-38 -30C-20 -42 22 -42 38 -30z', '#F4D27A') + e(2, -38, 19, 9, '#FFF8EA') + c(-17, -41, 9, '#D9A172') + l('M-21 -41q2 2 4 0M-15 -41q2 2 4 0', '#4A3026', 1.400));

  /* ---------- animals ---------- */
  const sheep = (x, y, s = 1, o = {}) => g(x, y, s, l('M-11 -10V-1M-4 -10V-1M8 -10V-1M14 -10V-1', o.dark ? '#3A3550' : '#6A5650', 4) + [[-14, -19, 11], [-4, -27, 12], [9, -27, 12], [18, -18, 10], [2, -15, 13]].map(([a, b, R]) => c(a, b, R, o.f || '#FFF8EA')).join('') + e(-22, -26, 8.500, 10, '#5C4A4A') + c(-20, -36, 6.500, o.f || '#FFF8EA') + e(-13, -29, 3, 5.500, '#5C4A4A', 'transform="rotate(-40 -13 -29)"') + (o.sleep ? l('M-28 -26q2 2 4 0M-21 -26q2 2 4 0', '#fff', 1.400) : c(-25.500, -27, 1.500, '#fff') + c(-19.500, -27, 1.500, '#fff')), o.flip);
  const lion = (x, y, s = 1, o = {}) => g(x, y, s, l('M44 -20C62 -22 62 -44 54 -50', '#D99A45', 5) + c(54, -52, 6, '#A65F2E') + p('M-24 0C-28 -34 0 -42 28 -34C50 -28 50 -8 46 0z', '#E5AA55') + r(-22, -8, 26, 9, '#D99A45', 4) + r(26, -8, 24, 9, '#D99A45', 4) + many(12, i => { const a = i * Math.PI / 6; return c(-24 + Math.cos(a) * 20, -36 + Math.sin(a) * 20, 9, '#A65F2E'); }) + c(-24, -36, 19, '#EDB765') + (o.awake ? c(-31, -39, 2.200, '#3A2620') + c(-17, -39, 2.200, '#3A2620') : l('M-35 -38q3.500 3 7 0M-20 -38q3.500 3 7 0', '#3A2620', 2)) + p('M-28 -32H-20L-24 -28z', '#7B3B2A') + l('M-24 -28q-4 5 -8 1M-24 -28q4 5 8 1', '#7B3B2A', 1.800), o.flip);
  const donkey = (x, y, s = 1, o = {}) => g(x, y, s, l('M-20 -24V-2M-10 -24V-2M22 -24V-2M31 -24V-2', '#7C7280', 7) + e(5, -34, 35, 16, '#9A8F9E') + p('M-22 -36C-32 -52 -38 -60 -36 -66L-24 -66C-18 -56 -12 -46 -8 -42z', '#9A8F9E') + e(-40, -62, 15, 9, '#9A8F9E', 'transform="rotate(20 -40 -62)"') + e(-50, -58, 7, 7, '#D9CFD6') + p('M-30 -70L-34 -90L-24 -72zM-24 -70L-22 -90L-17 -68z', '#857A8A') + c(-38, -65, 2, '#2A2230') + l('M39 -38q9 8 6 20', '#7C7280', 3), o.flip);
  const camel = (x, y, s = 1, o = {}) => g(x, y, s, l('M-20 -34V-2M-10 -34V-2M24 -34V-2M33 -34V-2', '#C08C52', 7) + p('M-28 -36C-26 -56 -8 -52 -2 -66C6 -76 18 -74 22 -60C28 -52 42 -54 42 -36C40 -26 -26 -26 -28 -36z', '#D9A565') + l('M-24 -42C-44 -40 -36 -70 -42 -80', '#D9A565', 11) + e(-48, -84, 13, 8, '#D9A565') + c(-47, -87, 1.800, '#2A2230') + r(-4, -70, 26, 14, '#B5483F', 5), o.flip);
  const elephant = (x, y, s = 1, o = {}) => g(x, y, s, r(-22, -22, 13, 22, '#7E8BA3', 4) + r(16, -22, 13, 22, '#7E8BA3', 4) + e(5, -38, 35, 25, '#93A0B8') + c(-30, -46, 19, '#93A0B8') + e(-18, -45, 12, 16, '#7E8BA3') + l('M-44 -42C-56 -30 -46 -16 -56 -10', '#93A0B8', 8) + c(-36, -50, 2, '#22304A'), o.flip);
  const giraffe = (x, y, s = 1, o = {}) => g(x, y, s, l('M-14 -36V-2M-5 -36V-2M14 -36V-2M22 -36V-2', '#E5B45C', 6) + e(5, -42, 23, 12, '#EFC069') + l('M-14 -46L-24 -98', '#EFC069', 10) + e(-31, -101, 11, 6.500, '#EFC069') + l('M-24 -108v-7M-19 -107v-7', '#9A6232', 2.500) + c(-31, -103, 1.700, '#2A2230') + [[0, -46], [12, -40], [-8, -38], [-18, -66], [-21, -82]].map(([a, b]) => c(a, b, 3.500, '#B9783A')).join(''), o.flip);
  const bird = (x, y, s = 1, f = '#fff', o = {}) => g(x, y, s, p('M-14 0C-6 -9 10 -8 16 2C8 8 -6 9 -14 0z', f) + p('M0 -3C4 -20 16 -22 22 -20C18 -10 12 -3 6 1z', f) + p('M14 1L28 -3L25 8z', f) + c(-11, -3, 5.500, f) + p('M-16 -3L-22 -1L-16 1z', '#EFA640') + c(-12, -4, 1.200, '#222') + (o.leaf ? l('M-21 0q-6 3 -10 0', '#5B9560', 2) + e(-29, -3, 4, 2.200, '#5B9560') : ''), o.flip);
  const pig = (x, y, s = 1, o = {}) => g(x, y, s, r(-16, -9, 8, 9, '#D98F93', 3) + r(9, -9, 8, 9, '#D98F93', 3) + e(0, -18, 25, 14, '#EFA9AB') + c(-22, -22, 11, '#EFA9AB') + e(-31, -21, 4.500, 5.500, '#D98F93') + p('M-22 -31L-26 -38L-16 -32z', '#D98F93') + c(-24, -25, 1.500, '#3A2620') + l('M24 -20q7 -5 3 3', '#D98F93', 2.500), o.flip);
  const snake = (x, y, s = 1) => g(x, y, s, l('M34 0C22 -14 14 12 0 0S-20 -16 -28 -8', '#5E8F3E', 8) + c(-30, -10, 7, '#6FA34A') + c(-32, -12, 1.500, '#222') + l('M-37 -9l-7 1', '#D9534A', 1.800));

  /* ---------- people ---------- */
  const CAST = {
    adam: { robe: '#7DA35A', skin: '#B97F55', hair: '#3A261E' }, eve: { robe: '#94B56A', skin: '#C48E62', hair: '#4A2E22', long: 1 },
    noah: { robe: '#B96A45', skin: '#C08A60', hair: '#E9E4DA', beard: '#F3EFE6' }, noahwife: { robe: '#6D8FB0', skin: '#C9956B', scarf: '#E7C77E' },
    abraham: { robe: '#8C5F9E', skin: '#B87F56', hair: '#DAD4CC', beard: '#EAE5DC', wrap: '#F1DDB4' }, sarah: { robe: '#D98973', skin: '#C48E62', scarf: '#F3DEB6' },
    jacob: { robe: '#6E7FA8', skin: '#B87F56', hair: '#CFC8C0', beard: '#E2DCD2' }, joseph: { robe: '#E8695C', skin: '#BC845B', hair: '#33221C', stripes: ['#F6C958', '#4FA3A5', '#8D6CB3'] }, josephking: { robe: '#FBF3E0', skin: '#BC845B', hair: '#33221C', egypt: 1, sash: '#E8B64A' },
    bro1: { robe: '#7A8F55', skin: '#B57C52', hair: '#3A261E', beard: '#3A261E' }, bro2: { robe: '#A2724E', skin: '#C08A60', hair: '#2E1F1A', beard: '#2E1F1A' }, bro3: { robe: '#5F7F96', skin: '#AD754C', hair: '#4A2E22', beard: '#4A2E22' },
    mum: { robe: '#5E8AA8', skin: '#BC845B', scarf: '#DCE8EA' }, miriam: { robe: '#E49A5E', skin: '#C08A60', hair: '#33221C', long: 1, s: .72 }, princess: { robe: '#FBF3E0', skin: '#A9714A', hair: '#1F1820', egypt: 1, long: 1, sash: '#3FA0A0' },
    moses: { robe: '#A8503F', skin: '#B57C52', hair: '#8D8079', beard: '#A99C93', wrap: '#E7CFA0' },
    samuel: { robe: '#F6EFDD', skin: '#C08A60', hair: '#33221C', s: .72, sash: '#5C8FC0' }, eli: { robe: '#6B5C9A', skin: '#BC845B', hair: '#E9E4DA', beard: '#F3EFE6' },
    david: { robe: '#5F9C8A', skin: '#C08A60', hair: '#7A3E22', s: .8, sash: '#D9A24B' }, goliath: { robe: '#7B6A74', skin: '#B57C52', hair: '#2A1D1A', beard: '#2A1D1A', helmet: 1 }, saul: { robe: '#8E3F4C', skin: '#B87F56', hair: '#3A261E', beard: '#3A261E', crown: 1 },
    daniel: { robe: '#4F7FB5', skin: '#BC845B', hair: '#8D8079', beard: '#B5AAA0', wrap: '#EFE3C8' }, king: { robe: '#8A4A8F', skin: '#B57C52', hair: '#33221C', beard: '#33221C', crown: 1 },
    jonah: { robe: '#D9884A', skin: '#C08A60', hair: '#4A2E22', beard: '#4A2E22' }, sailor: { robe: '#5C7391', skin: '#B57C52', hair: '#2E1F1A', beard: '#2E1F1A' },
    mary: { robe: '#4F86C2', skin: '#C9956B', scarf: '#DCEAF6' }, josephnt: { robe: '#8D6A4A', skin: '#B87F56', hair: '#3A261E', beard: '#3A261E' }, shepherd: { robe: '#A2724E', skin: '#B57C52', hair: '#3A261E', beard: '#3A261E', wrap: '#D9C49A' }, shepboy: { robe: '#6E9A6A', skin: '#C08A60', hair: '#2E1F1A', s: .72 },
    jesus: { robe: '#FFF9EC', skin: '#B9835A', hair: '#4A2E22', beard: '#4A2E22', long: 1, sash: '#C4504A', drape: 1 }, peter: { robe: '#5F86A0', skin: '#B57C52', hair: '#5B3A28', beard: '#5B3A28' }, john: { robe: '#7FA36A', skin: '#C08A60', hair: '#3A261E' },
    boy: { robe: '#EFA64E', skin: '#C08A60', hair: '#33221C', s: .68 }, girl: { robe: '#D9778C', skin: '#C9956B', hair: '#4A2E22', long: 1, s: .68 }, tot: { robe: '#7DB0C9', skin: '#A9714A', hair: '#2A1D1A', s: .56 }, girl2: { robe: '#8C78B8', skin: '#8F5C3C', hair: '#1F1820', long: 1, s: .64 },
    hurt: { robe: '#C9A878', skin: '#C08A60', hair: '#4A2E22' }, priest: { robe: '#F3EBDA', skin: '#C08A60', hair: '#8D8079', beard: '#A99C93', wrap: '#5B6FA8', sash: '#5B6FA8' }, sam: { robe: '#3F9A8C', skin: '#A9714A', hair: '#2A1D1A', beard: '#2A1D1A', wrap: '#F2C66B' },
    son: { robe: '#D9674F', skin: '#C08A60', hair: '#4A2E22', sash: '#F2C66B' }, ragson: { robe: '#A89478', skin: '#C08A60', hair: '#4A2E22' }, father: { robe: '#6A5AA0', skin: '#B87F56', hair: '#DAD4CC', beard: '#EAE5DC' },
    zac: { robe: '#5B8F5A', skin: '#C08A60', hair: '#33221C', beard: '#33221C', s: .68, sash: '#EDBE5A' }, woman: { robe: '#C9705F', skin: '#BC845B', scarf: '#F1DDB4' }, magdalene: { robe: '#A65F86', skin: '#C08A60', scarf: '#EBC7D2' }, soldier: { robe: '#B5483F', skin: '#C9956B', hair: '#4A2E22', helmet: 1 },
    angel: { robe: '#FFFBEF', skin: '#D9A77C', hair: '#C98A3E', wings: 1, sash: '#F3CB6A' }
  };
  const ARMS = {
    stand: [[-21, -52, -21, -34], [21, -52, 21, -34]], up: [[-28, -72, -30, -98], [28, -72, 30, -98]], pray: [[-19, -46, -3, -53], [19, -46, 3, -53]], point: [[-21, -52, -21, -34], [26, -62, 42, -70]],
    hold: [[-20, -46, -9, -40], [20, -46, 9, -40]], hug: [[-4, -50, 20, -48], [24, -58, 36, -56]], wave: [[-21, -52, -21, -34], [30, -68, 34, -94]], open: [[-26, -54, -40, -48], [26, -54, 40, -48]], hip: [[-26, -52, -14, -42], [26, -52, 14, -42]]
  };
  function P(name, x, y, o = {}) {
    const d = { ...CAST[name], ...o }, s = (CAST[name].s || 1) * (o.z || 1), dy = o.sit ? 26 : 0, sk = d.skin, h = d.hair;
    const shade = '#000', head = -82 + dy, S = -62 + dy;
    const arm = a => l(`M${a[0] < 0 ? -11 : 11} ${S}Q${a[0]} ${a[1] + dy} ${a[2]} ${a[3] + dy}`, d.robe, 11) + l(`M${a[0] < 0 ? -11 : 11} ${S}Q${a[0]} ${a[1] + dy} ${a[2]} ${a[3] + dy}`, shade, 11, 'opacity=".09"') + c(a[2], a[3] + dy, 5.500, sk);
    const [A, B] = ARMS[d.pose || 'stand'];
    const armsAt = d.pose === 'open' || d.pose === 'up';
    const body = o.sit ? `M-13 ${S - 6}C-20 -30 -36 -14 -36 -3Q-36 0 -30 0H30Q36 0 36 -3C36 -14 20 -30 13 ${S - 6}Q0 ${S - 13} -13 ${S - 6}z` : `M-13 ${S - 6}C-17 -44 -22 -18 -25 -4Q-25 0 -20 0H20Q25 0 25 -4C22 -18 17 -44 13 ${S - 6}Q0 ${S - 13} -13 ${S - 6}z`;
    const cut = 'b' + (++uid);
    let t = '';
    if (d.wings) t += p('M-8 -60C-52 -104 -62 -64 -50 -36C-36 -26 -18 -34 -8 -46z', '#FFF3D0') + p('M8 -60C52 -104 62 -64 50 -36C36 -26 18 -34 8 -46z', '#FFF3D0');
    if (d.long && !d.scarf) t += p(`M-18 ${head}C-24 ${head + 22} -20 ${head + 34} -14 ${head + 36}H14C20 ${head + 34} 24 ${head + 22} 18 ${head}z`, h);
    if (d.scarf) t += p(`M-20 ${head}C-26 ${head + 26} -22 ${head + 36} -17 ${head + 40}H17C22 ${head + 36} 26 ${head + 26} 20 ${head}z`, d.scarf);
    if (!o.sit) t += e(-9, 0, 7, 3.500, sk) + e(9, 0, 7, 3.500, sk);
    if (armsAt) t += arm(A) + arm(B);
    t += `<clipPath id="${cut}"><path d="${body}"/></clipPath>` + p(body, d.robe) + `<g clip-path="url(#${cut})">` + (d.stripes ? d.stripes.map((f, i) => r(-40, -54 + dy + i * 19, 80, 8, f)).join('') : '') + (d.drape ? p(`M-16 ${S - 10}L4 ${S - 12}L30 -8L8 4z`, d.sash) : '') + p(`M8 ${S - 8}C14 -40 18 -20 20 4H40V${S - 8}z`, shade, 'opacity=".07"') + '</g>';
    if (d.sash && !d.drape) t += r(-17, -42 + dy * .7, 34, 6, d.sash, 3);
    if (d.egypt) t += p(`M-15 ${S - 6}Q0 ${S + 14} 15 ${S - 6}Q0 ${S - 14} -15 ${S - 6}z`, '#E8B64A');
    if (!armsAt) t += arm(A) + arm(B);
    // head
    t += c(0, head, 17, sk) + e(-17, head + 2, 3, 4, sk) + e(17, head + 2, 3, 4, sk);
    if (d.beard) t += p(`M-17 ${head + 1}C-17 ${head + 22} -8 ${head + 27} 0 ${head + 27}S17 ${head + 22} 17 ${head + 1}C13 ${head + 8} 8 ${head + 6} 0 ${head + 6}S-13 ${head + 8} -17 ${head + 1}z`, d.beard);
    if (h) t += p(`M-18 ${head + 1}C-21 ${head - 24} 21 ${head - 24} 18 ${head + 1}C14 ${head - 8} 6 ${head - 10} -2 ${head - 9}C-10 ${head - 9} -15 ${head - 6} -18 ${head + 1}z`, h);
    if (d.scarf) t += p(`M-20 ${head + 4}C-24 ${head - 27} 24 ${head - 27} 20 ${head + 4}C16 ${head - 9} 8 ${head - 11} 0 ${head - 11}S-16 ${head - 9} -20 ${head + 4}z`, d.scarf);
    if (d.wrap) t += p(`M-19 ${head - 3}C-22 ${head - 26} 22 ${head - 26} 19 ${head - 3}Q0 ${head - 12} -19 ${head - 3}z`, d.wrap) + l(`M-18 ${head - 6}Q0 ${head - 15} 18 ${head - 6}`, '#000', 2.500, 'opacity=".22"');
    if (d.helmet) t += p(`M-20 ${head - 2}C-22 ${head - 28} 22 ${head - 28} 20 ${head - 2}Q0 ${head - 10} -20 ${head - 2}z`, '#D0A04A') + p(`M-3 ${head - 20}C-6 ${head - 38} 16 ${head - 36} 20 ${head - 22}C10 ${head - 26} 4 ${head - 24} 3 ${head - 20}z`, '#B5483F');
    if (d.crown) t += crown(0, head - 13, .75);
    if (d.egypt) t += l(`M-17 ${head - 8}Q0 ${head - 16} 17 ${head - 8}`, '#E8B64A', 4);
    const eye = d.sleep || d.pose === 'pray' || d.shut ? l(`M-9 ${head}q3 3 6 0M3 ${head}q3 3 6 0`, '#2E1F1A', 1.900) : c(-6, head, 2.300, '#2E1F1A') + c(6, head, 2.300, '#2E1F1A');
    const mouth = d.sad ? l(`M-4 ${head + 10}q4 -4 8 0`, '#7B3B2A', 1.900) : d.wow ? e(0, head + 9, 2.800, 3.500, '#7B3B2A') : l(`M-4.500 ${head + 7}q4.500 4.500 9 0`, d.beard && d.beard.startsWith('#') && parseInt(d.beard.slice(1, 3), 16) < 130 ? '#E7B08F' : '#7B3B2A', 1.900);
    t += c(-10, head + 5, 3, '#E27D60', 'opacity=".35"') + c(10, head + 5, 3, '#E27D60', 'opacity=".35"') + eye + mouth;
    if (d.sad) t += l(`M-10 ${head - 6}l5 -2M10 ${head - 6}l-5 -2`, '#2E1F1A', 1.500);
    if (o.tear) t += p(`M-8 ${head + 4}c-3 5 0 7 1 7s3 -2 -1 -7z`, '#BFE3F5');
    if (o.staff) t += l(`M${B[2] + 2} 0V-96C${B[2] + 2} -112 ${B[2] + 18} -112 ${B[2] + 16} -98`, '#8A5A3A', 4.500) + c(B[2] + 1, B[3], 5.500, sk);
    if (o.hold) t += g(0, -42 + dy, 1, o.hold);
    return `<g transform="translate(${x} ${y})${o.lie ? ' rotate(-90)' : ''} scale(${o.flip ? -s : s} ${s})">${t}</g>`;
  }
  const baby = (x, y, s = 1) => g(x, y, s, e(3, -9, 21, 10, '#FFF8EA') + l('M-4 -16C6 -12 10 -6 10 0', '#E7D5B0', 2) + c(-16, -11, 9, '#D9A172') + l('M-20 -11q2 2 4 0M-14 -11q2 2 4 0', '#4A3026', 1.400) + l('M-17 -6q2 2 4 0', '#7B3B2A', 1.200));
  const crowd = (y = 300, names = ['woman', 'peter', 'girl', 'bro1', 'mum', 'boy', 'john'], x0 = 30, gap = 56, o = {}) => names.map((n, i) => P(n, x0 + i * gap, y + (i % 2) * 8, o)).join('');

  const draw = (inner, label = '') => `<svg class="scene" viewBox="0 0 400 320" preserveAspectRatio="xMidYMid slice" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${inner}</svg>`;

  window.ART = { draw, g, c, e, r, p, l, many, rnd, sky, stars, glow, moon, sun, cloud, clouds, bigstar, rays, rain, bolt, rainbow, hills, floor, sea, bigsea, road, tree, palm, bush, flowers, house, town, tent, ark, boat, cross, tomb, pillars, throne, reeds, window_, basket, bread, fish, bigfish, heart, crown, lamp, stone, bed, blanket, flame, manger, sheep, lion, donkey, camel, elephant, giraffe, bird, pig, snake, P, baby, crowd };
})();
