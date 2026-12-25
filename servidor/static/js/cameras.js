/* As cameras: nome, epoca, formato e os dois desenhos de cada uma.
   frente = como ela aparece na mesa (viewBox 400x320, apoiada em y=300)
   corpo(L) = as costas da camera, desenhadas no tamanho exato da tela, em volta do visor
   Padrao de arte (vale para todas): formas chapadas, sem contorno, 3 tons por material (base, claro em cima, escuro embaixo),
   cantos arredondados, a mesma lente (aneis concentricos + um brilho no alto a esquerda) e luz sempre de cima. */

import { pontos, pontosSvg } from './pontos.js';

const n = (v) => Math.round(v * 10) / 10;
const ret = (x, y, w, h, r, f, extra = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(Math.max(0, w))}" height="${n(Math.max(0, h))}" rx="${n(r)}" fill="${f}" ${extra}/>`;
const cir = (x, y, r, f, extra = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}" ${extra}/>`;
const cam = (d, f, extra = '') => `<path d="${d}" fill="${f}" ${extra}/>`;
const ell = (x, y, a, b, f, extra = '') => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(a)}" ry="${n(b)}" fill="${f}" ${extra}/>`;
const txt = (x, y, s, t, f, extra = '') => `<text x="${n(x)}" y="${n(y)}" font-size="${n(s)}" fill="${f}" font-family="system-ui,-apple-system,Roboto,sans-serif" ${extra}>${t}</text>`;

function lente(x, y, r, { anel = '#2b2c30', anel2 = '#3d3f45', vidro = '#2f4a63', fundo = '#141518' } = {}) {
  const b = r * 0.5;
  return cir(x, y, r, anel) + cir(x, y, r * 0.86, anel2) + cir(x, y, r * 0.72, fundo) + cir(x, y, r * 0.54, vidro) + cir(x, y, r * 0.27, fundo)
    + `<path d="M${n(x - b * 0.86)} ${n(y - b * 0.1)}A${n(b * 0.86)} ${n(b * 0.86)} 0 0 1 ${n(x - b * 0.1)} ${n(y - b * 0.86)}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="${n(r * 0.085)}" stroke-linecap="round"/>`
    + cir(x + b * 0.45, y + b * 0.5, r * 0.055, '#fff', 'opacity=".35"');
}
const flash = (x, y, w, h, r = 6) => ret(x, y, w, h, r, '#d9dde2') + ret(x + 4, y + 4, w - 8, h - 8, Math.max(2, r - 3), '#fbfcfd')
  + Array.from({ length: Math.floor((w - 14) / 7) }, (_, i) => ret(x + 8 + i * 7, y + 7, 2, h - 14, 1, '#dfe4ea')).join('');
const parafuso = (x, y, f = '#00000030') => cir(x, y, 4.5, f) + ret(x - 3, y - 0.7, 6, 1.4, 0.7, '#00000055', `transform="rotate(35 ${n(x)} ${n(y)})"`);

/* um azulejo de lado t: vidrado branco, quatro quartos de circulo e a florzinha no meio */
const ladrilho = (x, y, t, a = '#1f3f94', b = '#6f97d6') => { const q = t * 0.36, p = t * 0.5, k = t * 0.17;
  const canto = (cx, cy, sx, sy) => cam(`M${n(cx)} ${n(cy + sy * q)}A${n(q)} ${n(q)} 0 0 ${sx * sy > 0 ? 0 : 1} ${n(cx + sx * q)} ${n(cy)}H${n(cx)}Z`, b) + cam(`M${n(cx)} ${n(cy + sy * q * 0.62)}A${n(q * 0.62)} ${n(q * 0.62)} 0 0 ${sx * sy > 0 ? 0 : 1} ${n(cx + sx * q * 0.62)} ${n(cy)}H${n(cx)}Z`, a);
  return ret(x, y, t, t, t * 0.06, '#f3f5f4') + canto(x, y, 1, 1) + canto(x + t, y, -1, 1) + canto(x, y + t, 1, -1) + canto(x + t, y + t, -1, -1)
    + [0, 90, 180, 270].map((g) => cam(`M${n(x + p)} ${n(y + p)}q${n(k * 0.55)} ${n(-k * 0.6)} 0 ${n(-k * 1.35)}q${n(-k * 0.55)} ${n(k * 0.75)} 0 ${n(k * 1.35)}Z`, a, `transform="rotate(${g + 45} ${n(x + p)} ${n(y + p)})"`)).join('') + cir(x + p, y + p, t * 0.045, '#f3f5f4'); };
/* manchas de camuflagem da Mateira: cabem num quadrado de 120 que se repete */
const manchas = (e = 1) => cam(`M10 20q18 -16 38 -4t34 2q10 12 -8 18t-34 6t-30 -22Z`, '#465634') + cam(`M64 70q20 -14 40 2t4 26q-20 12 -36 0t-8 -28Z`, '#8a9468') + cam(`M8 84q12 -12 26 -4t10 20q-14 10 -28 4t-8 -20Z`, '#38452a') + (e ? cam(`M86 8q14 -6 24 4t-2 16q-14 4 -20 -4t-2 -16Z`, '#8a9468') : '');

/* as 16 cores do Cartucho (as mesmas do filtro) */
export const DEZESSEIS = ['#0d0b1a', '#2b2452', '#6b2a5c', '#0f6b54', '#a3542e', '#5c5966', '#bfc1c8', '#fff5e6', '#f0335c', '#ff991f', '#ffe04a', '#2ed65c', '#33a6ff', '#8577a8', '#ff82ab', '#ffcfa1'];

