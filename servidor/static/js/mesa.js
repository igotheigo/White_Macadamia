/* A mesa: as oito cameras apoiadas numa mesa que desliza de lado. */
import { $, Mola, Rastro, el, elastico, ic, projeta } from './nucleo.js';
import { CAMERAS } from './cameras.js';

const noz = (x, y, r, g) => `<g transform="translate(${x} ${y}) rotate(${g})"><ellipse cx="0" cy="${r * 0.94}" rx="${r * 1.05}" ry="${r * 0.2}" fill="#000" opacity=".12"/><circle r="${r}" fill="var(--noz)"/><path d="M${-r * 0.98} ${r * 0.2}A${r} ${r} 0 0 0 ${r * 0.98} ${r * 0.2}Q0 ${r * 0.5} ${-r * 0.98} ${r * 0.2}Z" fill="var(--noz2)"/><circle cx="${-r * 0.34}" cy="${-r * 0.4}" r="${r * 0.16}" fill="#fff" opacity=".5"/></g>`;
const aberta = (x, y, r) => `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="${r * 0.94}" rx="${r * 1.1}" ry="${r * 0.2}" fill="#000" opacity=".12"/><circle r="${r}" fill="var(--noz2)"/><circle r="${r * 0.8}" fill="var(--noz)"/><circle r="${r * 0.62}" fill="#fbf3e2"/><path d="M${-r * 0.36} ${-r * 0.16}A${r * 0.4} ${r * 0.4} 0 0 1 ${r * 0.1} ${-r * 0.38}" stroke="#fff" stroke-width="${r * 0.12}" stroke-linecap="round" fill="none"/></g>`;
const folhinha = (x, y, r, g) => `<g transform="translate(${x} ${y}) rotate(${g})"><path d="M0 0C${r * 0.5} ${-r * 0.55} ${r * 1.7} ${-r * 0.5} ${r * 2.3} 0C${r * 1.7} ${r * 0.5} ${r * 0.5} ${r * 0.55} 0 0Z" fill="var(--folha)"/><path d="M0 0H${r * 2}" stroke="var(--folha2)" stroke-width="1.6"/></g>`;
const ENFEITES = [noz(30, 34, 17, 10) + noz(64, 40, 13, -20), folhinha(20, 40, 24, -8) + aberta(56, 32, 18), noz(48, 36, 16, 30), aberta(34, 34, 16) + noz(68, 38, 14, 0) + folhinha(66, 44, 18, 12)];

