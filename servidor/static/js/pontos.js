/* Letra de pontinhos 5 x 7 (letreiro de onibus, cabecalho de radio, visor de aparelho). Igual em qualquer celular, sem depender de fonte.
   Cada letra sao 5 colunas; em cada coluna, o bit 0 e o ponto de cima. Acento ocupa as 2 linhas acima e a cedilha, a de baixo. */
const L = {
  0: '3E5149453E', 1: '00427F4000', 2: '7249494946', 3: '2141494D33', 4: '1814127F10', 5: '2745454539', 6: '3C4A494931', 7: '4121110907', 8: '3649494936', 9: '464949291E',
  A: '7C1211127C', B: '7F49494936', C: '3E41414122', D: '7F4141413E', E: '7F49494941', F: '7F09090901', G: '3E41415173', H: '7F0808087F', I: '00417F4100', J: '2040413F01', K: '7F08142241', L: '7F40404040', M: '7F021C027F',
  N: '7F0408107F', O: '3E4141413E', P: '7F09090906', Q: '3E4151215E', R: '7F09192946', S: '2649494932', T: '03017F0103', U: '3F4040403F', V: '1F2040201F', W: '3F4038403F', X: '6314081463', Y: '0304780403', Z: '6159494D43',
  '-': '0808080808', '.': '0000606000', ',': '0080703000', '!': '00005F0000', '?': '0201590906', '/': '2010080402', ':': '0000140000', '+': '08083E0808', '&': '3649562050', "'": '0008070300', '"': '0007000700', '(': '001C224100', ')': '0041221C00', '%': '2313086462', '*': '2A1C7F1C2A', '=': '1414141414', '#': '147F147F14', '$': '242A7F2A12',
};
const COL = Object.fromEntries(Object.entries(L).map(([k, h]) => [k, h.match(/../g).map((b) => parseInt(b, 16))]));
/* desenho do acento: [coluna, linha], linha 0 = a mais alta das duas de cima */
const ACENTO = { '\u0301': [[3, 0], [2, 1]], '\u0300': [[1, 0], [2, 1]], '\u0302': [[2, 0], [1, 1], [3, 1]], '\u0303': [[1, 1], [2, 0], [3, 1], [4, 0]], '\u0308': [[1, 0], [3, 0]], '\u0327': [[2, 10], [1, 11]] };

/* pontos acesos: devolve { w, h, p: [[x, y], ...] }. Altura 12: 2 de acento, 1 vazia, 7 de letra, 2 de cedilha */
export function pontos(texto) {
  const p = []; let x = 0;
  for (const ch of texto.toLocaleUpperCase('pt-BR').normalize('NFD')) {
    if (ACENTO[ch]) { if (x) for (const [a, b] of ACENTO[ch]) p.push([x - 6 + a, b]); continue; }
    if (ch === ' ') { x += 4; continue; }
    const c = COL[ch] || COL['?'];
    c.forEach((b, i) => { for (let y = 0; y < 7; y++) if (b >> y & 1) p.push([x + i, 3 + y]); });
    x += 6;
  }
  return { w: Math.max(0, x - 1), h: 12, p };
}
/* desenha num canvas: cel = tamanho de cada ponto. y = linha de cima da letra (sem o acento) */
export function escrevePontos(x, texto, px, py, cel, cor) {
  const m = pontos(texto); x.fillStyle = cor;
  for (const [a, b] of m.p) x.fillRect(Math.round(px + a * cel), Math.round(py + (b - 3) * cel), Math.ceil(cel), Math.ceil(cel));
  return m.w * cel;
}
/* o mesmo em SVG, com bolinhas (os desenhos das cameras) */
export const pontosSvg = (texto, x, y, cel, cor, extra = '') => `<g fill="${cor}" ${extra}>` + pontos(texto).p.map(([a, b]) => `<circle cx="${(x + (a + 0.5) * cel).toFixed(1)}" cy="${(y + (b - 2.5) * cel).toFixed(1)}" r="${(cel * 0.42).toFixed(2)}"/>`).join('') + '</g>';