/* ---------------------------------------------------------------- frentes (mesa) */
const frentes = {
  solara: () => ret(128, 74, 34, 14, 5, '#a9acb0') + ret(262, 76, 40, 16, 5, '#b9bcc0') + cir(105, 84, 11, '#c9533a')
    + ret(92, 82, 26, 12, 4, '#a9acb0')
    + cam('M158 92 L172 60 Q175 54 182 54 H218 Q225 54 228 60 L242 92Z', '#d3d5d8') + ret(182, 64, 36, 20, 5, '#2a2c30')
    + ret(48, 88, 304, 212, 22, '#e3e4e6') + ret(48, 126, 304, 134, 0, '#b4562e') + ret(48, 126, 304, 10, 0, '#9d4824') + ret(48, 246, 304, 14, 0, '#9d4824')
    + cam('M48 260H352V278A22 22 0 0 1 330 300H70A22 22 0 0 1 48 278Z', '#c9cbcf')
    + ret(270, 100, 56, 14, 4, '#f3b33d') + txt(72, 113, 15, 'SOLARA', '#4a4d52', 'font-weight="700" letter-spacing="2"')
    + lente(200, 196, 84, { anel: '#c9cbcf', anel2: '#2c2d31', vidro: '#6d4a2a' }) + cir(318, 150, 8, '#e3e4e6') + cir(318, 150, 4, '#2a2c30'),

  nocta: () => ret(92, 106, 44, 18, 6, '#4a4c51') + ret(236, 100, 30, 22, 5, '#5a5d63') + cir(290, 110, 12, '#5a5d63') + ret(276, 110, 28, 12, 3, '#4a4c51')
    + ret(40, 118, 320, 182, 44, '#2c2d31') + cam('M84 118H316A44 44 0 0 1 360 162V166H40V162A44 44 0 0 1 84 118Z', '#3e4046')
    + ret(40, 262, 320, 4, 0, '#3e4046')
    + ret(280, 130, 48, 26, 6, '#17181b') + ret(286, 135, 36, 16, 4, '#5f7f98') + ret(160, 134, 26, 16, 4, '#17181b')
    + txt(66, 150, 15, 'Nocta', '#e9e9ea', 'font-weight="500" font-style="italic"') + cir(300, 190, 5, '#f4f4f4')
    + lente(196, 216, 70, { anel: '#4a4c51', anel2: '#1d1e21', vidro: '#4b4f58' }),

  festa: () => ret(64, 116, 272, 184, 12, '#ffd34d')
    + cam('M64 214C104 188 132 236 176 214S250 180 336 214V288A12 12 0 0 1 324 300H76A12 12 0 0 1 64 288Z', '#f2647c')
    + cam('M64 252C112 226 146 276 200 252S290 226 336 250V288A12 12 0 0 1 324 300H76A12 12 0 0 1 64 288Z', '#1ea7a1')
    + ret(64, 116, 272, 12, 6, '#ffe08a') + flash(256, 138, 62, 42, 8) + ret(166, 138, 56, 30, 6, '#23252a') + ret(172, 143, 44, 20, 4, '#8fb7c9')
    + ret(96, 106, 40, 12, 4, '#23252a') + ret(284, 104, 28, 14, 6, '#e8e8ea')
    + txt(82, 178, 40, '27', '#23252a', 'font-weight="800" letter-spacing="-2"') + txt(84, 196, 11, 'poses', '#23252a', 'font-weight="600"')
    + lente(194, 226, 46, { anel: '#23252a', anel2: '#34373d', vidro: '#35637a' }),

  instanta: () => ret(118, 268, 164, 34, 3, '#fffdf7') + ret(130, 268, 140, 22, 1, '#7f9c8c')
    + cam('M96 96Q98 74 120 74H280Q302 74 304 96L316 196H84Z', '#f1e7d3') + cam('M96 96Q98 74 120 74H280Q302 74 304 96L305 104H95Z', '#fbf4e4')
    + ret(60, 190, 280, 84, 20, '#e5d8be') + ret(60, 190, 280, 16, 8, '#f1e7d3') + ret(92, 252, 216, 12, 6, '#54493a')
    + ret(60, 222, 280, 14, 0, '#6f9382')
    + flash(116, 88, 80, 34, 8) + ret(238, 88, 44, 34, 8, '#2a2622') + ret(245, 94, 30, 22, 5, '#7f9fae')
    + cir(92, 170, 17, '#c9bda3') + cir(92, 168, 13, '#d9583b')
    + lente(200, 170, 56, { anel: '#2a2622', anel2: '#3f3932', vidro: '#3d5a52' }) + txt(258, 217, 14, 'Instanta', '#54493a', 'font-weight="700" letter-spacing="-.3"'),

  ciberlux: () => ret(252, 120, 52, 12, 5, '#9aa3ad') + ret(120, 122, 34, 10, 4, '#aab2bb')
    + ret(58, 128, 284, 172, 26, '#cfd5dc') + cam('M84 128H316A26 26 0 0 1 342 154V160H58V154A26 26 0 0 1 84 128Z', '#e6eaee')
    + cam('M58 272H342V274A26 26 0 0 1 316 300H84A26 26 0 0 1 58 274Z', '#aeb6bf') + ret(58, 160, 62, 112, 0, '#2f6fd0') + ret(112, 160, 8, 112, 0, '#255bb0')
    + flash(140, 142, 58, 24, 6) + ret(296, 142, 24, 16, 4, '#23262b') + cir(286, 150, 4, '#f08a3c')
    + txt(72, 208, 17, '3.2', '#fff', 'font-weight="800"') + txt(72, 224, 9.5, 'mega', '#dbe7fb', 'font-weight="600"') + txt(66, 264, 10, 'ciberlux', '#fff', 'font-weight="600"')
    + lente(228, 222, 62, { anel: '#b9c1ca', anel2: '#8b949e', vidro: '#3b4d86' }),

  fitacam: () => ret(250, 128, 96, 40, 12, '#24262b') + ret(332, 122, 22, 52, 9, '#17181b')
    + ret(138, 92, 118, 18, 9, '#3a3d44') + ret(146, 100, 16, 34, 4, '#3a3d44') + ret(232, 100, 16, 34, 4, '#3a3d44')
    + ret(104, 130, 236, 156, 18, '#4a4e57') + ret(104, 130, 236, 20, 10, '#5c616b') + ret(104, 262, 236, 24, 12, '#3a3d44')
    + ret(40, 158, 74, 96, 14, '#24262b') + ret(28, 150, 24, 112, 9, '#17181b') + ret(56, 170, 6, 72, 3, '#3a3d44') + ret(70, 170, 6, 72, 3, '#3a3d44') + ret(84, 170, 6, 72, 3, '#3a3d44')
    + ret(134, 164, 150, 92, 10, '#3a3d44') + ret(150, 180, 118, 44, 6, '#1b1c20') + cir(180, 202, 14, '#e8e8ea') + cir(238, 202, 14, '#e8e8ea') + cir(180, 202, 6, '#1b1c20') + cir(238, 202, 6, '#1b1c20')
    + ret(150, 232, 74, 14, 3, '#f1ead8') + txt(155, 243, 10.5, 'férias 88', '#3b3428', 'font-weight="600" font-style="italic"')
    + cir(312, 188, 13, '#2b2d33') + cir(312, 188, 9, '#e0473e') + ret(302, 214, 20, 6, 3, '#7a808b') + ret(302, 226, 20, 6, 3, '#7a808b')
    + ret(130, 284, 190, 16, 8, '#24262b'),

  bobina: () => ret(262, 104, 82, 38, 12, '#25282a') + ret(334, 98, 20, 50, 9, '#17191a')
    + cam('M204 220H262L278 292Q280 300 270 300H216Q206 300 206 290Z', '#2b2f30') + ret(204, 290, 76, 10, 5, '#1b1d1e') + ret(192, 226, 14, 30, 6, '#c9533a')
    + ret(116, 82, 196, 146, 24, '#6c7f6b') + ret(116, 82, 196, 24, 12, '#82957f') + ret(116, 206, 196, 22, 11, '#566753')
    + ret(60, 118, 66, 74, 10, '#25282a') + ret(38, 108, 30, 94, 10, '#17191a') + ret(76, 126, 6, 58, 3, '#44494b') + ret(90, 126, 6, 58, 3, '#44494b') + ret(104, 126, 6, 58, 3, '#44494b')
    + cir(218, 156, 48, '#566753') + cir(218, 156, 41, '#e9e4d4') + cir(218, 156, 11, '#25282a')
    + [0, 60, 120, 180, 240, 300].map((a) => cir(218 + 25 * Math.cos(a * Math.PI / 180), 156 + 25 * Math.sin(a * Math.PI / 180), 8.5, '#566753')).join('')
    + txt(136, 100, 13, 'BOBINA 8', '#eef1e6', 'font-weight="700" letter-spacing="1.5"') + cir(288, 208, 5, '#f3b33d'),

  pixelito: () => ret(96, 102, 40, 16, 6, '#e8703f') + ret(66, 112, 268, 188, 30, '#45a7a0') + cam('M96 112H304A30 30 0 0 1 334 142V148H66V142A30 30 0 0 1 96 112Z', '#5fbfb7')
    + cam('M66 274H334V270A30 30 0 0 1 304 300H96A30 30 0 0 1 66 270Z', '#358a84')
    + ret(204, 138, 108, 98, 12, '#2c3a3a') + ret(214, 148, 88, 77, 3, '#cbd5a4')
    + [[2, 2], [3, 2], [7, 2], [8, 2], [2, 3], [3, 3], [7, 3], [8, 3], [2, 6], [8, 6], [3, 7], [4, 7], [5, 7], [6, 7], [7, 7]].map(([x, y]) => `<rect x="${214 + x * 8}" y="${148 + y * 7.7}" width="8" height="7.7" fill="#5d6e45" shape-rendering="crispEdges"/>`).join('')
    + [[4, 4], [5, 4], [6, 4]].map(([x, y]) => `<rect x="${214 + x * 8}" y="${148 + y * 7.7}" width="8" height="7.7" fill="#95a673" shape-rendering="crispEdges"/>`).join('')
    + txt(214, 262, 15, 'pixelito', '#eafaf6', 'font-weight="800" letter-spacing="-.2"') + cir(300, 257, 5, '#ffd34d') + cir(285, 257, 5, '#f2647c')
    + lente(138, 200, 56, { anel: '#eafaf6', anel2: '#2c3a3a', vidro: '#5a4f8c' }),
  lambe: () => ret(270, 96, 66, 176, 20, '#1f1d1c') + ret(292, 96, 12, 176, 6, '#34302e')
    + ret(166, 78, 68, 12, 6, '#6b4a2c') + ret(172, 84, 8, 20, 3, '#6b4a2c') + ret(220, 84, 8, 20, 3, '#6b4a2c')
    + ret(84, 100, 216, 188, 8, '#c08a52') + ret(84, 100, 216, 16, 8, '#d3a06a') + ret(84, 268, 216, 20, 8, '#a06f3e') + ret(84, 158, 216, 2.5, 0, '#a87643') + ret(84, 214, 216, 2.5, 0, '#a87643')
    + [[84, 100], [282, 100], [84, 270], [282, 270]].map(([x, y]) => ret(x, y, 18, 18, 4, '#d9b25a') + cir(x + 9, y + 9, 2.6, '#8a6a2a')).join('')
    + [[98, 124, -4, '#8d8a84'], [98, 176, 3, '#a19d95'], [246, 126, 4, '#a19d95'], [246, 180, -3, '#8d8a84']].map(([x, y, a, c]) => `<g transform="rotate(${a} ${x + 19} ${y + 24})">` + ret(x, y, 38, 46, 2, '#fbf6ea') + ret(x + 4, y + 4, 30, 36, 1, c) + cir(x + 19, y + 18, 7, '#4b4844') + cam(`M${x + 7} ${y + 40}Q${x + 8} ${y + 27} ${x + 19} ${y + 27}T${x + 31} ${y + 40}Z`, '#4b4844') + cir(x + 19, y + 2, 2.4, '#c9533a') + '</g>').join('')
    + ret(148, 146, 88, 88, 10, '#8a5b31') + lente(192, 190, 40, { anel: '#d9b25a', anel2: '#a8823a', vidro: '#4c5a4a' })
    + ret(76, 286, 232, 14, 6, '#6b4a2c'),

  lunar: () => ret(150, 266, 100, 34, 8, '#8f959c') + ret(150, 290, 100, 10, 5, '#6f757c') + ret(172, 262, 56, 16, 4, '#767c83')
    + ret(92, 86, 216, 178, 16, '#d7dade') + ret(92, 86, 216, 22, 11, '#eceef0') + ret(92, 242, 216, 22, 11, '#b3b8be')
    + ret(74, 118, 24, 112, 8, '#b3b8be') + ret(302, 118, 24, 112, 8, '#b3b8be') + ret(80, 132, 6, 84, 3, '#979da4') + ret(314, 132, 6, 84, 3, '#979da4')
    + ret(120, 72, 44, 18, 5, '#b3b8be') + ret(236, 74, 50, 16, 5, '#e8703f')
    + txt(104, 126, 11, 'LUNAR', '#4a4f55', 'font-weight="700" letter-spacing=".8"') + txt(104, 140, 12, '69', '#e8703f', 'font-weight="800"')
    + [[284, 122], [284, 226], [112, 226]].map(([x, y]) => cam(`M${x - 6} ${y}h12M${x} ${y - 6}v12`, 'none', 'stroke="#4a4f55" stroke-width="1.8"')).join('')
    + ret(112, 172, 26, 14, 5, '#5a5f66') + ret(262, 172, 26, 14, 5, '#5a5f66') + lente(200, 180, 70, { anel: '#5a5f66', anel2: '#25272b', vidro: '#3b4f7d' }),

  ferrotipo: () => ret(66, 278, 268, 22, 6, '#4a2417') + ret(66, 278, 268, 6, 3, '#6a3524') + ret(94, 268, 212, 12, 3, '#d1a94e')
    + ret(92, 66, 216, 206, 8, '#5c2c1c') + ret(92, 66, 216, 14, 7, '#7a3f2a') + ret(92, 256, 216, 16, 7, '#43200f')
    + ret(110, 86, 180, 166, 6, '#7d2430') + ret(122, 97, 156, 144, 5, '#651b26') + ret(134, 108, 132, 122, 5, '#7d2430') + ret(144, 117, 112, 104, 4, '#5c2c1c')
    + [[92, 66], [284, 66], [92, 248], [284, 248]].map(([x, y]) => ret(x, y, 24, 24, 5, '#d1a94e') + cir(x + 12, y + 12, 3, '#80602a')).join('')
    + cir(82, 168, 13, '#d1a94e') + cir(82, 168, 6, '#9a7830') + cir(318, 168, 13, '#d1a94e') + cir(318, 168, 6, '#9a7830')
    + lente(200, 169, 62, { anel: '#e0bb62', anel2: '#a8823a', vidro: '#5d4a34' }) + ret(184, 98, 32, 14, 4, '#e0bb62') + cir(200, 105, 3, '#80602a'),

  fecula: () => { const T = ['#e06a34', '#5f9a4e', '#6f5aa8'];
    const pontos = Array.from({ length: 78 }, (_, i) => cir(103 + (i % 26) * 7.8, 249 + Math.floor(i / 26) * 8.4, 3.3, T[(i * 7 + Math.floor(i / 5) * 2 + (i % 4)) % 3])).join('');
    return ret(152, 66, 96, 26, 8, '#b9bcc0') + ret(162, 72, 76, 14, 4, '#2b3a33') + ret(80, 88, 240, 212, 14, '#2f5145') + ret(80, 88, 240, 20, 10, '#3e6758') + ret(80, 276, 240, 24, 12, '#233f35')
      + ret(92, 238, 216, 36, 6, '#f4ecd9') + pontos + ret(66, 140, 18, 70, 7, '#8a5a34') + ret(316, 140, 18, 70, 7, '#8a5a34')
      + txt(98, 128, 15, 'Fécula', '#f4ecd9', 'font-weight="600" font-style="italic"') + cir(290, 124, 9, '#d3d5d8') + cir(290, 124, 4, '#233f35')
      + lente(200, 170, 54, { anel: '#d3d5d8', anel2: '#8f9499', vidro: '#7a4d63' }); },

  disquete: () => ret(76, 92, 96, 76, 6, '#2c4fa3') + ret(96, 92, 52, 30, 3, '#c9ced6') + ret(126, 96, 12, 22, 2, '#6d7480') + ret(88, 130, 72, 38, 3, '#f1ead8')
    + ret(220, 104, 60, 22, 8, '#8f8ba3') + ret(56, 122, 288, 178, 22, '#b7b3c7') + ret(56, 122, 288, 24, 12, '#ccc9d9') + ret(56, 276, 288, 24, 12, '#9792ab')
    + ret(74, 144, 100, 12, 4, '#4a475a') + cir(188, 150, 5, '#5fc46a') + flash(206, 134, 44, 22, 6)
    + ret(74, 170, 86, 90, 10, '#a5a0b7') + Array.from({ length: 6 }, (_, i) => ret(84, 182 + i * 11, 66, 4, 2, '#8f8ba3')).join('') + txt(76, 292, 13, 'disquete 97', '#fbfafd', 'font-weight="700" letter-spacing="-.1"')
    + lente(252, 214, 60, { anel: '#6b677c', anel2: '#4a475a', vidro: '#3d5f6d' }),

  cassete: () => ret(268, 104, 88, 40, 14, '#f3b33d') + ret(340, 98, 20, 52, 9, '#d8952a') + cam('M212 252H266L278 292Q279 300 270 300H216Q208 300 209 292Z', '#f3b33d') + ret(198, 256, 16, 28, 7, '#e0573e') + ret(202, 292, 82, 8, 4, '#d8952a')
    + ret(104, 96, 212, 160, 26, '#6c5bb8') + ret(104, 96, 212, 24, 12, '#8272cc') + ret(104, 232, 212, 24, 12, '#57489b')
    + ret(52, 126, 64, 92, 14, '#2e2846') + ret(36, 116, 28, 112, 12, '#f3b33d') + ret(76, 138, 6, 68, 3, '#453d64') + ret(92, 138, 6, 68, 3, '#453d64')
    + ret(136, 132, 158, 92, 12, '#2e2846') + ret(148, 144, 134, 68, 7, '#efe7d6') + ret(148, 144, 134, 18, 7, '#e0573e') + ret(168, 170, 94, 28, 14, '#2e2846')
    + cir(186, 184, 10, '#efe7d6') + cir(244, 184, 10, '#efe7d6') + cir(186, 184, 4, '#2e2846') + cir(244, 184, 4, '#2e2846') + ret(204, 178, 22, 12, 2, '#7a5236') + cir(298, 112, 5, '#e0573e'),

  estudio: () => ret(176, 60, 48, 20, 7, '#3a3632') + ret(184, 64, 32, 12, 5, '#e0473e')
    + ret(154, 262, 92, 26, 6, '#4b4640') + ret(120, 284, 160, 16, 7, '#2f2b27')
    + ret(80, 78, 240, 188, 16, '#e3d6bd') + ret(80, 78, 240, 20, 10, '#f1e8d5') + ret(80, 246, 240, 20, 10, '#c7b797')
    + ret(80, 206, 240, 9, 0, '#d9772f') + ret(80, 217, 240, 9, 0, '#c2502f') + ret(80, 228, 240, 9, 0, '#8a3a2a')
    + ret(60, 120, 22, 84, 8, '#4b4640') + ret(318, 120, 22, 84, 8, '#4b4640') + cir(71, 140, 6, '#d9772f') + cir(329, 140, 6, '#d9772f')
    + ret(128, 104, 144, 144, 14, '#3a3632') + ret(136, 112, 128, 128, 10, '#26231f') + lente(200, 176, 58, { anel: '#4b4640', anel2: '#5f5951', vidro: '#4f3f70' })
    + cir(104, 126, 15, '#fffaf0') + txt(104, 132.5, 19, '2', '#3a3632', 'font-weight="800" text-anchor="middle"') + txt(286, 131, 11, '74', '#8a3a2a', 'font-weight="800"'),
  /* daqui para baixo: cameras de fantasia. O corpo e inventado, o padrao de arte e o mesmo */
  cartucho: () => ret(132, 276, 136, 24, 4, '#d9a23a') + Array.from({ length: 11 }, (_, i) => ret(138 + i * 11.6, 280, 6, 20, 1, '#a87420')).join('')
    + ret(84, 52, 232, 230, 18, '#2f2860') + ret(84, 52, 232, 40, 18, '#413886') + ret(84, 262, 232, 20, 10, '#201a46')
    + Array.from({ length: 5 }, (_, i) => ret(110, 62 + i * 6, 180, 2.6, 1.3, '#2f2860')).join('') + ret(100, 98, 200, 160, 10, '#fff4e6')
    + DEZESSEIS.map((c, i) => `<rect x="${108 + (i % 8) * 23}" y="${218 + Math.floor(i / 8) * 17}" width="23" height="17" fill="${c}" shape-rendering="crispEdges"/>`).join('')
    + txt(110, 118, 14, 'CARTUCHO', '#2f2860', 'font-weight="800" letter-spacing=".6"') + txt(290, 118, 14, '16', '#f0335c', 'font-weight="800" text-anchor="end"')
    + lente(200, 166, 44, { anel: '#f0335c', anel2: '#2f2860', vidro: '#33a6ff' }),

  astigmatica: () => { const raio = (x, y, r, f, g = 0) => `<g transform="translate(${x} ${y}) rotate(${g})">` + [0, 45, 90, 135].map((a, i) => { const k = i % 2 ? r * 0.45 : r; return cam(`M${n(-k)} 0L0 ${n(-r * 0.07)}L${n(k)} 0L0 ${n(r * 0.07)}Z`, f, `transform="rotate(${a})"`); }).join('') + '</g>';
    return [[112, 96, 88, 64], [148, 74, 132, 38], [188, 64, 184, 24], [228, 64, 234, 25], [264, 76, 282, 42], [296, 98, 322, 70]].map(([a, b, c, d]) => cam(`M${a - 8 + (200 - a) * 0.06} ${b + 12}L${c} ${d}L${a + 8 + (200 - a) * 0.06} ${b + 7}Z`, '#1c2350')).join('')
      + ret(132, 282, 136, 18, 9, '#141a3e') + cam('M34 184Q112 74 200 74T366 184Q288 292 200 292T34 184Z', '#2b3575') + cam('M34 184Q112 74 200 74T366 184Q288 104 200 104T34 184Z', '#3c4896')
      + cam('M70 184Q128 114 200 114T330 184Q272 254 200 254T70 184Z', '#f7f3ea') + cam('M70 184Q128 114 200 114T330 184Q272 128 200 128T70 184Z', '#ddd7c8')
      + lente(200, 184, 62, { anel: '#f3b33d', anel2: '#c97f2a', vidro: '#2f6f7d' }) + raio(181, 164, 40, '#fff', 18) + raio(330, 104, 24, '#ffe08a', 8) + raio(74, 122, 16, '#ffe08a', 20); },

  cordel: () => { const folheto = (x, y, g, c, d) => `<g transform="rotate(${g} ${x + 26} ${y + 40})">` + ret(x, y, 52, 78, 2, c) + ret(x + 5, y + 6, 42, 9, 1, '#231d1a') + d + '</g>';
    const sol = Array.from({ length: 18 }, (_, i) => cam('M200 136L193.5 157H206.5Z', '#f0c987', `transform="rotate(${i * 20} 200 206)"`)).join('');
    return folheto(104, 58, -8, '#f2a0a8', cam('M118 124L130 96L142 124Z', '#231d1a')) + folheto(174, 48, 2, '#f3cf6b', cir(200, 86, 11, '#231d1a')) + folheto(244, 58, 9, '#9ccfae', cam('M256 118Q270 84 284 118Z', '#231d1a'))
      + ret(62, 112, 276, 188, 10, '#8a4f2a') + ret(62, 112, 276, 16, 8, '#a5653a') + ret(62, 284, 276, 16, 8, '#6b3a1d') + ret(78, 134, 244, 144, 4, '#231d1a')
      + [0, 1, 2, 3, 8, 9, 10, 11].map((i) => cam(`M${82 + i * 20} 274l9 -11l9 11Z`, '#f0c987')).join('') + Array.from({ length: 4 }, (_, i) => cam(`M${86} ${148 + i * 27}l11 9l-11 9Z`, '#f0c987') + cam(`M${314} ${148 + i * 27}l-11 9l11 9Z`, '#f0c987')).join('')
      + sol + lente(200, 206, 50, { anel: '#f0c987', anel2: '#3a2e26', vidro: '#7a4a2c' }); },

  datilografa: () => { const T = (x, y) => cir(x, y + 1.6, 9.2, '#1b1c20') + cir(x, y, 8.6, '#f4ecd9') + cir(x, y, 6.4, '#2a2c30');
    return ret(128, 34, 144, 96, 3, '#fbf7ec') + [0, 1, 2, 3, 4].map((i) => ret(142, 48 + i * 12, [104, 88, 112, 70, 96][i], 3.4, 1.7, i === 2 ? '#c4473a' : '#8d8a84')).join('')
      + ret(66, 106, 268, 24, 12, '#2a2c30') + ret(52, 100, 20, 36, 7, '#4a4d54') + ret(328, 100, 20, 36, 7, '#4a4d54') + ret(120, 104, 160, 6, 3, '#4a4d54') + cir(320, 92, 6, '#d9b25a')
      + cam('M92 126H308L330 226H70Z', '#7fb8a4') + cam('M92 126H308L311 140H89Z', '#9bcdbb') + cam('M70 226H330L346 288Q348 300 336 300H64Q52 300 54 288Z', '#5f9a87') + cam('M56 280H344L346 288Q348 300 336 300H64Q52 300 54 288Z', '#4c8070')
      + [0, 1, 2].map((l) => Array.from({ length: 10 - l }, (_, i) => T(200 - (9 - l) * 12.6 + i * 25.2, 236 + l * 18)).join('')).join('')
      + txt(98, 154, 10, 'Datilógrafa', '#1f3a32', 'font-weight="700" font-style="italic"') + lente(200, 176, 44, { anel: '#2a2c30', anel2: '#4a4d54', vidro: '#8a4a3a' }); },
  /* terceira leva: as nove de cima da lista vem de coisas reais; Azulejo, Itinerario e Automato sao inventadas */
  cupom: () => { const r = [5, 3, 8, 3, 3, 6, 4, 9, 3, 5, 7, 3, 4, 6]; let bx = 158; const barras = r.map((w, i) => { const q = i % 2 ? '' : ret(bx, 92, w, 18, 0, '#3a3a42'); bx += w; return q; }).join('');
    return cam('M136 44l8 -7l8 7l8 -7l8 7l8 -7l8 7l8 -7l8 7l8 -7l8 7l8 -7l8 7l8 -7l8 7l8 -7l8 7V150H136Z', '#faf8f2') + ret(150, 56, 100, 5, 2, '#3a3a42') + [0, 1].map((i) => ret(150, 68 + i * 9, 56 - i * 12, 3.4, 1.7, '#9a9aa2') + ret(226, 68 + i * 9, 24, 3.4, 1.7, '#9a9aa2')).join('') + barras
      + ret(80, 122, 240, 178, 24, '#f2bd45') + ret(80, 122, 240, 30, 15, '#f9d57e') + ret(80, 270, 240, 30, 15, '#cf9626') + ret(118, 130, 164, 12, 6, '#33291d') + ret(136, 122, 128, 12, 0, '#faf8f2') + ret(136, 131, 128, 3, 0, '#dcd8cc')
      + cir(104, 176, 6, '#5fc46a') + cir(104, 194, 6, '#a97b1d') + ret(280, 170, 22, 32, 7, '#33291d') + ret(284, 174, 14, 12, 4, '#574733') + txt(200, 291, 14, 'cupom', '#4d3a12', 'font-weight="800" text-anchor="middle" letter-spacing="-.2"')
      + lente(200, 210, 56, { anel: '#33291d', anel2: '#574733', vidro: '#2f6a5e' }); },

  lata: () => cam('M108 86V274Q108 300 200 300T292 274V86Z', '#c6ccd2') + cam('M108 86V274Q108 288 126 293V86Z', '#dfe3e7') + cam('M292 86V274Q292 288 274 293V86Z', '#a4acb4')
    + cam('M108 118Q108 136 200 136T292 118V256Q292 274 200 274T108 256Z', '#2f73b8') + cam('M108 118Q108 136 200 136T292 118V134Q292 152 200 152T108 134Z', '#f4ecd9') + cam('M108 240Q108 258 200 258T292 240V256Q292 274 200 274T108 256Z', '#f4ecd9')
    + cam('M108 118Q108 136 126 139V271Q108 267 108 256Z', '#ffffff2e') + ell(200, 86, 92, 20, '#eceff1') + ell(200, 86, 80, 15.5, '#aab2ba') + ell(200, 88, 76, 13, '#c6ccd2')
    + txt(200, 170, 19, 'LATA', '#f4ecd9', 'font-weight="800" text-anchor="middle" letter-spacing="4"')
    + ret(222, 186, 62, 24, 2, '#26262a', 'transform="rotate(-9 250 198)"') + ret(228, 190, 50, 3, 1.5, '#3b3b41', 'transform="rotate(-9 250 198)"')
    + lente(186, 210, 36, { anel: '#e3e6e9', anel2: '#8d959d', vidro: '#26262a', fundo: '#101114' }) + cir(186, 210, 3, '#fff2c4'),

  flip: () => ret(262, 26, 14, 34, 6, '#8d2f58') + ret(120, 40, 160, 128, 26, '#dd5f97') + ret(120, 40, 160, 24, 12, '#ea8cb5') + ret(120, 176, 160, 124, 26, '#dd5f97') + ret(120, 274, 160, 26, 13, '#b5406f') + ret(134, 160, 132, 22, 11, '#8d2f58') + ret(146, 165, 108, 5, 2.5, '#b5406f')
    + ret(144, 192, 112, 34, 9, '#1d2733') + txt(154, 214, 15, '20:05', '#a9e4f2', 'font-weight="700" letter-spacing=".5"') + [0, 1, 2, 3].map((i) => ret(222 + i * 6, 212 - i * 4, 4, 4 + i * 4, 1, '#a9e4f2')).join('')
    + txt(200, 256, 17, 'flip', '#ffe3ef', 'font-weight="800" text-anchor="middle" letter-spacing="-.3"') + flash(238, 74, 26, 18, 5) + ret(140, 262, 120, 3, 1.5, '#b5406f')
    + lente(190, 108, 42, { anel: '#ffe3ef', anel2: '#8d2f58', vidro: '#4a5fa8' }),

  radio: () => cam('M314 124L344 34L349 36L322 126Z', '#8f98a3') + cir(347, 33, 6, '#e8703f') + ret(306, 112, 24, 16, 5, '#2c343d')
    + ret(44, 122, 312, 170, 16, '#46525f') + ret(44, 122, 312, 24, 12, '#5a6876') + ret(44, 266, 312, 26, 13, '#333d47') + ret(72, 288, 44, 12, 5, '#23292f') + ret(284, 288, 44, 12, 5, '#23292f')
    + ret(62, 156, 84, 54, 7, '#23292f') + ret(67, 161, 74, 44, 4, '#f4ead2') + cam('M76 194Q104 166 132 194', 'none', 'stroke="#c2502f" stroke-width="3"') + cam('M104 200L120 174', 'none', 'stroke="#23292f" stroke-width="3" stroke-linecap="round"')
    + ret(254, 156, 84, 28, 6, '#101a14') + pontosSvg('145.8', 262, 163, 2, '#7dff9b') + [0, 1, 2, 3].map((i) => ret(64, 222 + i * 9, 80, 4, 2, '#333d47')).join('')
    + cir(278, 224, 24, '#23292f') + cir(278, 224, 18, '#e8703f') + ret(276.5, 208, 3, 12, 1.5, '#fff3ea', 'transform="rotate(35 278 224)"') + cir(324, 214, 11, '#23292f') + cir(324, 214, 7, '#8f98a3') + cir(324, 242, 11, '#23292f') + cir(324, 242, 7, '#8f98a3')
    + lente(200, 210, 50, { anel: '#8f98a3', anel2: '#23292f', vidro: '#2f6a5e' }),

  duas: () => { const rolo = (x, a, b) => cir(x, 86, 46, b) + cir(x, 86, 40, a) + [0, 72, 144, 216, 288].map((g) => cir(x + 23 * Math.cos((g - 90) * Math.PI / 180), 86 + 23 * Math.sin((g - 90) * Math.PI / 180), 8.6, b)).join('') + cir(x, 86, 6, '#e6c877');
    return ret(186, 60, 28, 60, 4, '#2a2220') + rolo(150, '#dc5a3c', '#a53d26') + rolo(250, '#35a19c', '#1f7370')
      + ret(286, 200, 34, 10, 5, '#c9a24a') + cir(318, 205, 9, '#e6c877') + ret(313, 205, 10, 44, 5, '#c9a24a') + ret(309, 240, 18, 28, 8, '#7a4a2c')
      + ret(104, 126, 192, 174, 10, '#3a2f2b') + ret(104, 126, 192, 16, 8, '#4d403a') + ret(104, 282, 192, 18, 9, '#2a2220') + ret(116, 146, 168, 132, 6, '#2f2623')
      + [[104, 126], [276, 126], [104, 280], [276, 280]].map(([x, y]) => ret(x, y, 20, 20, 4, '#c9a24a') + cir(x + 10, y + 10, 2.6, '#80602a')).join('')
      + txt(200, 292, 10.5, 'DUAS CORES', '#e6c877', 'font-weight="700" text-anchor="middle" letter-spacing="1.6"') + lente(200, 212, 54, { anel: '#e6c877', anel2: '#a8823a', vidro: '#356a68' })
      + cir(134, 166, 7, '#dc5a3c') + cir(266, 166, 7, '#35a19c'); },

  mateira: () => ret(146, 22, 108, 278, 8, '#7a5638') + ret(146, 22, 16, 278, 8, '#8d6746') + ret(238, 22, 16, 278, 8, '#5f4129') + [[172, 30, 40], [196, 26, 58], [220, 34, 36], [184, 284, 14], [214, 282, 16]].map(([x, y, h]) => ret(x, y, 4, h, 2, '#5f4129')).join('')
    + ret(76, 158, 26, 40, 6, '#2b3022') + ret(298, 158, 26, 40, 6, '#2b3022') + `<clipPath id="fr-mata"><rect x="92" y="84" width="216" height="196" rx="20"/></clipPath><g clip-path="url(#fr-mata)">` + ret(92, 84, 216, 196, 0, '#647549')
    + [[92, 84], [212, 84], [92, 204], [212, 204]].map(([x, y]) => `<g transform="translate(${x} ${y})">${manchas()}</g>`).join('') + ret(92, 84, 216, 9, 0, '#ffffff24') + ret(92, 266, 216, 14, 0, '#00000030') + '</g>'
    + ret(118, 100, 164, 50, 9, '#1d2218') + Array.from({ length: 30 }, (_, i) => cir(130 + (i % 10) * 15.5, 111 + Math.floor(i / 10) * 14, 4, [4, 11, 17, 25].includes(i) ? '#a63a35' : '#39422d')).join('')
    + ret(168, 256, 64, 16, 8, '#ecead6') + ret(176, 261, 48, 3, 1.5, '#c9c6ae') + lente(200, 202, 46, { anel: '#1d2218', anel2: '#39422d', vidro: '#5d4a34' }),

  telona: () => ret(150, 272, 100, 28, 6, '#4a515c') + ret(150, 272, 100, 7, 3, '#5c6470') + ret(108, 40, 184, 74, 32, '#3b414b') + ret(108, 40, 184, 20, 14, '#4a515c') + cir(148, 78, 24, '#2a2f37') + cir(252, 78, 24, '#2a2f37') + cir(148, 78, 7, '#5fa8ff') + cir(252, 78, 7, '#5fa8ff')
    + ret(52, 146, 30, 104, 9, '#3b414b') + ret(58, 158, 18, 80, 6, '#2f6fd0') + ret(318, 146, 30, 104, 9, '#3b414b') + ret(324, 158, 18, 80, 6, '#2f6fd0')
    + ret(74, 118, 252, 164, 14, '#2a2f37') + cam('M66 132L42 104Q40 100 46 100H354Q360 100 358 104L334 132Z', '#1b1f25') + cam('M46 100H354Q360 100 358 104L355 107H45L42 104Q40 100 46 100Z', '#4a515c') + ret(88, 138, 224, 124, 8, '#14171b') + ret(98, 146, 204, 108, 5, '#0c0e11')
    + lente(200, 200, 50, { anel: '#4a515c', anel2: '#1b1f25', vidro: '#23467e' }) + cam('M104 200Q200 196.5 296 200Q200 203.500 104 200Z', '#8cc4ff') + txt(200, 276, 11, 'TELONA', '#cfe3ff', 'font-weight="700" text-anchor="middle" letter-spacing="4"'),

  azulejo: () => ret(112, 80, 52, 24, 6, '#1f3f94') + ret(112, 80, 52, 9, 4, '#3a5cb8') + ret(236, 74, 54, 30, 6, '#d8d2c6') + ret(242, 80, 42, 18, 4, '#fbfcfd')
    + ret(68, 96, 264, 204, 10, '#b4ab9d') + ret(68, 96, 264, 8, 4, '#cfc7ba') + Array.from({ length: 12 }, (_, i) => ladrilho(74 + (i % 4) * 63.5, 104 + Math.floor(i / 4) * 63.5, 61)).join('')
    + cir(200, 200, 66, '#f3f5f4') + lente(200, 200, 60, { anel: '#1f3f94', anel2: '#122a6b', vidro: '#3f74c9' }),

  itinerario: () => { const t = 'CENTRO', c = 4.6, w = pontos(t).w * c;
    return ret(40, 118, 18, 50, 7, '#22302b') + ret(342, 118, 18, 50, 7, '#22302b') + ret(52, 126, 20, 7, 3, '#22302b') + ret(328, 126, 20, 7, 3, '#22302b') + ret(88, 272, 48, 28, 8, '#1b1c1f') + ret(264, 272, 48, 28, 8, '#1b1c1f')
      + ret(66, 46, 268, 238, 32, '#2f9d78') + cam('M98 46H302A32 32 0 0 1 334 78V84H66V78A32 32 0 0 1 98 46Z', '#4cb893') + ret(66, 196, 268, 10, 0, '#f4ecd9') + ret(58, 262, 284, 24, 9, '#22302b')
      + ret(84, 62, 232, 48, 9, '#14110e') + pontosSvg(t, 200 - w / 2, 70, c, '#ffae33') + ret(84, 118, 232, 78, 12, '#22302b') + ret(90, 124, 107, 66, 7, '#b9dfe6') + ret(203, 124, 107, 66, 7, '#b9dfe6') + cam('M90 166L130 124H152L90 188Z', '#d8eff3') + cam('M250 190L310 130V152L274 190Z', '#d8eff3')
      + [104, 296].map((x) => cir(x, 232, 17, '#22302b') + cir(x, 232, 13, '#ffe9a6') + cir(x - 4, 228, 4, '#fffaf0')).join('') + ret(176, 266, 48, 15, 3, '#f4ecd9') + txt(200, 278, 11.5, '029', '#22302b', 'font-weight="800" text-anchor="middle"')
      + lente(200, 206, 50, { anel: '#f4ecd9', anel2: '#22302b', vidro: '#a8642a' }); },

  automato: () => ret(197, 50, 6, 40, 3, '#5d7085') + cir(200, 44, 11, '#e0473e') + cir(196, 40, 3.4, '#ff9b8f') + ret(160, 272, 80, 28, 7, '#5d7085') + ret(160, 280, 80, 4, 0, '#4a5b6e') + ret(160, 289, 80, 4, 0, '#4a5b6e')
    + ret(64, 144, 32, 76, 10, '#5d7085') + ret(304, 144, 32, 76, 10, '#5d7085') + ret(56, 162, 14, 40, 6, '#e0a03e') + ret(330, 162, 14, 40, 6, '#e0a03e')
    + ret(86, 82, 228, 196, 40, '#a5b8c9') + cam('M126 82H274A40 40 0 0 1 314 122V126H86V122A40 40 0 0 1 126 82Z', '#c0cfdc') + cam('M86 246H314V238A40 40 0 0 1 274 278H126A40 40 0 0 1 86 238Z', '#8599ad')
    + ret(112, 106, 176, 122, 34, '#26303a') + ret(120, 114, 160, 106, 28, '#1a2129') + ret(142, 238, 116, 26, 8, '#26303a') + Array.from({ length: 9 }, (_, i) => { const a = [6, 12, 16, 10, 18, 9, 15, 12, 6][i]; return ret(150 + i * 11.6, 251 - a / 2, 6, a, 2, '#ffae33'); }).join('')
    + [[104, 100], [296, 100], [104, 258], [296, 258]].map(([x, y]) => parafuso(x, y)).join('') + lente(200, 167, 48, { anel: '#5d7085', anel2: '#33404d', vidro: '#c5301f', fundo: '#2a0a08' }) + cir(138, 167, 6, '#ffae33') + cir(262, 167, 6, '#7dff9b'),
};

