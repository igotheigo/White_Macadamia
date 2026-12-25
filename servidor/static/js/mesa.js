/* A mesa: dois andares que andam juntos. Em cima, a prateleira com as de fantasia; embaixo, a mesa com as reais.
   Os dois dao a volta (depois da ultima vem a primeira), por isso o andar mais curto nunca fica vazio. A ficha e o coracao
   falam do andar em uso: o ultimo que a pessoa puxou, ou o da etiqueta tocada. As favoritas vem primeiro, cada uma no seu andar;
   o seletor em cima deixa so elas, e ai os andares param na ultima. */
import { $, Mola, Rastro, aviso, elastico, guardarPrefs, ic, prefs, projeta, reduz } from './nucleo.js';
import { CAMERAS } from './cameras.js';

const noz = (x, y, r, g) => `<g transform="translate(${x} ${y}) rotate(${g})"><ellipse cx="0" cy="${r * 0.94}" rx="${r * 1.05}" ry="${r * 0.2}" fill="#000" opacity=".12"/><circle r="${r}" fill="var(--noz)"/><path d="M${-r * 0.98} ${r * 0.2}A${r} ${r} 0 0 0 ${r * 0.98} ${r * 0.2}Q0 ${r * 0.5} ${-r * 0.98} ${r * 0.2}Z" fill="var(--noz2)"/><circle cx="${-r * 0.34}" cy="${-r * 0.4}" r="${r * 0.16}" fill="#fff" opacity=".5"/></g>`;
const aberta = (x, y, r) => `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="${r * 0.94}" rx="${r * 1.1}" ry="${r * 0.2}" fill="#000" opacity=".12"/><circle r="${r}" fill="var(--noz2)"/><circle r="${r * 0.8}" fill="var(--noz)"/><circle r="${r * 0.62}" fill="#fbf3e2"/><path d="M${-r * 0.36} ${-r * 0.16}A${r * 0.4} ${r * 0.4} 0 0 1 ${r * 0.1} ${-r * 0.38}" stroke="#fff" stroke-width="${r * 0.12}" stroke-linecap="round" fill="none"/></g>`;
const folhinha = (x, y, r, g) => `<g transform="translate(${x} ${y}) rotate(${g})"><path d="M0 0C${r * 0.5} ${-r * 0.55} ${r * 1.7} ${-r * 0.5} ${r * 2.3} 0C${r * 1.7} ${r * 0.5} ${r * 0.5} ${r * 0.55} 0 0Z" fill="var(--folha)"/><path d="M0 0H${r * 2}" stroke="var(--folha2)" stroke-width="1.6"/></g>`;
const ENFEITES = [noz(30, 34, 17, 10) + noz(64, 40, 13, -20), folhinha(20, 40, 24, -8) + aberta(56, 32, 18), noz(48, 36, 16, 30), aberta(34, 34, 16) + noz(68, 38, 14, 0) + folhinha(66, 44, 18, 12)];

const NOMES = ['Fantasia', 'Reais'], LUGAR = ['prateleira', 'mesa'], mod = (a, n) => ((a % n) + n) % n, ANDAR = CAMERAS.map((c) => (c.fantasia ? 0 : 1)), JANELA = 760;