export function criarMesa(raiz, abrir) {
  raiz.innerHTML = `<div class="parede"><i class="janela"></i></div><div class="tampo"><i class="veios"></i></div>
    <header class="topo"><h1>White Macadamia</h1><nav><a class="redondo vidro" href="#/fotos" aria-label="Minhas fotos">${ic('fotos')}</a><a class="redondo vidro" href="#/ajustes" aria-label="Conta e ajustes">${ic('conta')}</a></nav></header>
    <div class="palco"><div class="trilho">${CAMERAS.map((c, i) => `<button type="button" class="cam" data-i="${i}" aria-label="Usar a ${c.nome}: ${c.epoca}"><i class="sombra"></i>${c.frente}</button>`).join('')}
      ${CAMERAS.slice(0, -1).map((_, i) => `<svg class="enfeite" data-i="${i}" viewBox="0 0 90 60" aria-hidden="true">${ENFEITES[i % 4]}</svg>`).join('')}</div></div>
    <button type="button" class="seta ant redondo vidro" aria-label="Câmera anterior">${ic('volta')}</button><button type="button" class="seta prox redondo vidro" aria-label="Próxima câmera">${ic('dir')}</button>
    <div class="ficha" aria-live="polite"><h2></h2><p class="epoca"></p><p class="texto"></p><div class="pontos">${CAMERAS.map((_, i) => `<i data-i="${i}"></i>`).join('')}</div></div>`;
  const trilho = $('.trilho', raiz), cams = [...raiz.querySelectorAll('.cam')], enf = [...raiz.querySelectorAll('.enfeite')], ficha = $('.ficha', raiz), veios = $('.veios', raiz), janela = $('.janela', raiz), palco = $('.palco', raiz);
  let passo = 300, atual = -1, W = 0;
  const N = CAMERAS.length;
  function mostrar(i) {
    if (i === atual) return; atual = i;
    const c = CAMERAS[i];
    $('h2', ficha).textContent = c.nome; $('.epoca', ficha).textContent = c.epoca; $('.texto', ficha).textContent = c.texto;
    raiz.querySelectorAll('.pontos i').forEach((p, k) => p.classList.toggle('on', k === i));
    cams.forEach((b, k) => { b.classList.toggle('centro', k === i); b.tabIndex = k === i ? 0 : -1; });
    $('.ant', raiz).disabled = i === 0; $('.prox', raiz).disabled = i === N - 1;
    try { sessionStorage.setItem('wm-mesa', i); } catch { /* so conveniencia */ }
  }
  const m = new Mola(0, (x) => {              // x = indice (com fracao) que esta no centro
    cams.forEach((b, i) => { const d = i - x, p = Math.min(1, Math.abs(d)); b.style.transform = `translate3d(${d * passo}px,0,0) scale(${1 - 0.2 * p})`; b.style.visibility = Math.abs(d) * passo > W ? 'hidden' : ''; });
    enf.forEach((e, i) => { const d = (i + 0.5 - x) * passo; e.style.transform = `translate3d(${d}px,0,0)`; e.style.visibility = Math.abs(d) > W ? 'hidden' : ''; });
    veios.style.transform = `translate3d(${-(((x * passo) % 720) + 720) % 720}px,0,0)`; janela.style.transform = `translate3d(${-x * passo * 0.025}px,0,0)`;
    mostrar(Math.max(0, Math.min(N - 1, Math.round(x))));
  });
  const ir = (i, o) => m.ir(Math.max(0, Math.min(N - 1, i)), { resposta: 0.42, ...o });
  function medir() {
    W = raiz.clientWidth; if (!W) return;
    const lc = Math.min(W * 0.8, raiz.clientHeight * 0.52, 460); raiz.style.setProperty('--lc', lc + 'px'); passo = lc * (W > 900 ? 0.92 : 0.8); m.fn(m.x);
  }
  new ResizeObserver(medir).observe(raiz);

  /* arrastar: a mesa fica colada no dedo; ao soltar, segue para onde o gesto apontava */
  let g = null;
  palco.addEventListener('pointerdown', (e) => { if (e.button) return; m.parar(); g = { id: e.pointerId, x0: e.clientX, i0: m.x, r: new Rastro(), pegou: false }; g.r.poe(e.clientX); g.cam = e.target.closest('.cam'); });
  palco.addEventListener('pointermove', (e) => {
    if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x0; g.r.poe(e.clientX);
    if (!g.pegou) { if (Math.abs(dx) < 9) return; g.pegou = true; g.x0 += Math.sign(dx) * 9; palco.setPointerCapture(e.pointerId); raiz.classList.add('puxando'); }
    let x = g.i0 - (e.clientX - g.x0) / passo; if (x < 0) x = elastico(x, 1); else if (x > N - 1) x = N - 1 + elastico(x - N + 1, 1);
    m.x = m.alvo = x; m.fn(x);
  });
  const solta = (e) => { if (!g || e.pointerId !== g.id) return; const v = g.pegou ? -g.r.vel() / passo : 0, pegou = g.pegou, b = g.cam; g = null; raiz.classList.remove('puxando');
    if (!pegou && b && e.type === 'pointerup') { usar(b); return; }     // abre ao levantar o dedo: logo apos um arrasto o navegador engole o click
    const alvo = Math.round(m.x + projeta(v, 0.994)); ir(pegou ? alvo : Math.round(m.x), { v, amort: pegou && Math.abs(v) > 0.6 ? 0.82 : 1 }); };
  palco.addEventListener('pointerup', solta); palco.addEventListener('pointercancel', solta);
  let roda = 0;
  raiz.addEventListener('wheel', (e) => { const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; e.preventDefault(); const t = performance.now(); if (t - roda < 260 || Math.abs(d) < 8) return; roda = t; ir(m.alvo + Math.sign(d)); }, { passive: false });
  $('.ant', raiz).onclick = () => ir(Math.round(m.alvo) - 1); $('.prox', raiz).onclick = () => ir(Math.round(m.alvo) + 1);
  raiz.addEventListener('keydown', (e) => { const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (s) { e.preventDefault(); ir(Math.round(m.alvo) + s); cams[Math.max(0, Math.min(N - 1, Math.round(m.alvo)))].focus({ preventScroll: true }); } });
  function usar(b) { const i = +b.dataset.i; m.ir(i, { resposta: 0.35 }); abrir(CAMERAS[i].id, b); }
  trilho.addEventListener('click', (e) => { const b = e.target.closest('.cam'); if (b && e.detail === 0) usar(b); });     // teclado e leitor de tela
  let ini = 0; try { ini = +sessionStorage.getItem('wm-mesa') || 0; } catch { /* so conveniencia */ }
  m.x = m.alvo = Math.min(N - 1, ini); medir(); mostrar(Math.round(m.x));
  return { medir, centrar: (id) => m.pular(CAMERAS.findIndex((c) => c.id === id)), el: (id) => cams[CAMERAS.findIndex((c) => c.id === id)] };
}