/* ---------------------------------------------------------------- costas (visao da camera)
   L = { W, H, deitado, visor:{x,y,w,h}, topo (altura da barra de cima), disparo:{x,y,r} } */
const moldura = (v, m, r, f, extra = '') => ret(v.x - m, v.y - m, v.w + 2 * m, v.h + 2 * m, r + m, f, extra);
const trama = (id, corpo, t) => `<defs><pattern id="${id}" width="${t}" height="${t}" patternUnits="userSpaceOnUse">${corpo}</pattern></defs>`;
/* placa com o nome: em pe fica na barra de cima; deitado, idem, mas so ate a coluna dos botoes */
const placa = (L, t, f, extra = '', s = 15) => txt(L.nome.x, L.nome.y, s, t, f, `text-anchor="middle" ${extra}`);

const corpos = {
  solara: (L) => { const { W, H, visor: v, topo } = L;
    return trama('tr-solara', `<rect width="10" height="10" fill="#b4562e"/><circle cx="2.5" cy="2.5" r="1.5" fill="#a34a26"/><circle cx="7.5" cy="7.5" r="1.5" fill="#a34a26"/>`, 10)
      + ret(0, 0, W, H, 0, 'url(#tr-solara)') + ret(0, 0, W, topo, 0, '#e3e4e6') + ret(0, topo - 5, W, 5, 0, '#c3c5c9')
      + (L.deitado ? '' : ret(0, H - 22, W, 22, 0, '#d3d5d8') + ret(0, H - 22, W, 4, 0, '#c3c5c9'))
      + moldura(v, 12, 10, '#8f3f1f') + moldura(v, 9, 8, '#1c1d20') + placa(L, 'SOLARA 35', '#4a4d52', 'font-weight="700" letter-spacing="2.4"'); },

  nocta: (L) => { const { W, H, visor: v, topo } = L;
    return trama('tr-nocta', `<rect width="6" height="6" fill="#26272b"/><path d="M0 6L6 0" stroke="#2d2f34" stroke-width="1.4"/>`, 6)
      + ret(0, 0, W, H, 0, 'url(#tr-nocta)') + ret(0, 0, W, topo, 0, '#3e4046') + ret(0, topo - 3, W, 3, 0, '#54575e')
      + (L.deitado ? '' : ret(0, H - 14, W, 14, 0, '#3e4046'))
      + moldura(v, 10, 14, '#17181b') + moldura(v, 3, 7, '#0c0c0e') + placa(L, 'Nocta M', '#ececed', 'font-weight="500" font-style="italic"', 18); },

  festa: (L) => { const { W, H, visor: v, topo } = L; const a = L.deitado ? H * 0.55 : v.y + v.h * 0.62, b = L.deitado ? H * 0.8 : v.y + v.h + 26;
    const onda = (y, f) => cam(`M0 ${n(y)}C${n(W * 0.18)} ${n(y - 34)} ${n(W * 0.3)} ${n(y + 30)} ${n(W * 0.5)} ${n(y)}S${n(W * 0.82)} ${n(y - 34)} ${W} ${n(y)}V${H}H0Z`, f);
    return ret(0, 0, W, H, 0, '#ffd34d') + onda(a, '#f2647c') + onda(b, '#1ea7a1') + ret(0, 0, W, 6, 0, '#ffe08a')
      + moldura(v, 11, 12, '#23252a') + moldura(v, 3, 5, '#101114') + placa(L, 'festa 27', '#23252a', 'font-weight="800" letter-spacing="-.4"', 20); },

  instanta: (L) => { const { W, H, visor: v, topo } = L; const f = L.deitado ? 0 : L.faixa;
    return ret(0, 0, W, H, 0, '#f1e7d3') + ret(0, 0, W, topo, 0, '#fbf4e4')
      + (L.deitado ? ret(0, H - 26, W, 12, 0, '#6f9382') : ret(0, f - 7, W, 14, 0, '#6f9382') + ret(W * 0.18, H - 20, W * 0.64, 9, 4.5, '#54493a'))
      + moldura(v, 13, 12, '#e0d2b5') + moldura(v, 9, 9, '#2a2622') + placa(L, 'Instanta 70', '#54493a', 'font-weight="700" letter-spacing="-.4"', 18); },

  ciberlux: (L) => { const { W, H, visor: v, topo, disparo: d } = L;
    return ret(0, 0, W, H, 0, '#cfd5dc') + ret(0, 0, W, topo, 0, '#e6eaee') + ret(0, topo - 3, W, 3, 0, '#bac2cb')
      + (L.deitado ? ret(v.x + v.w + 20, topo, 5, H, 0, '#2f6fd0') : ret(0, v.y + v.h + 15, W, 5, 0, '#2f6fd0'))
      + cir(d.x, d.y, d.r + 15, '#bcc4cd') + cir(d.x, d.y, d.r + 11, '#dfe4e9')
      + moldura(v, 11, 8, '#a9b2bc') + moldura(v, 9, 6, '#1a1d22') + placa(L, 'ciberlux 3.2', '#39424d', 'font-weight="700" letter-spacing=".2"', 16); },

  fitacam: (L) => { const { W, H, visor: v, topo } = L;
    const s = L.sobra, cabe = s && s.h > 54, my = cabe ? s.y + s.h / 2 : 0, larg = Math.min(W - 44, 430), x0 = (W - larg) / 2, w = larg * 0.58, x = x0 + larg - w;
    const nerv = cabe ? Array.from({ length: 6 }, (_, i) => ret(x0, my - 24 + i * 9, larg * 0.36, 3, 1.5, '#3a3d44')).join('') : '';
    const fita = cabe ? ret(x, my - 26, w, 52, 7, '#2b2d33') + ret(x + 8, my - 18, w - 16, 36, 3, '#f1ead8') + ret(x + 8, my - 18, w - 16, 7, 2, '#e0473e') + txt(x + 20, my + 9, 14, 'fita 1 · férias 88', '#3b3428', 'font-weight="600" font-style="italic"') : '';
    return ret(0, 0, W, H, 0, '#4a4e57') + ret(0, 0, W, topo, 0, '#5c616b') + nerv + fita
      + moldura(v, 16, 14, '#24262b') + moldura(v, 4, 5, '#0d0e10') + placa(L, 'FITACAM 88', '#e8e9ec', 'font-weight="700" letter-spacing="2"', 14); },

  bobina: (L) => { const { W, H, visor: v, topo } = L;
    const s = L.sobra, R = s ? Math.min(58, s.h / 2 - 8) : 0;
    const carretel = (cx, cy, r) => `<g class="carretel" style="transform-origin:${n(cx)}px ${n(cy)}px">` + cir(cx, cy, r, '#e9e4d4') + [0, 60, 120, 180, 240, 300].map((a) => cir(cx + r * 0.6 * Math.cos(a * Math.PI / 180), cy + r * 0.6 * Math.sin(a * Math.PI / 180), r * 0.2, '#566753')).join('') + cir(cx, cy, r * 0.24, '#25282a') + ret(cx - r * 0.04, cy - r * 0.2, r * 0.08, r * 0.2, 1, '#e9e4d4') + '</g>';
    return ret(0, 0, W, H, 0, '#6c7f6b') + ret(0, 0, W, topo, 0, '#82957f') + (L.deitado ? '' : ret(0, H - 16, W, 16, 0, '#566753'))
      + (R > 20 ? cir(W * 0.27, s.y + s.h / 2, R + 6, '#566753') + carretel(W * 0.27, s.y + s.h / 2, R) + cir(W * 0.73, s.y + s.h / 2, R + 6, '#566753') + carretel(W * 0.73, s.y + s.h / 2, R) : '')
      + moldura(v, 14, 26, '#25282a') + moldura(v, 3, 20, '#0b0c0c') + placa(L, 'BOBINA 8', '#eef1e6', 'font-weight="700" letter-spacing="2.4"', 14); },

  pixelito: (L) => { const { W, H, visor: v, topo } = L; const s = L.sobra;
    const furos = s && s.h > 40 ? Array.from({ length: 15 }, (_, i) => cir(W / 2 - 24 + (i % 5) * 12, s.y + s.h / 2 - 12 + Math.floor(i / 5) * 12, 3, '#358a84')).join('') : '';
    return ret(0, 0, W, H, 0, '#45a7a0') + ret(0, 0, W, topo, 0, '#5fbfb7') + (L.deitado ? '' : ret(0, H - 14, W, 14, 0, '#358a84')) + furos
      + moldura(v, 18, 10, '#2c3a3a') + cir(v.x - 8, v.y + v.h / 2, 3, '#f2647c') + placa(L, 'pixelito 4', '#0f3f3b', 'font-weight="800" letter-spacing="-.2"', 18); },
  lambe: (L) => { const { W, H, visor: v, topo } = L; const t = Math.max(3, Math.round(W / 130));
    const tabuas = Array.from({ length: t }, (_, i) => ret((W / t) * (i + 1) - 1.5, topo, 3, H, 0, '#a87643')).join('');
    const canto = (x, y) => ret(x, y, 26, 26, 5, '#d9b25a') + parafuso(x + 13, y + 13);
    return ret(0, 0, W, H, 0, '#c08a52') + tabuas + ret(0, 0, W, topo, 0, '#6b4a2c') + ret(0, topo - 4, W, 4, 0, '#553820') + (L.deitado ? '' : ret(0, H - 16, W, 16, 0, '#a06f3e'))
      + moldura(v, 13, 8, '#8a5b31') + moldura(v, 7, 6, '#1f1d1c') + (L.deitado ? '' : canto(v.x - 18, v.y - 18) + canto(v.x + v.w - 8, v.y - 18) + canto(v.x - 18, v.y + v.h - 8) + canto(v.x + v.w - 8, v.y + v.h - 8) + moldura(v, 4, 4, '#1f1d1c'))
      + placa(L, 'Lambe-lambe', '#f6e6c4', 'font-weight="600" font-style="italic"', 18); },

  lunar: (L) => { const { W, H, visor: v, topo, sobra: s } = L;
    const cruz = (x, y, r = 7) => cam(`M${n(x - r)} ${n(y)}h${2 * r}M${n(x)} ${n(y - r)}v${2 * r}`, 'none', 'stroke="#8f959c" stroke-width="2"');
    const my = s ? s.y + s.h / 2 : 0;
    return ret(0, 0, W, H, 0, '#d7dade') + ret(0, 0, W, topo, 0, '#eceef0') + ret(0, topo - 4, W, 4, 0, '#b3b8be') + (L.deitado ? '' : ret(0, H - 16, W, 16, 0, '#b3b8be'))
      + (s && s.h > 44 ? [0, 1, 2, 3, 4].map((i) => cruz(W / 2 - 60 + i * 30, my)).join('') + ret(W / 2 - 138, my - 11, 46, 22, 5, '#e8703f') + ret(W / 2 + 92, my - 11, 46, 22, 5, '#e8703f') : '')
      + moldura(v, 13, 9, '#b3b8be') + moldura(v, 9, 7, '#25272b') + placa(L, 'LUNAR 69', '#4a4f55', 'font-weight="700" letter-spacing="2.4"'); },

  ferrotipo: (L) => { const { W, H, visor: v, topo } = L;
    const canto = (x, y) => ret(x, y, 30, 30, 6, '#d1a94e') + parafuso(x + 15, y + 15);
    return ret(0, 0, W, H, 0, '#5c2c1c') + Array.from({ length: Math.ceil(H / 62) }, (_, i) => ret(0, topo + 24 + i * 62, W, 2.5, 0, '#512515')).join('')
      + ret(0, 0, W, topo, 0, '#43200f') + ret(0, topo - 5, W, 5, 0, '#d1a94e') + (L.deitado ? '' : ret(0, H - 14, W, 14, 0, '#43200f'))
      + moldura(v, 15, 6, '#7d2430') + moldura(v, 11, 5, '#651b26') + moldura(v, 6, 4, '#1c0f0a')
      + (L.deitado ? '' : canto(v.x - 20, v.y - 20) + canto(v.x + v.w - 10, v.y - 20) + canto(v.x - 20, v.y + v.h - 10) + canto(v.x + v.w - 10, v.y + v.h - 10) + moldura(v, 4, 4, '#1c0f0a'))
      + placa(L, 'Ferrótipo', '#ecd08a', 'font-weight="500" font-style="italic" letter-spacing=".4"', 18); },

  fecula: (L) => { const { W, H, visor: v, topo } = L; const T = ['#e06a34', '#5f9a4e', '#6f5aa8'];
    const px = 9, col = Math.ceil(W / px), y0 = topo - 1;
    const pontos = Array.from({ length: col * 2 }, (_, i) => cir((i % col) * px + 4.5, y0 + 5 + Math.floor(i / col) * 8, 3.4, T[(i * 7 + Math.floor(i / 5) * 2 + (i % 4)) % 3])).join('');
    return trama('tr-fecula', '<rect width="9" height="9" fill="#2f5145"/><circle cx="2" cy="3" r="1.3" fill="#2a493e"/><circle cx="6.5" cy="7" r="1.3" fill="#2a493e"/>', 9)
      + ret(0, 0, W, H, 0, 'url(#tr-fecula)') + ret(0, 0, W, topo, 0, '#3e6758') + ret(0, y0, W, 18, 0, '#f4ecd9') + pontos + (L.deitado ? '' : ret(0, H - 16, W, 16, 0, '#233f35'))
      + moldura(v, 12, 9, '#8a5a34') + moldura(v, 8, 7, '#14201b') + placa(L, 'Fécula 07', '#f4ecd9', 'font-weight="600" font-style="italic"', 18); },

  disquete: (L) => { const { W, H, visor: v, topo, sobra: s } = L; let d = '';
    if (s && s.h > 54) { const w = Math.min(210, W * 0.52), x = (W - w) / 2, my = s.y + s.h / 2;
      d = ret(x - 16, my - 28, w + 32, 56, 11, '#9792ab') + ret(x, my - 14, w, 14, 4, '#33303f') + ret(x + 16, my - 10, w - 32, 6, 2, '#2c4fa3') + `<circle class="led" cx="${n(x + w - 6)}" cy="${n(my + 13)}" r="4.5" fill="#6d7a5e"/>` + txt(x, my + 17, 11.5, '3½ pol. · 1,44 MB', '#f3f1f8', 'font-weight="600" letter-spacing=".3"'); }
    return ret(0, 0, W, H, 0, '#b7b3c7') + ret(0, 0, W, topo, 0, '#ccc9d9') + ret(0, topo - 3, W, 3, 0, '#9f9ab2') + (L.deitado ? '' : ret(0, H - 14, W, 14, 0, '#9792ab')) + d
      + moldura(v, 15, 11, '#8f8ba3') + moldura(v, 10, 7, '#26242f') + placa(L, 'disquete 97', '#403c52', 'font-weight="700" letter-spacing="-.1"', 17); },

  cassete: (L) => { const { W, H, visor: v, topo, sobra: s } = L; let k = '';
    if (s && s.h > 62) { const h = Math.min(108, s.h - 8), w = Math.min(W * 0.6, h * 1.95), x = (W - w) / 2, y = s.y + (s.h - h) / 2, r = h * 0.13, cy = y + h * 0.6;
      const carr = (cx) => `<g class="carretel" style="transform-origin:${n(cx)}px ${n(cy)}px">` + cir(cx, cy, r, '#efe7d6') + [0, 120, 240].map((a) => ret(cx - r * 0.12, cy - r * 0.95, r * 0.24, r * 0.45, 1, '#2e2846', `transform="rotate(${a} ${n(cx)} ${n(cy)})"`)).join('') + '</g>';
      k = ret(x - 10, y - 8, w + 20, h + 16, 14, '#2e2846') + ret(x, y, w, h, 7, '#efe7d6') + ret(x, y, w, h * 0.26, 7, '#e0573e') + ret(x + w * 0.2, cy - r * 1.5, w * 0.6, r * 3, r * 1.5, '#2e2846') + carr(x + w * 0.33) + carr(x + w * 0.67) + ret(x + w * 0.44, cy - r * 0.7, w * 0.12, r * 1.4, 2, '#7a5236') + txt(x + 10, y + h * 0.2, Math.min(13, h * 0.15), 'lado A', '#fff6ee', 'font-weight="700"'); }
    return ret(0, 0, W, H, 0, '#6c5bb8') + ret(0, 0, W, topo, 0, '#8272cc') + ret(0, topo - 4, W, 4, 0, '#f3b33d') + (L.deitado ? '' : ret(0, H - 14, W, 14, 0, '#57489b')) + k
      + moldura(v, 17, 18, '#f3b33d') + moldura(v, 11, 13, '#2e2846') + placa(L, 'cassete 87', '#fff', 'font-weight="800" letter-spacing="-.3"', 19); },

  estudio: (L) => { const { W, H, visor: v, topo, sobra: s } = L; let p = '';
    if (s && s.h > 62) { const my = s.y + s.h / 2, a = Math.min(W - 48, 360), x = (W - a) / 2;
      p = ret(x, my - 25, a * 0.36, 50, 7, '#3a3632') + ret(x + 6, my - 19, a * 0.36 - 12, 38, 4, '#f4ead2') + cam(`M${n(x + 16)} ${n(my + 10)}Q${n(x + a * 0.18)} ${n(my - 16)} ${n(x + a * 0.36 - 16)} ${n(my + 10)}`, 'none', 'stroke="#c2502f" stroke-width="2.5"') + cam(`M${n(x + a * 0.18)} ${n(my + 15)}L${n(x + a * 0.25)} ${n(my - 11)}`, 'none', 'stroke="#3a3632" stroke-width="2.5" stroke-linecap="round"')
        + [0, 1].map((i) => cir(x + a * (0.47 + i * 0.13), my, 17, '#c7b797') + cir(x + a * (0.47 + i * 0.13), my, 13, '#4b4640') + ret(x + a * (0.47 + i * 0.13) - 1.5, my - 12, 3, 11, 1.5, '#f1e8d5', `transform="rotate(${i * 70 - 30} ${n(x + a * (0.47 + i * 0.13))} ${n(my)})"`)).join('')
        + `<rect class="tally" x="${n(x + a * 0.71)}" y="${n(my - 17)}" width="${n(a * 0.29)}" height="34" rx="8" fill="#5a2620"/>` + txt(x + a * 0.855, my + 5.5, 14, 'NO AR', '#ffe9df', 'text-anchor="middle" font-weight="800" letter-spacing="1.2"'); }
    const yf = L.deitado ? H - 34 : H - L.base - 6;
    return ret(0, 0, W, H, 0, '#e3d6bd') + ret(0, 0, W, topo, 0, '#f1e8d5') + ret(0, topo - 3, W, 3, 0, '#c7b797') + (s || L.deitado ? ret(0, yf - 24, W, 8, 0, '#d9772f') + ret(0, yf - 14, W, 8, 0, '#c2502f') + ret(0, yf - 4, W, 8, 0, '#8a3a2a') : '') + p
      + moldura(v, 16, 13, '#4b4640') + moldura(v, 10, 11, '#1d1a17') + placa(L, 'ESTÚDIO 74', '#4b4640', 'font-weight="800" letter-spacing="2"', 14); },
  cartucho: (L) => { const { W, H, visor: v, topo, sobra: s } = L; let d = '';
    if (s && s.h > 48) { const t = Math.min(26, (W - 60) / 8, (s.h - 14) / 2), x = (W - t * 8) / 2, y = s.y + s.h / 2 - t;
      d = ret(x - 6, y - 6, t * 8 + 12, t * 2 + 12, 8, '#fff4e6') + DEZESSEIS.map((c, i) => `<rect x="${n(x + (i % 8) * t)}" y="${n(y + Math.floor(i / 8) * t)}" width="${n(t)}" height="${n(t)}" fill="${c}" shape-rendering="crispEdges"/>`).join(''); }
    return ret(0, 0, W, H, 0, '#2f2860') + ret(0, 0, W, topo, 0, '#413886') + [0, 1, 2].map((i) => ret(0, topo - 14 + i * 5, W, 2, 0, '#2f2860')).join('')
      + (L.deitado ? '' : ret(0, H - 14, W, 14, 0, '#a87420') + Array.from({ length: Math.ceil(W / 18) }, (_, i) => ret(i * 18 + 3, H - 14, 12, 14, 0, '#d9a23a')).join('')) + d
      + moldura(v, 14, 12, '#201a46') + moldura(v, 5, 4, '#f0335c') + moldura(v, 2, 2, '#0d0b1a') + placa({ ...L, nome: { x: L.nome.x, y: L.nome.y - 3 } }, 'CARTUCHO 16', '#fff4e6', 'font-weight="800" letter-spacing="1.4"', 16); },

  astigmatica: (L) => { const { W, H, visor: v, topo } = L;
    const raio = (x, y, r, g) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${g})">` + [0, 45, 90, 135].map((a, i) => { const k = i % 2 ? r * 0.45 : r; return cam(`M${n(-k)} 0L0 ${n(-r * 0.08)}L${n(k)} 0L0 ${n(r * 0.08)}Z`, '#ffe08a', `transform="rotate(${a})"`); }).join('') + '</g>';
    /* estrela grande so onde aparece inteira: longe dos botoes e do visor */
    const livre = (x, y, r) => x > r && x < W - r && y > topo + r && y < H - 14 - r && !(x > v.x - 13 - r && x < v.x + v.w + 13 + r && y > v.y - 13 - r && y < v.y + v.h + 13 + r)
      && !Object.entries(L.pos).some(([k, [a, b]]) => Math.abs(x - a) < (k === 'modo' ? 82 : k === 'disparo' ? 48 : 34) + r && Math.abs(y - b) < (k === 'disparo' ? 48 : 34) + r);
    const ceu = Array.from({ length: 90 }, (_, i) => { const x = (i * 61.8 + 23) % W, y = topo + 10 + ((i * 137.5) % Math.max(1, H - topo - 20)), g = i % 6 === 0 && livre(x, y, 11 + (i % 5) * 2.5); if (!g && i > 45) return ''; return g ? raio(x, y, 11 + (i % 5) * 2.5, (i * 17) % 45) : cir(x, y, 1 + (i % 3) * 0.5, '#aeb8ee'); }).join('');
    return ret(0, 0, W, H, 0, '#1c2350') + ret(0, 0, W, topo, 0, '#2b3575') + ret(0, topo - 3, W, 3, 0, '#3c4896') + (L.deitado ? '' : ret(0, H - 14, W, 14, 0, '#141a3e')) + ceu
      + moldura(v, 13, 16, '#3c4896') + moldura(v, 9, 12, '#0c1130') + placa(L, 'Astigmática', '#ffe7ad', 'font-weight="600" font-style="italic"', 18); },

  cordel: (L) => { const { W, H, visor: v, topo } = L; const p = Math.max(12, W / Math.round(W / 22));
    const dentes = (y, s) => Array.from({ length: Math.ceil(W / p) }, (_, i) => cam(`M${n(i * p)} ${n(y)}l${n(p / 2)} ${n(s * p * 0.55)}l${n(p / 2)} ${n(-s * p * 0.55)}Z`, '#231d1a')).join('');
    const veio = Array.from({ length: Math.ceil(H / 34) }, (_, i) => cam(`M0 ${topo + 40 + i * 34}Q${n(W * 0.25)} ${topo + 30 + i * 34 + (i % 3) * 6} ${n(W * 0.5)} ${topo + 40 + i * 34}T${W} ${topo + 38 + i * 34}`, 'none', 'stroke="#7c4524" stroke-width="2"')).join('');
    return ret(0, 0, W, H, 0, '#8a4f2a') + veio + ret(0, 0, W, topo, 0, '#f0c987') + ret(0, topo - 5, W, 5, 0, '#231d1a') + dentes(topo, 1)
      + (L.deitado ? '' : ret(0, H - 16, W, 16, 0, '#231d1a') + dentes(H - 16, -1)) + moldura(v, 13, 6, '#231d1a') + moldura(v, 9, 4, '#f0c987') + moldura(v, 5, 3, '#231d1a')
      + txt(L.nome.x, L.nome.y + 1, 21, 'CORDEL', '#231d1a', 'text-anchor="middle" style="font-family:Madeira,serif" letter-spacing="1"'); },

  datilografa: (L) => { const { W, H, visor: v, topo } = L;
    const y = v.y + v.h + 6;
    return ret(0, 0, W, H, 0, '#7fb8a4') + ret(0, 0, W, topo, 0, '#9bcdbb') + ret(0, topo - 4, W, 4, 0, '#5f9a87') + (L.deitado ? '' : ret(0, H - 14, W, 14, 0, '#4c8070'))
      + (L.deitado ? '' : ret(0, y, 16, 34, 5, '#4a4d54') + ret(W - 16, y, 16, 34, 5, '#4a4d54') + ret(8, y + 5, W - 16, 24, 10, '#2a2c30') + ret(26, y + 9, W - 52, 4, 2, '#4a4d54'))
      + moldura(v, 11, 6, '#2a2c30') + moldura(v, 6, 3, '#fbf7ec') + txt(L.nome.x, L.nome.y + 2, 19, 'Datilógrafa', '#1f3a32', 'text-anchor="middle" style="font-family:Maquina,monospace"'); },
  cupom: (L) => { const { W, H, visor: v, topo, sobra: s } = L; let d = '';
    if (s && s.h > 54) { const w = Math.min(W * 0.72, 330), x = (W - w) / 2, h = Math.min(s.h - 6, 92), y = s.y + (s.h - h) / 2, k = Math.round(w / 16) * 2, z = w / k;
      d = ret(x - 12, y - 4, w + 24, 13, 6.5, '#33291d') + cam(`M${n(x)} ${n(y + 3)}H${n(x + w)}V${n(y + h)}` + Array.from({ length: k }, (_, i) => `l${n(-z)} ${i % 2 ? 6 : -6}`).join('') + 'Z', '#faf8f2')
        + txt(x + 16, y + 30, 13, '001 FOTO', '#3a3a42', 'font-weight="600" style="font-family:monospace"') + txt(x + w - 16, y + 30, 13, '1 UN', '#3a3a42', 'font-weight="600" text-anchor="end" style="font-family:monospace"')
        + (h > 62 ? txt(x + 16, y + 52, 15, 'TOTAL', '#3a3a42', 'font-weight="800" style="font-family:monospace"') + txt(x + w - 16, y + 52, 15, 'GRÁTIS', '#3a3a42', 'font-weight="800" text-anchor="end" style="font-family:monospace"') : ''); }
    return ret(0, 0, W, H, 0, '#f2bd45') + ret(0, 0, W, topo, 0, '#f9d57e') + ret(0, topo - 4, W, 4, 0, '#cf9626') + (L.deitado ? '' : ret(0, H - 16, W, 16, 0, '#cf9626')) + d
      + moldura(v, 13, 11, '#33291d') + moldura(v, 4, 3, '#faf8f2') + placa(L, 'cupom', '#4d3a12', 'font-weight="800" letter-spacing="-.3"', 20); },

  lata: (L) => { const { W, H, visor: v, topo, sobra: s } = L;
    const friso = Array.from({ length: Math.ceil(H / 26) }, (_, i) => ret(0, topo + 12 + i * 26, W, 3, 0, '#b3bac1') + ret(0, topo + 15 + i * 26, W, 2, 0, '#d9dde1')).join('');
    const fita = (x, y, g) => `<g transform="rotate(${g} ${n(x)} ${n(y)})">` + ret(x - 32, y - 11, 64, 22, 1.5, '#26262a') + ret(x - 26, y - 6, 52, 2.5, 1, '#3b3b41') + '</g>';
    const rot = s && s.h > 50 ? ret(0, s.y + s.h / 2 - 25, W, 50, 0, '#2f73b8') + ret(0, s.y + s.h / 2 - 25, W, 7, 0, '#f4ecd9') + ret(0, s.y + s.h / 2 + 18, W, 7, 0, '#f4ecd9') + txt(W / 2, s.y + s.h / 2 + 6.5, 18, 'LEITE DE LUZ', '#f4ecd9', 'font-weight="800" text-anchor="middle" letter-spacing="4"') : '';
    return ret(0, 0, W, H, 0, '#c6ccd2') + friso + ret(0, 0, W, topo, 0, '#eceff1') + ret(0, topo - 6, W, 6, 0, '#a4acb4') + (L.deitado ? '' : ret(0, H - 14, W, 14, 0, '#a4acb4')) + rot
      + (L.deitado ? '' : fita(v.x + 6, v.y + 8, -42) + fita(v.x + v.w - 6, v.y + 8, 42) + fita(v.x + 6, v.y + v.h - 8, 42) + fita(v.x + v.w - 6, v.y + v.h - 8, -42)) + moldura(v, 9, 5, '#26262a') + moldura(v, 3, 3, '#101114')
      + placa(L, 'LATA', '#3b434b', 'font-weight="800" letter-spacing="5"', 18); },

  flip: (L) => { const { W, H, visor: v, topo, sobra: s } = L; let t = '';
    if (s && s.h > 52) { const w = Math.min(W - 48, 340), x = (W - w) / 2, c = w / 6, h = Math.min(30, (s.h - 14) / 2), y = s.y + s.h / 2 - h - 3;
      t = Array.from({ length: 12 }, (_, i) => { const k = '1 2 3 4 5 6 7 8 9 * 0 #'.split(' ')[i], a = x + (i % 6) * c, b = y + Math.floor(i / 6) * (h + 6); return ret(a + 3, b, c - 6, h, h * 0.42, '#f4c3d8') + ret(a + 3, b, c - 6, h * 0.45, h * 0.22, '#ffe3ef') + txt(a + c / 2, b + h * 0.72, h * 0.6, k, '#7a2448', 'font-weight="700" text-anchor="middle"'); }).join(''); }
    return ret(0, 0, W, H, 0, '#dd5f97') + ret(0, 0, W, topo, 0, '#ea8cb5') + ret(0, topo - 4, W, 4, 0, '#b5406f') + (L.deitado ? '' : ret(0, H - 14, W, 14, 0, '#b5406f')) + t
      + moldura(v, 14, 14, '#8d2f58') + moldura(v, 9, 9, '#1a1016') + placa(L, 'flip 2005', '#6d1c3f', 'font-weight="800" letter-spacing="-.3"', 19); },

  radio: (L) => { const { W, H, visor: v, topo, sobra: s } = L; let d = '';
    if (s && s.h > 60) { const w = Math.min(W - 44, 380), x = (W - w) / 2, my = s.y + s.h / 2, h = 26, a = w * 0.3;
      d = ret(x, my - h, a, h * 2, 7, '#23292f') + ret(x + 5, my - h + 5, a - 10, h * 2 - 10, 4, '#f4ead2') + cam(`M${n(x + 15)} ${n(my + 12)}Q${n(x + a / 2)} ${n(my - 20)} ${n(x + a - 15)} ${n(my + 12)}`, 'none', 'stroke="#c2502f" stroke-width="2.5"') + cam(`M${n(x + a / 2)} ${n(my + 16)}L${n(x + a * 0.66)} ${n(my - 12)}`, 'none', 'stroke="#23292f" stroke-width="2.5" stroke-linecap="round"')
        + ret(x + a + 16, my - 17, w * 0.45, 34, 6, '#101a14') + pontosSvg('145.800', x + a + 16 + (w * 0.45 - pontos('145.800').w * 2.4) / 2, my - 8, 2.4, '#7dff9b')
        + cir(x + w - 24, my, 24, '#23292f') + cir(x + w - 24, my, 18, '#e8703f') + ret(x + w - 25.5, my - 16, 3, 12, 1.5, '#fff3ea', `transform="rotate(35 ${n(x + w - 24)} ${n(my)})"`); }
    return ret(0, 0, W, H, 0, '#46525f') + ret(0, 0, W, topo, 0, '#5a6876') + ret(0, topo - 3, W, 3, 0, '#333d47') + (L.deitado ? '' : ret(0, H - 14, W, 14, 0, '#333d47')) + d
      + moldura(v, 14, 10, '#23292f') + moldura(v, 4, 4, '#0c1014') + placa(L, 'RADIOAMADORA', '#f4ead2', 'font-weight="700" letter-spacing="1.6"', 13); },

  duas: (L) => { const { W, H, visor: v, topo, sobra: s } = L; let d = '';
    if (s && s.h > 56) { const r = Math.min(50, s.h / 2 - 6), my = s.y + s.h / 2, rolo = (x, a, b) => cir(x, my, r + 5, b) + `<g class="carretel" style="transform-origin:${n(x)}px ${n(my)}px">` + cir(x, my, r, a) + [0, 72, 144, 216, 288].map((g) => cir(x + r * 0.58 * Math.cos(g * Math.PI / 180), my + r * 0.58 * Math.sin(g * Math.PI / 180), r * 0.21, b)).join('') + cir(x, my, r * 0.15, '#e6c877') + ret(x - r * 0.03, my - r * 0.3, r * 0.06, r * 0.18, 1, '#e6c877') + '</g>';
      d = ret(W * 0.29, my - r - 5, W * 0.42, 5, 0, '#5b4a42') + rolo(W * 0.29, '#dc5a3c', '#a53d26') + rolo(W * 0.71, '#35a19c', '#1f7370'); }
    return trama('tr-duas', '<rect width="8" height="8" fill="#3a2f2b"/><circle cx="2" cy="2" r="1.2" fill="#332925"/><circle cx="6" cy="6" r="1.2" fill="#332925"/>', 8) + ret(0, 0, W, H, 0, 'url(#tr-duas)') + ret(0, 0, W, topo, 0, '#2a2220') + ret(0, topo - 5, W, 5, 0, '#c9a24a') + (L.deitado ? '' : ret(0, H - 14, W, 14, 0, '#2a2220')) + d
      + moldura(v, 14, 9, '#c9a24a') + moldura(v, 10, 7, '#80602a') + moldura(v, 6, 5, '#120e0c') + placa(L, 'DUAS CORES', '#e6c877', 'font-weight="700" letter-spacing="2.6"', 14); },

  mateira: (L) => { const { W, H, visor: v, topo, sobra: s } = L; let d = '';
    if (s && s.h > 46) { const c = Math.min(14, Math.floor((W - 90) / 22)), w = c * 22 + 14, l = s.h > 72 ? 3 : 2, h = l * 18 + 12, x = (W - w) / 2, y = s.y + (s.h - h) / 2;
      d = ret(x, y, w, h, 10, '#1d2218') + Array.from({ length: c * l }, (_, i) => cir(x + 18 + (i % c) * 22, y + 15 + Math.floor(i / c) * 18, 5.4, '#39422d', 'class="infra"')).join(''); }
    return `<defs><pattern id="tr-mata" width="120" height="120" patternUnits="userSpaceOnUse"><rect width="120" height="120" fill="#647549"/>${manchas()}</pattern></defs>` + ret(0, 0, W, H, 0, 'url(#tr-mata)') + ret(0, 0, W, topo, 0, '#2b3022') + ret(0, topo - 4, W, 4, 0, '#1d2218') + (L.deitado ? '' : ret(0, H - 14, W, 14, 0, '#2b3022')) + d
      + moldura(v, 13, 12, '#1d2218') + moldura(v, 3, 4, '#0b0d09') + placa(L, 'MATEIRA', '#d9dfc2', 'font-weight="800" letter-spacing="3"', 15); },

  telona: (L) => { const { W, H, visor: v, topo, sobra: s } = L; let d = '';
    if (s && s.h > 110) { const w = Math.min(W - 56, 330), h = Math.min(s.h - 34, w * 0.72), x = (W - w) / 2, y = s.y + (s.h - h) / 2 + 12, b = h * 0.15, faixas = (yy) => Array.from({ length: 6 }, (_, i) => cam(`M${n(x + (i + 0.06) * w / 6)} ${n(yy + b)}l${n(w / 14)} ${n(-b)}h${n(w / 12)}l${n(-w / 14)} ${n(b)}Z`, '#f3f1ea')).join('');
      const campo = (a, t, u, i) => txt(x + w * a, y + h * 0.56, h * 0.075, t, '#8fa0b5', 'font-weight="700" letter-spacing=".8"') + txt(x + w * a, y + h * 0.7, h * 0.13, u, '#f3f1ea', 'font-weight="800"') + (i ? ret(x + w * (a - 0.04), y + h * 0.47, 2, h * 0.28, 0, '#4a515c') : '');
      d = ret(x, y + b + 5, w, h - b - 5, 8, '#23272e') + `<g class="claquete" style="transform-origin:${n(x + 8)}px ${n(y + b)}px">` + ret(x, y, w, b, 4, '#14171b') + faixas(y) + '</g>' + ret(x, y + b + 5, w, b, 4, '#14171b') + faixas(y + b + 5) + campo(0.07, 'CENA', '29') + campo(0.37, 'TOMADA', '1', 1) + campo(0.7, 'ROLO', 'A', 1) + ret(x + w * 0.05, y + h * 0.79, w * 0.9, 2, 0, '#4a515c') + txt(x + w * 0.07, y + h * 0.92, h * 0.09, 'vire o celular de lado', '#8cc4ff', 'font-weight="600"'); }
    return ret(0, 0, W, H, 0, '#3b414b') + ret(0, 0, W, topo, 0, '#2a2f37') + ret(0, topo - 3, W, 3, 0, '#2f6fd0') + (L.deitado ? '' : ret(0, H - 14, W, 14, 0, '#2a2f37')) + d
      + moldura(v, 14, 8, '#1b1f25') + moldura(v, 5, 3, '#07080a') + placa(L, 'TELONA', '#cfe3ff', 'font-weight="700" letter-spacing="6"', 15); },

  azulejo: (L) => { const { W, H, visor: v, topo } = L, t = W / Math.max(4, Math.round(W / 74));
    return `<defs><pattern id="tr-azulejo" width="${n(t)}" height="${n(t)}" patternUnits="userSpaceOnUse" y="${topo}"><rect width="${n(t)}" height="${n(t)}" fill="#b4ab9d"/>${ladrilho(1.2, 1.2, t - 2.4, '#8fa6d6', '#cddaf0')}</pattern></defs>` + ret(0, 0, W, H, 0, 'url(#tr-azulejo)') + ret(0, 0, W, topo, 0, '#1f3f94') + ret(0, topo - 4, W, 4, 0, '#122a6b') + (L.deitado ? '' : ret(0, H - 14, W, 14, 0, '#1f3f94'))
      + moldura(v, 13, 6, '#122a6b') + moldura(v, 9, 4, '#f3f5f4') + moldura(v, 4, 3, '#1f3f94') + placa(L, 'Azulejo', '#fff', 'font-weight="600" font-style="italic" letter-spacing=".3"', 19); },

  itinerario: (L) => { const { W, H, visor: v, topo, sobra: s } = L; let d = '';
    if (s && s.h > 44) { const t = s.h > 74 ? ['PARADA', 'SOLICITADA'] : ['PARADA'], m = Math.max(...t.map((q) => pontos(q).w)), c = Math.min(4.4, (W - 96) / m, (s.h - 20) / (t.length * 11)), w = m * c + 36, h = t.length * c * 11 + 14, x = (W - w) / 2, y = s.y + (s.h - h) / 2;
      d = ret(x - 5, y - 5, w + 10, h + 10, 12, '#22302b') + ret(x, y, w, h, 8, '#14110e') + t.map((q, i) => pontosSvg(q, W / 2 - (pontos(q).w * c) / 2, y + 7 + c * 2 + i * c * 11, c, '#ff8a2a', 'class="pediu"')).join(''); }
    return ret(0, 0, W, H, 0, '#2f9d78') + ret(0, 0, W, topo, 0, '#4cb893') + ret(0, topo - 6, W, 6, 0, '#f4ecd9') + (L.deitado ? '' : ret(0, H - 16, W, 16, 0, '#22302b')) + d
      + moldura(v, 15, 13, '#22302b') + moldura(v, 4, 3, '#0c0b0a') + placa(L, '029 Itinerário', '#0f3d2d', 'font-weight="800" letter-spacing="-.2"', 18); },

  automato: (L) => { const { W, H, visor: v, topo, sobra: s } = L; let d = '';
    if (s && s.h > 46) { const c = 13, w = Math.min(W - 80, 300), h = Math.min(54, s.h - 10), x = (W - w) / 2, my = s.y + s.h / 2;
      d = ret(x, my - h / 2, w, h, 12, '#26303a') + Array.from({ length: c }, (_, i) => { const a = (h - 18) * [0.3, 0.55, 0.85, 0.5, 1, 0.62, 0.4, 0.75, 1, 0.55, 0.8, 0.5, 0.28][i], q = x + 18 + (i * (w - 36)) / (c - 1); return ret(q - 4, my - a / 2, 8, a, 3, '#ffae33', `class="voz" style="transform-origin:0 ${n(my)}px;animation-delay:${-i * 0.13}s"`); }).join(''); }
    const paraf = L.deitado ? '' : [[18, H - 34], [W - 18, H - 34]].map(([x, y]) => parafuso(x, y)).join('');
    return ret(0, 0, W, H, 0, '#a5b8c9') + ret(0, 0, W, topo, 0, '#c0cfdc') + ret(0, topo - 3, W, 3, 0, '#8599ad') + (L.deitado ? '' : ret(0, H - 14, W, 14, 0, '#8599ad')) + paraf + d
      + moldura(v, 15, 22, '#26303a') + moldura(v, 5, 12, '#0d0508') + placa(L, 'AUTÔMATO', '#33404d', 'font-weight="800" letter-spacing="2.6"', 15); },
};