export function criarMesa(raiz, abrir) {
  const reais = ANDAR.filter((a) => a).length;
  raiz.innerHTML = `<div class="parede"><div class="janelas">${'<i class="janela"></i>'.repeat(5)}</div>${NOMES.map((t, a) => `<b class="rotulo" data-a="${a}">${t}</b>`).join('')}</div><div class="tampo"><i class="veios"></i></div>
    <header class="topo"><h1>White Macadamia</h1><nav><a class="redondo vidro" href="#/fotos" aria-label="Minhas fotos">${ic('fotos')}</a><a class="redondo vidro" href="#/ajustes" aria-label="Conta e ajustes">${ic('conta')}</a></nav></header>
    <div class="palco"><div class="maos">${'<i></i>'.repeat(14)}</div><div class="prateleira"><i class="veios"></i></div>${NOMES.map((_, a) => `<p class="vago" data-a="${a}" hidden>Nenhuma favorita aqui</p>`).join('')}
      <div class="trilho">${CAMERAS.map((c, i) => `<button type="button" class="cam" data-i="${i}" data-a="${ANDAR[i]}" aria-label="Usar a ${c.nome}: ${c.epoca}"><i class="sombra"></i>${c.frente}</button>`).join('')}
      ${Array.from({ length: reais }, (_, i) => `<svg class="enfeite" viewBox="0 0 90 60" aria-hidden="true">${ENFEITES[i % 4]}</svg>`).join('')}</div>
      ${NOMES.map((_, a) => `<button type="button" class="plaquinha" data-a="${a}"><span></span></button>`).join('')}</div>
    <div class="quais vidro" role="group" aria-label="Câmeras na mesa" hidden><i></i><button type="button" data-q="todas">Todas</button><button type="button" data-q="fav">Favoritas</button></div>
    <button type="button" class="seta ant redondo vidro" aria-label="Câmera anterior">${ic('volta')}</button><button type="button" class="seta prox redondo vidro" aria-label="Próxima câmera">${ic('dir')}</button>
    <div class="ficha"><div aria-live="polite"><h2></h2><p class="epoca"></p><p class="texto"></p></div><div class="pontos"></div><button type="button" class="fav redondo" aria-pressed="false">${ic('coracao')}</button></div>`;
  const todos = (s) => [...raiz.querySelectorAll(s)], cams = todos('.cam'), enf = todos('.enfeite'), veios = todos('.veios'), plaq = todos('.plaquinha'), vago = todos('.vago');
  const ficha = $('.ficha', raiz), janelas = $('.janelas', raiz), maos = $('.maos', raiz), palco = $('.palco', raiz), quais = $('.quais', raiz), fav = $('.fav', raiz), pontos = $('.pontos', raiz), topo = $('.topo', raiz);
  /* lista[andar] = as cameras do andar, da esquerda para a direita (numeros de CAMERAS). lugar[i] = onde a camera i esta no andar dela, ou -1.
     x = coluna que esta no centro; off[andar] = quanto o andar esta adiantado (os dois andam igual, mas cada um pode ter parado numa camera).
     volta = da a volta; so para quando ha camera bastante para encher a tela. base = colunas ja andadas, para a madeira nao pular */
  let lista = [[], []], lugar = [], off = [0, 0], centro = [-1, -1], foco = 1, volta = true, base = 0, passo = 212, lc = 246, W = 0, yMeio = 0, so = false, chave = '', g = null;
  try { so = localStorage.getItem('wm-so-favoritas') === '1'; } catch { /* so conveniencia */ }
  const favoritas = () => (prefs().favorites || []).filter((id) => CAMERAS.some((c) => c.id === id));
  const maior = () => Math.max(lista[0].length, lista[1].length), atual = (a = foco) => lista[a][centro[a]], preso = (i) => (volta ? i : Math.max(0, Math.min(maior() - 1, i)));
  /* que lugar do andar esta no centro. Sem dar a volta, o andar mais curto espera na ultima, e os dois esticam juntos nas pontas */
  const pos = (a, x) => { const n = lista[a].length, M = maior(); return volta ? x + off[a] : x < 0 ? x : x > M - 1 ? n - 1 + (x - M + 1) : Math.min(x, n - 1); };
  const dist = (l, p, n) => { const d = l - p; return volta ? mod(d + n / 2, n) - n / 2 : d; };

  const m = new Mola(0, (x) => {
    const P = [pos(0, x), pos(1, x)], X = (x + base) * passo, longe = W / 2 + lc;
    cams.forEach((b, i) => {
      const a = ANDAR[i], d = lugar[i] < 0 ? 99 : dist(lugar[i], P[a], lista[a].length); if (Math.abs(d) * passo > longe) { b.style.visibility = 'hidden'; return; }
      b.style.transform = `translate3d(${d * passo}px,0,0) scale(${1 - 0.16 * Math.min(1, Math.abs(d))})`; b.style.visibility = '';
    });
    const n = lista[1].length; enf.forEach((e, j) => { const d = j < n - (volta ? 0 : 1) ? dist(j + 0.5, P[1], n) : 99, some = Math.abs(d) * passo > longe; if (!some) e.style.transform = `translate3d(${d * passo}px,0,0)`; e.style.visibility = some ? 'hidden' : ''; });
    for (const v of veios) v.style.transform = `translate3d(${-mod(X, 720)}px,0,0)`;
    maos.style.transform = `translate3d(${-mod(X, passo)}px,0,0)`; janelas.style.transform = `translate3d(${-mod(X * 0.06, JANELA)}px,0,0)`;
    [0, 1].forEach((a) => { const k = lista[a].length, c = !k ? -1 : volta ? mod(Math.round(P[a]), k) : Math.max(0, Math.min(k - 1, Math.round(P[a]))); if (c !== centro[a]) { centro[a] = c; mostrar(a); } });
  });

  function mostrar(a) {                        // o centro do andar mudou (ou o andar em uso)
    const i = atual(a), c = CAMERAS[i], p = plaq[a], com = document.activeElement, segue = cams.includes(com) && ANDAR[+com.dataset.i] === a;     // olha o foco antes: a camera que saiu da tela o perde
    p.hidden = !c; vago[a].hidden = !!c;
    cams.forEach((b, k) => { if (ANDAR[k] === a) { b.classList.toggle('centro', k === i && a === foco); b.tabIndex = k === i ? 0 : -1; } });
    if (!c) return;
    const minha = favoritas().includes(c.id); $('span', p).textContent = c.nome; p.classList.toggle('minha', minha); p.setAttribute('aria-pressed', a === foco); p.setAttribute('aria-label', `${c.nome}, na ${LUGAR[a]}${minha ? ', favorita' : ''}: ler sobre ela`);
    if (segue) cams[i].focus({ preventScroll: true });     // o foco do teclado acompanha o centro
    try { sessionStorage.setItem('wm-mesa', JSON.stringify([CAMERAS[atual(0)]?.id, CAMERAS[atual(1)]?.id, foco])); } catch { /* so conveniencia */ }
    if (a !== foco) return;
    $('h2', ficha).textContent = c.nome; $('.epoca', ficha).textContent = c.epoca; $('.texto', ficha).textContent = c.texto;
    [...pontos.children].forEach((q, k) => q.classList.toggle('on', k === centro[a]));
    fav.setAttribute('aria-pressed', minha); fav.setAttribute('aria-label', minha ? `Tirar a ${c.nome} das favoritas` : `Pôr a ${c.nome} nas favoritas`);
  }
  function pontinhos() { const f = favoritas(); pontos.style.setProperty('--n', lista[foco].length); pontos.innerHTML = lista[foco].map((i) => `<i class="${f.includes(CAMERAS[i].id) && !so ? 'favo' : ''}"></i>`).join(''); }
  function foca(a) {                           // a ficha passa a falar deste andar
    if (a === foco || !lista[a].length) return;
    foco = a; raiz.dataset.foco = a; pontinhos(); mostrar(1 - a); mostrar(a); $('div', ficha).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
  }
  /* volta a contar do zero sem mexer nada na tela: o numero da coluna nao cresce para sempre */
  function zera() { if (!volta) return; const k = Math.round(m.x); if (!k) return; m.x -= k; m.alvo -= k; base += k; off = off.map((o, a) => mod(o + k, lista[a].length)); }
  const ir = (i, o) => m.ir(preso(i), { resposta: 0.42, ...o }), anda = (d) => { zera(); ir(Math.round(m.alvo) + d); };
  /* poe estas cameras no centro dos andares, sem pulo: se ainda deslizava, continua do mesmo ponto */
  function ancora(ids, antes, inicio = false) {
    const resto = m.x - Math.round(m.x), v = m.v, k = lista.map((l, a) => { const z = l.indexOf(ids[a]); return z >= 0 ? z : inicio ? 0 : Math.max(0, Math.min(antes[a], l.length - 1)); }), ficou = lista[foco].includes(ids[foco]);
    m.parar(); const de = volta ? 0 : k[foco]; if (volta) { base += Math.round(m.x); off = k; }
    centro = [-1, -1]; if (ficou && resto && !reduz()) { m.x = m.alvo = de + resto; m.fn(m.x); ir(de, { v }); } else m.pular(de);
    [0, 1].forEach((a) => { if (centro[a] < 0) mostrar(a); });
  }
  const enche = () => !so && Math.min(lista[0].length, lista[1].length) >= Math.ceil(W / passo) + 2;

  /* onde fica cada andar: sai do tamanho real da tela. O seletor de favoritas so rouba espaco das cameras quando a tela e baixa */
  function medir() {
    W = raiz.clientWidth; const H = raiz.clientHeight; if (!W || !H) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize), baixo = W > H && H <= 560, sb = Math.max(0, parseFloat(getComputedStyle(ficha).bottom) - (baixo ? 0.8 : 1.1) * rem);
    const yf = H - (baixo ? 5.6 : 11) * rem - sb, yb = yf - (baixo ? 15 : 34), ripa = baixo ? 20 : 28, min = baixo ? 14 : 24, alto = baixo ? 6 : topo.offsetHeight + 8, teto = Math.min(W * (W > 700 ? 0.5 : 0.6), 400);
    const cabe = (r) => Math.min(teto, (yb - alto - r - ripa - min) / 1.47); let r = baixo ? 0 : 50; lc = cabe(r); if (r && lc < teto - 1 && quais.hidden) lc = cabe(r = 0);
    const vao = min + Math.min(46, Math.max(0, yb - alto - r - ripa - min - 1.47 * lc) * 0.5), yp = yb - 0.735 * lc - vao - ripa; yMeio = yp + ripa; passo = lc * (W > 900 ? 0.92 : 0.86);
    for (const [k, v] of Object.entries({ lc, passo, yp, ripa, y0: yp + 4, y1: yb, ym: yb - (baixo ? 13 : 20), yf, r0: baixo ? yp - 22 : yp - 0.735 * lc - 6, r1: baixo ? yb - 34 : yb - 0.735 * lc - 14 })) raiz.style.setProperty('--' + k, v + 'px');
    const antes = [atual(0), atual(1)]; if (volta !== enche()) { volta = !volta; ancora(antes, [...centro]); } else m.fn(m.x);
  }
  new ResizeObserver(medir).observe(raiz);

  /* refaz a ordem. Quem esta no centro de cada andar continua no centro; as vizinhas e que trocam, num esmaecer curto */
  function arrumar(suave = true, ids) {
    const f = favoritas(); if (!f.length) so = false;
    const k = f.join() + '|' + so; if (k === chave) return;
    const primeira = !chave, antes = ids || [atual(0), atual(1)], onde = [...centro], mudouModo = k.split('|')[1] !== chave.split('|')[1]; chave = k;
    const fs = f.map((id) => CAMERAS.findIndex((c) => c.id === id)); lista = [0, 1].map((a) => [...fs.filter((i) => ANDAR[i] === a), ...(so ? [] : CAMERAS.map((_, i) => i).filter((i) => ANDAR[i] === a && !fs.includes(i)))]); lugar = CAMERAS.map((_, i) => lista[ANDAR[i]].indexOf(i));
    if (!lista[foco].length || (mudouModo && so && !lista[foco].includes(antes[foco]) && lista[1 - foco].includes(antes[1 - foco]))) foco = 1 - foco;
    raiz.dataset.foco = foco; quais.hidden = !f.length; raiz.classList.toggle('com-seletor', !!f.length); quais.classList.toggle('so', so); quais.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', (b.dataset.q === 'fav') === so));
    try { if (so) localStorage.setItem('wm-so-favoritas', '1'); else localStorage.removeItem('wm-so-favoritas'); } catch { /* so conveniencia */ }
    volta = enche(); pontinhos(); ancora(antes, onde, primeira || mudouModo); medir();
    const ficam = [0, 1].map((a) => (lista[a].includes(antes[a]) ? antes[a] : -1));
    if (suave && !primeira) for (const [i, e] of [...cams.entries(), ...enf.map((q) => [-1, q])]) if (e.style.visibility !== 'hidden' && !ficam.includes(i)) e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, easing: 'ease-out' });
  }
  function marcar() {
    if (g) return;                               // outro dedo ainda esta puxando a mesa
    const i = atual(), c = CAMERAS[i], f = favoritas(), onde = f.indexOf(c.id), tinha = onde >= 0, sozinha = so;     // vale a que esta escrita na ficha
    guardarPrefs({ favorites: tinha ? f.filter((id) => id !== c.id) : [...f, c.id] }); arrumar();
    navigator.vibrate?.(tinha ? 8 : 14); if (!tinha) { fav.classList.remove('bate'); void fav.offsetWidth; fav.classList.add('bate'); }
    if (!tinha && !f.length) aviso(`As favoritas ficam no começo da ${LUGAR[foco]}.`);
    if (tinha && sozinha) aviso(`${c.nome} saiu das favoritas.`, 'Desfazer', () => {
      const q = favoritas(); if (!q.includes(c.id)) q.splice(onde, 0, c.id);
      guardarPrefs({ favorites: q }); so = true; chave = '-'; arrumar(); foca(ANDAR[i]); m.pular(preso(lugar[i]));
    });
  }
  fav.onclick = marcar;
  quais.onclick = (e) => { const b = e.target.closest('button'); if (!b || (b.dataset.q === 'fav') === so) return; so = !so; arrumar(); };

  /* arrastar: os dois andares ficam colados no dedo; ao soltar, seguem para onde o gesto apontava */
  const andarDe = (y) => (y - raiz.getBoundingClientRect().top < yMeio ? 0 : 1);
  palco.addEventListener('pointerdown', (e) => { if (e.button) return; const corria = Math.abs(m.v) > 2.5; m.parar(); zera(); g = { corria, id: e.pointerId, x0: e.clientX, i0: m.x, a: andarDe(e.clientY), r: new Rastro(), pegou: false }; g.r.poe(e.clientX); g.cam = e.target.closest('.cam'); g.plaq = e.target.closest('.plaquinha'); });
  palco.addEventListener('pointermove', (e) => {
    if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x0; g.r.poe(e.clientX);
    if (!g.pegou) { if (Math.abs(dx) < 9) return; g.pegou = true; g.x0 += Math.sign(dx) * 9; palco.setPointerCapture(e.pointerId); raiz.classList.add('puxando'); foca(g.a); }
    let x = g.i0 - (e.clientX - g.x0) / passo; const M = maior(); if (!volta) { if (x < 0) x = elastico(x, 1); else if (x > M - 1) x = M - 1 + elastico(x - M + 1, 1); }
    m.x = m.alvo = x; m.fn(x);
  });
  const solta = (e) => { if (!g || e.pointerId !== g.id) return; const v = g.pegou ? -g.r.vel() / passo : 0, { pegou, corria, cam: b, plaq: p } = g; g = null; raiz.classList.remove('puxando');
    if (!pegou && !corria && e.type === 'pointerup') { if (b) { usar(b); return; } if (p) foca(+p.dataset.a); }     // abre ao levantar o dedo: logo apos um arrasto o navegador engole o click. Com a mesa correndo, tocar so para ela
    const alvo = Math.round(m.x + projeta(v, 0.994)); ir(pegou ? alvo : Math.round(m.x), { v, amort: pegou && Math.abs(v) > 0.6 ? 0.82 : 1 }); };
  palco.addEventListener('pointerup', solta); palco.addEventListener('pointercancel', solta);
  let roda = 0;
  raiz.addEventListener('wheel', (e) => { const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; e.preventDefault(); const t = performance.now(); if (t - roda < 260 || Math.abs(d) < 8) return; roda = t; foca(andarDe(e.clientY)); anda(Math.sign(d)); }, { passive: false });
  $('.ant', raiz).onclick = () => anda(-1); $('.prox', raiz).onclick = () => anda(1);
  raiz.addEventListener('keydown', (e) => {
    if (e.target.closest('.quais')) return; const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key], a = { ArrowUp: 0, ArrowDown: 1 }[e.key];
    if (s) { e.preventDefault(); if (e.target.closest('.cam')) foca(ANDAR[+e.target.dataset.i]); anda(s); }
    if (a !== undefined) { e.preventDefault(); foca(a); if (e.target.closest('.cam') && foco === a) cams[atual()].focus({ preventScroll: true }); }
  });
  function usar(b) { const i = +b.dataset.i, a = ANDAR[i]; foca(a); m.ir(volta ? Math.round(m.x + dist(lugar[i], pos(a, m.x), lista[a].length)) : preso(lugar[i]), { resposta: 0.35 }); abrir(CAMERAS[i].id, b); }
  palco.addEventListener('click', (e) => { if (e.detail) return; const b = e.target.closest('.cam'), p = e.target.closest('.plaquinha'); if (b) usar(b); else if (p) foca(+p.dataset.a); });     // teclado e leitor de tela
  let ini = []; try { ini = JSON.parse(sessionStorage.getItem('wm-mesa')) || []; } catch { /* so conveniencia */ }
  if (ini[2] === 0) foco = 0;
  arrumar(false, [0, 1].map((a) => CAMERAS.findIndex((c) => c.id === ini[a])));
  return { medir, atualizar: () => arrumar(false) };
}
