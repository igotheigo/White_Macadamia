/* As oito cameras: nome, epoca, formato e os dois desenhos de cada uma.
   frente = como ela aparece na mesa (viewBox 400x320, apoiada em y=300)
   corpo(L) = as costas da camera, desenhadas no tamanho exato da tela, em volta do visor
   Padrao de arte (vale para todas): formas chapadas, sem contorno, 3 tons por material (base, claro em cima, escuro embaixo),
   cantos arredondados, a mesma lente (aneis concentricos + um brilho no alto a esquerda) e luz sempre de cima. */

const n = (v) => Math.round(v * 10) / 10;
const ret = (x, y, w, h, r, f, extra = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(Math.max(0, w))}" height="${n(Math.max(0, h))}" rx="${n(r)}" fill="${f}" ${extra}/>`;
const cir = (x, y, r, f, extra = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}" ${extra}/>`;
const cam = (d, f, extra = '') => `<path d="${d}" fill="${f}" ${extra}/>`;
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
};

/* ---------------------------------------------------------------- ficha de cada uma
   formato: [em pe, deitado] (largura / altura). foto/video = lado maior em pixels. ajustes = o que aparece em "Ajustes da camera".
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
    formato: [8 / 7, 8 / 7], foto: 1280, video: 1024, ajustes: ['palette', 'mix'], padrao: { mix: 0.5, palette: 0 },
    pele: { botao: '#2c3a3a', icone: '#eafaf6', disparo: '#e8703f', anel: '#2c3a3a', texto: '#eafaf6', topo: '#0f3f3b' } },
].map((c) => ({ ...c, frente: `<svg viewBox="0 0 400 320" aria-hidden="true" focusable="false">${frentes[c.id]()}</svg>`, corpo: corpos[c.id] }));

export const PALETAS = [
  { nome: 'Mato', cores: ['#1f2b1a', '#5d6e45', '#95a673', '#dbe5b4'] },
  { nome: 'Cinza', cores: ['#111214', '#55585e', '#a2a5ab', '#f3f3f1'] },
  { nome: 'Âmbar', cores: ['#2a1206', '#85421a', '#d98c3a', '#ffe3ad'] },
  { nome: 'Macadâmia', cores: ['#2f1d12', '#8a5a34', '#cfa77a', '#fbf1de'] },
];
export const porId = (id) => CAMERAS.find((c) => c.id === id);
export { parafuso };