/* ---------------------------------------------------------------- ficha de cada uma
   formato: [em pe, deitado] (largura / altura). foto/video = lado maior em pixels. ajustes = o que aparece em "Ajustes da camera".
   quadros = quadros por segundo (padrao 30). memoria = o filtro usa o quadro anterior. revela = como a foto aparece antes de ir para o canto (negativo, prensa, digita, imprime, recebe, monta).
   pixel = tamanho exato em pixels, para os quadradinhos sairem inteiros. rotulos/exemplo = nomes dos ajustes. paletas = cores proprias.
   placa = tamanho do canvas do letreiro quando ele e de pontinhos. mira = a tela da camera procura o que se mexe e conta para o filtro.
   pele: cores dos botoes na visao da camera. */
export const CAMERAS = [
  { id: 'solara', nome: 'Solara 35', epoca: 'Filme colorido, anos 70', texto: 'Dourado de fim de tarde, grão fino e uma ou outra entrada de luz.',
    formato: [3 / 4, 4 / 3], foto: 2560, video: 1280, ajustes: ['mix', 'grain', 'date'], padrao: { mix: 1, grain: 0.5, date: false },
    pele: { botao: '#2a2c30', icone: '#f3efe8', disparo: '#d3d5d8', anel: '#8f3f1f', texto: '#fff6ee', topo: '#4a4d52' } },
  { id: 'nocta', nome: 'Nocta M', epoca: 'Filme preto e branco, anos 50', texto: 'Pretos fundos, contraste de reportagem e grão que se vê.',
    formato: [3 / 4, 4 / 3], foto: 2560, video: 1280, ajustes: ['mix', 'grain', 'date'], padrao: { mix: 1, grain: 0.6, date: false },
    pele: { botao: '#3e4046', icone: '#ececed', disparo: '#c9cbd0', anel: '#17181b', texto: '#ececed', topo: '#ececed' } },
  { id: 'festa', nome: 'Festa 27', epoca: 'Descartável, anos 90', texto: 'Lente de plástico, cantos escuros e cor de festa de aniversário.',
    formato: [3 / 4, 4 / 3], foto: 2048, video: 1280, ajustes: ['mix', 'grain', 'date'], padrao: { mix: 1, grain: 0.6, date: false },
    pele: { botao: '#23252a', icone: '#fff', disparo: '#ffffff', anel: '#23252a', texto: '#fff', topo: '#23252a' } },
  { id: 'instanta', nome: 'Instanta 70', epoca: 'Instantânea, anos 80', texto: 'Quadrada, lavada e com moldura de papel para escrever embaixo.',
    formato: [1, 1], foto: 1440, video: 1080, ajustes: ['mix', 'grain', 'caption'], padrao: { mix: 1, grain: 0.35, caption: '' },
    pele: { botao: '#54493a', icone: '#fbf4e4', disparo: '#d9583b', anel: '#c9bda3', texto: '#54493a', topo: '#54493a' } },
  { id: 'ciberlux', nome: 'Ciberlux 3.2', epoca: 'Digital, anos 2000', texto: 'Branco estourado, azul frio e a data laranja no canto.',
    formato: [3 / 4, 4 / 3], foto: 2048, video: 1280, ajustes: ['mix', 'grain', 'date'], padrao: { mix: 1, grain: 0.5, date: true },
    pele: { botao: '#5b6570', icone: '#fff', disparo: '#f4f6f8', anel: '#7e8894', texto: '#39424d', topo: '#39424d' } },
  { id: 'fitacam', nome: 'Fitacam 88', epoca: 'Filmadora de fita, anos 80', texto: 'Linhas, cor que escorre e o REC piscando no canto.',
    formato: [4 / 3, 4 / 3], foto: 1440, video: 960, ajustes: ['mix', 'grain', 'date'], padrao: { mix: 1, grain: 0.5, date: true },
    pele: { botao: '#2b2d33', icone: '#e8e9ec', disparo: '#e0473e', anel: '#2b2d33', texto: '#e8e9ec', topo: '#f1f2f4' } },
  { id: 'bobina', nome: 'Bobina 8', epoca: 'Película Super 8, anos 60', texto: 'Quadro que treme, poeira e luz oscilando como no projetor.',
    formato: [4 / 3, 4 / 3], foto: 1600, video: 960, ajustes: ['mix', 'grain'], padrao: { mix: 1, grain: 0.6 },
    pele: { botao: '#25282a', icone: '#eef1e6', disparo: '#c9533a', anel: '#25282a', texto: '#eef1e6', topo: '#22301f' } },
  { id: 'pixelito', nome: 'Pixelito 4', epoca: 'Portátil de bolso, anos 90', texto: 'Quatro tons, pontinhos grandes e nada mais.',
    formato: [8 / 7, 8 / 7], foto: 1280, video: 1024, pixel: { video: [1024, 896], foto: [1280, 1120] }, ajustes: ['palette', 'mix'], rotulos: { mix: 'Contraste' }, padrao: { mix: 0.5, palette: 0 },
    pele: { botao: '#2c3a3a', icone: '#eafaf6', disparo: '#e8703f', anel: '#2c3a3a', texto: '#eafaf6', topo: '#0f3f3b' } },
  { id: 'lambe', nome: 'Lambe-lambe 21', epoca: 'Retrato de praça, anos 20', texto: 'A foto nasce em negativo e vira retrato dentro do caixote.',
    formato: [3 / 4, 4 / 3], foto: 2048, video: 1280, revela: 'negativo', ajustes: ['mix', 'grain', 'caption'], exemplo: 'lembrança da praça', padrao: { mix: 1, grain: 0.4, caption: '' },
    pele: { botao: '#4a321d', icone: '#f6e6c4', disparo: '#d9b25a', anel: '#4a321d', texto: '#2f1d0e', topo: '#f6e6c4' } },
  { id: 'lunar', nome: 'Lunar 69', epoca: 'Câmera de astronauta, anos 60', texto: 'Quadrada, preto profundo e a grade de cruzes finas.',
    formato: [1, 1], foto: 2048, video: 1080, ajustes: ['mix', 'grain'], padrao: { mix: 1, grain: 0.35 },
    pele: { botao: '#5a5f66', icone: '#fff', disparo: '#e8703f', anel: '#5a5f66', texto: '#4a4f55', topo: '#4a4f55' } },
  { id: 'ferrotipo', nome: 'Ferrótipo 56', epoca: 'Chapa de metal, anos 1850', texto: 'Só enxerga o azul: o céu clareia, a pele e as sardas escurecem.',
    formato: [3 / 4, 4 / 3], foto: 2048, video: 1280, ajustes: ['mix', 'grain'], padrao: { mix: 1, grain: 0.4 },
    pele: { botao: '#2c140b', icone: '#ecd08a', disparo: '#d1a94e', anel: '#2c140b', texto: '#ecd08a', topo: '#ecd08a' } },
  { id: 'fecula', nome: 'Fécula 07', epoca: 'Primeira foto em cores, 1907', texto: 'Cor feita de pontinhos laranja, verdes e violeta, como pintura.',
    formato: [3 / 4, 4 / 3], foto: 2048, video: 1280, ajustes: ['mix', 'grain'], padrao: { mix: 1, grain: 0.4 },
    pele: { botao: '#14201b', icone: '#f4ecd9', disparo: '#d3d5d8', anel: '#8a5a34', texto: '#f4ecd9', topo: '#f4ecd9' } },
  { id: 'disquete', nome: 'Disquete 97', epoca: 'Digital de disquete, anos 90', texto: '640 por 480, quadradinhos de compressão e o barulho do disquete.',
    formato: [4 / 3, 4 / 3], foto: 1280, video: 960, ajustes: ['mix', 'grain'], padrao: { mix: 1, grain: 0.4 },
    pele: { botao: '#4a475a', icone: '#f3f1f8', disparo: '#e4e2ec', anel: '#4a475a', texto: '#403c52', topo: '#403c52' } },
  { id: 'cassete', nome: 'Cassete 87', epoca: 'Filmadora de brinquedo, anos 80', texto: 'Vídeo em preto e branco gravado em fita de música.',
    formato: [4 / 3, 4 / 3], foto: 960, video: 960, quadros: 15, ajustes: ['mix', 'grain'], padrao: { mix: 1, grain: 0.5 },
    pele: { botao: '#2e2846', icone: '#fff', disparo: '#e0573e', anel: '#2e2846', texto: '#fff', topo: '#fff' } },
  { id: 'estudio', nome: 'Estúdio 74', epoca: 'Câmera de TV, anos 70', texto: 'Luz forte deixa rastro quando se mexe. Brilha no vídeo.',
    formato: [4 / 3, 4 / 3], foto: 1440, video: 960, memoria: true, ajustes: ['mix', 'grain'], padrao: { mix: 1, grain: 0.4 },
    pele: { botao: '#3a3632', icone: '#f1e8d5', disparo: '#e0473e', anel: '#3a3632', texto: '#3a3632', topo: '#4b4640' } },
  { id: 'cartucho', nome: 'Cartucho 16', epoca: 'Console que nunca existiu', texto: 'O mundo em 128 por 128 quadradinhos e só 16 cores.',
    formato: [1, 1], foto: 1280, video: 1024, pixel: { video: [1024, 1024], foto: [1280, 1280] }, ajustes: ['mix', 'grain'], rotulos: { mix: 'Contraste', grain: 'Pontilhado' }, padrao: { mix: 0.5, grain: 0.5 },
    pele: { botao: '#f0335c', icone: '#fff4e6', disparo: '#ffe04a', anel: '#0d0b1a', texto: '#fff4e6', topo: '#fff4e6' } },
  { id: 'astigmatica', nome: 'Astigmática', epoca: 'Olho que vê estrelas', texto: 'Toda luz vira estrela de raios compridos. Procure lâmpadas à noite.',
    formato: [3 / 4, 4 / 3], foto: 2048, video: 1280, ajustes: ['mix', 'angle', 'grain'], rotulos: { mix: 'Tamanho dos raios', angle: 'Girar os raios' }, padrao: { mix: 0.6, angle: 0.13, grain: 0.3 },
    pele: { botao: '#3c4896', icone: '#fff', disparo: '#ffe08a', anel: '#0c1130', texto: '#fff', topo: '#ffe7ad' } },
  { id: 'cordel', nome: 'Cordel', epoca: 'Xilogravura de feira', texto: 'Tinta preta no papel colorido. Dê um título e a foto vira folheto.',
    formato: [3 / 4, 4 / 3], foto: 1800, video: 1280, revela: 'prensa', ajustes: ['caption', 'palette', 'mix'], rotulos: { mix: 'Peso da tinta', caption: 'Título do folheto' }, exemplo: 'a chegada do verão', padrao: { mix: 0.5, palette: 0, caption: '' },
    paletas: [['Areia', '#f0c987'], ['Rosa', '#f2a0a8'], ['Verde', '#9ccfae'], ['Azul', '#9cc3dd']].map(([nome, c]) => ({ nome, cores: [c, '#17120f', '#17120f', c] })),
    pele: { botao: '#231d1a', icone: '#f0c987', disparo: '#c4473a', anel: '#231d1a', texto: '#f0c987', topo: '#231d1a' } },
  { id: 'datilografa', nome: 'Datilógrafa', epoca: 'Máquina de escrever com lente', texto: 'A foto sai batida à máquina, com fita preta e vermelha.',
    formato: [3 / 4, 4 / 3], foto: 2048, video: 1280, quadros: 12, revela: 'digita', ajustes: ['mix', 'grain'], rotulos: { mix: 'Força da batida', grain: 'Fita gasta' }, padrao: { mix: 0.6, grain: 0.4 },
    pele: { botao: '#2a2c30', icone: '#f4ecd9', disparo: '#c4473a', anel: '#2a2c30', texto: '#1f3a32', topo: '#1f3a32' } },
  { id: 'cupom', nome: 'Cupom', epoca: 'Impressora de caixa', texto: 'A foto sai impressa em papel de cupom, com data e código de barras.',
    formato: [1, 1], foto: 1152, video: 1152, pixel: { video: [1152, 1152], foto: [1152, 1152] }, revela: 'imprime', ajustes: ['caption', 'mix', 'grain'], rotulos: { mix: 'Contraste', grain: 'Impressora falhando', caption: 'Texto do cupom' }, exemplo: 'volte sempre', padrao: { mix: 0.5, grain: 0.3, caption: '' }, paletas: [{ nome: 'Papel', cores: ['#f4f2ec', '#2d2d36', '#2d2d36', '#f4f2ec'] }],
    pele: { botao: '#33291d', icone: '#fdf3d8', disparo: '#fffaf0', anel: '#33291d', texto: '#33291d', topo: '#4d3a12' } },
  { id: 'lata', nome: 'Lata', epoca: 'Furo de agulha', texto: 'Sem lente: tudo mole e curvado. Quem se mexe vira fantasma.',
    formato: [3 / 4, 4 / 3], foto: 2048, video: 1280, memoria: true, ajustes: ['mix', 'grain'], rotulos: { mix: 'Tempo do furo aberto' }, padrao: { mix: 0.35, grain: 0.5 },
    pele: { botao: '#26262a', icone: '#eceff1', disparo: '#f4ecd9', anel: '#26262a', texto: '#26262a', topo: '#3b434b' } },
  { id: 'flip', nome: 'Flip 2005', epoca: 'Celular de abrir, anos 2000', texto: 'Poucos pontos, cor lavada e 15 quadros por segundo.',
    formato: [3 / 4, 4 / 3], foto: 1280, video: 1280, quadros: 15, ajustes: ['mix', 'grain'], padrao: { mix: 1, grain: 0.5 },
    pele: { botao: '#8d2f58', icone: '#ffe3ef', disparo: '#ffe3ef', anel: '#8d2f58', texto: '#4d1029', topo: '#6d1c3f' } },
  { id: 'radio', nome: 'Radioamadora', epoca: 'Imagem por ondas de rádio', texto: 'A foto chega linha por linha, e o chiado que toca é feito dela.',
    formato: [5 / 4, 5 / 4], foto: 1280, video: 1280, pixel: { video: [1280, 1024], foto: [1280, 1024] }, placa: [320, 256], revela: 'recebe', ajustes: ['caption', 'grain'], rotulos: { caption: 'Seu nome no rádio' }, exemplo: 'estação lagoa', padrao: { mix: 1, grain: 0.5, caption: '' },
    pele: { botao: '#23292f', icone: '#f4ead2', disparo: '#e8703f', anel: '#23292f', texto: '#f4ead2', topo: '#f4ead2' } },
  { id: 'duas', nome: 'Duas Cores 22', epoca: 'Cinema colorido, 1922', texto: 'Só vermelho e verde-azulado: o céu perde o azul.',
    formato: [4 / 3, 4 / 3], foto: 1920, video: 1280, quadros: 20, ajustes: ['mix', 'grain'], padrao: { mix: 1, grain: 0.5 },
    pele: { botao: '#1d1715', icone: '#e6c877', disparo: '#e6c877', anel: '#1d1715', texto: '#e6c877', topo: '#e6c877' } },
  { id: 'mateira', nome: 'Mateira', epoca: 'Armadilha de fotografar bicho', texto: 'Cinza de câmera noturna, com data, hora e a lua do dia.',
    formato: [4 / 3, 4 / 3], foto: 1920, video: 1280, ajustes: ['caption', 'mix', 'grain'], rotulos: { caption: 'Nome do lugar' }, exemplo: 'trilha da lagoa', padrao: { mix: 1, grain: 0.5, caption: '' },
    pele: { botao: '#1d2218', icone: '#e4e9d2', disparo: '#ecead6', anel: '#1d2218', texto: '#e4e9d2', topo: '#d9dfc2' } },
  { id: 'telona', nome: 'Telona', epoca: 'Lente de cinema', texto: 'Imagem bem larga e luz que vira risco azul. Vire o celular de lado.',
    formato: [2.39, 2.39], foto: 2560, video: 1280, ajustes: ['mix', 'grain'], rotulos: { mix: 'Risco de luz' }, padrao: { mix: 0.6, grain: 0.4 },
    pele: { botao: '#1b1f25', icone: '#e8f1ff', disparo: '#8cc4ff', anel: '#1b1f25', texto: '#e8f1ff', topo: '#cfe3ff' } },
  { id: 'azulejo', nome: 'Azulejo', epoca: 'Painel pintado à mão', texto: 'A foto montada em azulejos, peça por peça.',
    formato: [3 / 4, 4 / 3], foto: 2048, video: 1280, revela: 'monta', ajustes: ['palette', 'mix'], rotulos: { mix: 'Peso da tinta' }, padrao: { mix: 0.5, palette: 0 },
    paletas: [['Azul', '#5685cc', '#12297f'], ['Verde', '#6fae8f', '#0f4a38'], ['Vinho', '#b583a4', '#4d1a45'], ['Ocre', '#dfa747', '#6f3410']].map(([nome, a, b]) => ({ nome, cores: ['#f1f3f2', a, b, '#b3aa9e'] })),
    pele: { botao: '#122a6b', icone: '#fff', disparo: '#f3f5f4', anel: '#122a6b', texto: '#122a6b', topo: '#fff' } },
  { id: 'itinerario', nome: 'Itinerário', epoca: 'Letreiro de ônibus com lente', texto: 'A foto acende em pontinhos de LED, com o destino que você escrever.',
    formato: [1, 1], foto: 1152, video: 1152, pixel: { video: [1152, 1152], foto: [1152, 1152] }, placa: [96, 96], ajustes: ['caption', 'palette', 'mix'], rotulos: { mix: 'Contraste', caption: 'Destino' }, exemplo: 'via praia', padrao: { mix: 0.5, palette: 0, caption: 'Centro' },
    paletas: [['Âmbar', '#2a1c0f', '#ff9d1c', '#ffe9a6'], ['Vermelho', '#2a0f0c', '#ff3a28', '#ffc0a8'], ['Verde', '#0e2413', '#3df06a', '#d8ffc4'], ['Branco', '#1b1e22', '#d9e6f2', '#ffffff']].map(([nome, a, b, c]) => ({ nome, cores: ['#0b0a09', a, b, c] })),
    pele: { botao: '#22302b', icone: '#f4ecd9', disparo: '#ffae33', anel: '#22302b', texto: '#0f2a20', topo: '#0f3d2d' } },
  { id: 'automato', nome: 'Autômato', epoca: 'Olho de robô', texto: 'A mira persegue o que se mexe. O humor, só ele sabe.',
    formato: [3 / 4, 4 / 3], foto: 2048, video: 1280, mira: true, ajustes: ['palette', 'mix'], rotulos: { mix: 'Contraste' }, padrao: { mix: 0.5, palette: 0 },
    paletas: [['Vermelho', '#0d0003', '#f02a18', '#ffb59c', '#ffe2da'], ['Verde', '#000c04', '#1fc754', '#c4ffb0', '#e2ffe4'], ['Âmbar', '#0d0600', '#f08a14', '#ffe09a', '#fff3d8'], ['Azul', '#00060f', '#1f86f0', '#b4e4ff', '#e4f5ff']].map(([nome, ...cores]) => ({ nome, cores })),
    pele: { botao: '#33404d', icone: '#fff', disparo: '#e0473e', anel: '#26303a', texto: '#26303a', topo: '#33404d' } },
].map((c) => ({ ...c, frente: `<svg viewBox="0 0 400 320" aria-hidden="true" focusable="false">${frentes[c.id]()}</svg>`, corpo: corpos[c.id] }));

export const PALETAS = [
  { nome: 'Mato', cores: ['#1f2b1a', '#5d6e45', '#95a673', '#dbe5b4'] },
  { nome: 'Cinza', cores: ['#111214', '#55585e', '#a2a5ab', '#f3f3f1'] },
  { nome: 'Âmbar', cores: ['#2a1206', '#85421a', '#d98c3a', '#ffe3ad'] },
  { nome: 'Macadâmia', cores: ['#2f1d12', '#8a5a34', '#cfa77a', '#fbf1de'] },
];
export const paletasDe = (id) => CAMERAS.find((c) => c.id === id)?.paletas || PALETAS;
export const porId = (id) => CAMERAS.find((c) => c.id === id);
export { parafuso };
