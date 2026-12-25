/* O que todas as telas usam: estado, pedidos ao servidor, molas, avisos, folhas (paineis) e icones. */
export const S = { user: null, voltarPara: '#/mesa' };
export const prefs = () => (S.user && S.user.prefs) || {};
export const $ = (s, el = document) => el.querySelector(s);
export const reduz = () => !!prefs().reduce_motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const espera = (ms) => new Promise((r) => setTimeout(r, ms));

export function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }

export class ErroApi extends Error { constructor(msg, status, dados) { super(msg); this.status = status; this.dados = dados || {}; } }
export async function api(metodo, url, corpo, cru = false) {
  let r;
  try {
    r = await fetch(url, { method: metodo, credentials: 'same-origin', headers: cru ? { 'X-WM': '1', 'Content-Type': 'application/octet-stream' } : { 'X-WM': '1', ...(corpo !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: corpo === undefined ? undefined : cru ? corpo : JSON.stringify(corpo) });
  } catch { throw new ErroApi('Sem conexão com o White Macadamia. Confira a internet e o Tailscale.', 0); }
  const d = await r.json().catch(() => null);
  if (!r.ok || !d) {
    if (r.status === 401 && S.user) { S.user = null; dispatchEvent(new Event('wm-saiu')); }
    throw new ErroApi((d && d.error) || 'O servidor não respondeu direito. Tente de novo.', r.ok ? 500 : r.status, d);
  }
  return d;
}

let guardaT = 0, pend = {}, indo = {};
const mandarPrefs = () => {
  clearTimeout(guardaT); if (!S.user || !Object.keys(pend).length) return;
  const q = indo = pend, eu = S.user.id; pend = {};
  api('PATCH', '/api/me/prefs', q).catch((e) => { if (e.status) aviso(e.message); else if (S.user?.id === eu) pend = { ...q, ...pend }; }).finally(() => { if (indo === q) indo = {}; });     // sem conexao: guarda e tenta quando voltar
};
for (const ev of ['online', 'pagehide']) addEventListener(ev, mandarPrefs);
addEventListener('wm-saiu', () => { pend = {}; indo = {}; });     // nada de uma conta passa para a outra
document.addEventListener('visibilitychange', mandarPrefs);
export const comPendentes = (u) => { if (u) Object.assign(u.prefs, indo, pend); return u; };     // o que ainda nao chegou ao servidor vale mais

export function guardarPrefs(p) {             // aplica na hora, grava em seguida (junta varias mudancas)
  if (!S.user) return;
  Object.assign(S.user.prefs, p); Object.assign(pend, p); aplicarTema();
  clearTimeout(guardaT); guardaT = setTimeout(mandarPrefs, 350);
}
export const TEMAS = [['macadamia', 'Macadâmia', '#f3e8d5'], ['branco', 'Branco', '#ffffff'], ['preto', 'Preto', '#0b0b0c']];
export function aplicarTema(cor) {
  let t = prefs().theme;
  try { if (t) localStorage.setItem('wm-tema', t); else t = localStorage.getItem('wm-tema'); } catch { /* navegador sem memoria: usa o padrao */ }
  const r = document.documentElement;
  r.dataset.tema = t || 'macadamia';
  r.classList.toggle('sem-movimento', !!prefs().reduce_motion);
  r.classList.toggle('sem-vidro', !!prefs().reduce_transparency);
  $('meta[name=theme-color]').content = cor || TEMAS.find((x) => x[0] === r.dataset.tema)[2];
}

/* ---------------- mola: anima do valor ATUAL, com a velocidade atual; pode ser agarrada e revertida a qualquer hora */
export class Mola {
  constructor(v, fn) { this.x = v; this.v = 0; this.alvo = v; this.fn = fn; this.raf = 0; }
  ir(alvo, { v, resposta = 0.4, amort = 1 } = {}) {
    this.alvo = alvo; if (v !== undefined) this.v = v;
    this.w = (2 * Math.PI) / resposta; this.z = amort;
    if (reduz()) { this.pular(alvo); return Promise.resolve(); }
    const p = new Promise((r) => { const antes = this.fim; if (antes) antes(); this.fim = r; });
    if (!this.raf) { this.t = performance.now(); this.raf = requestAnimationFrame((t) => this.passo(t)); }
    return p;
  }
  passo(t) {
    let dt = Math.min(0.12, Math.max(0, (t - this.t) / 1000)); this.t = t;
    while (dt > 0) { const h = Math.min(dt, 1 / 240); this.v += (-this.w * this.w * (this.x - this.alvo) - 2 * this.z * this.w * this.v) * h; this.x += this.v * h; dt -= h; }
    const escala = Math.max(1, Math.abs(this.alvo));
    if (Math.abs(this.x - this.alvo) < 0.001 * escala && Math.abs(this.v) < 0.01 * escala) { this.pular(this.alvo); return; }
    this.fn(this.x); this.raf = requestAnimationFrame((q) => this.passo(q));
  }
  parar() { cancelAnimationFrame(this.raf); this.raf = 0; const f = this.fim; this.fim = null; if (f) f(); }
  pular(v) { this.parar(); this.x = this.alvo = v; this.v = 0; this.fn(v); }
}
export const projeta = (v, d = 0.998) => ((v / 1000) * d) / (1 - d);
export const elastico = (passou, tam) => (passou * tam * 0.55) / (tam + 0.55 * Math.abs(passou));
export class Rastro {                         // velocidade do dedo nos ultimos 100 ms
  constructor() { this.p = []; }
  poe(x, t = performance.now()) { this.p.push([x, t]); while (this.p.length > 2 && t - this.p[0][1] > 100) this.p.shift(); }
  vel(t = performance.now()) { const a = this.p[0], b = this.p[this.p.length - 1]; return !a || t - b[1] > 80 || b[1] === a[1] ? 0 : ((b[0] - a[0]) / (b[1] - a[1])) * 1000; }
}

/* ---------------- avisos curtos embaixo (com acao opcional: Desfazer) */
let avisoT = 0;
export function aviso(texto, acao, fn, ms = acao ? 7000 : 4200) {
  const c = $('#avisos'); clearTimeout(avisoT);
  const a = el(`<div class="aviso vidro" role="status"><span>${esc(texto)}</span>${acao ? `<button type="button">${esc(acao)}</button>` : ''}</div>`);
  c.replaceChildren(a); requestAnimationFrame(() => a.classList.add('on'));
  const some = () => { a.classList.remove('on'); setTimeout(() => a.remove(), 260); };
  if (acao) $('button', a).onclick = () => { clearTimeout(avisoT); some(); fn(); };
  avisoT = setTimeout(some, ms);
}

/* ---------------- folha: painel que sobe da borda e desce com o dedo. veu=false deixa o fundo claro (ajustes ao vivo) */
export function folha({ titulo, corpo, veu = true, classe = '' }) {
  const d = el(`<dialog class="folha-tela ${veu ? 'com-veu' : ''} ${classe}" aria-label="${esc(titulo)}"><div class="folha vidro grosso"><div class="pega"><i></i></div>
    <header><h2>${esc(titulo)}</h2><button type="button" class="redondo fechar" aria-label="Fechar">${ic('x')}</button></header><div class="folha-corpo"></div></div></dialog>`);
  const f = $('.folha', d);
  $('.folha-corpo', d).append(...[corpo].flat());
  document.body.append(d); d.showModal(); $('.fechar', d).blur();
  const larga = () => innerWidth > 700;
  const m = new Mola(1, (y) => { f.style.transform = larga() ? `scale(${1 - 0.04 * y})` : `translateY(${y * 100}%)`; f.style.opacity = larga() ? 1 - y : 1; d.style.setProperty('--veu', Math.max(0, 1 - y)); });
  m.fn(1); m.ir(0, { resposta: 0.35 });
  let acabou; const fim = new Promise((r) => { acabou = r; });
  const fechar = async (v) => { if (d.dataset.saindo) return; d.dataset.saindo = 1; await m.ir(1, { resposta: 0.3 }); d.close(); d.remove(); acabou(v); };
  d.addEventListener('cancel', (e) => { e.preventDefault(); fechar(); });
  d.addEventListener('pointerdown', (e) => { if (e.target === d) fechar(); });
  $('.fechar', d).onclick = () => fechar();
  for (const p of [$('.pega', d), $('header', d)]) p.addEventListener('pointerdown', (e) => {
    if (larga() || e.target.closest('button')) return;
    p.setPointerCapture(e.pointerId); m.parar(); const y0 = e.clientY, x0 = m.x, h = f.offsetHeight, r = new Rastro(); r.poe(y0);
    p.onpointermove = (q) => { r.poe(q.clientY); const y = x0 + (q.clientY - y0) / h; m.x = y < 0 ? elastico(y, 0.3) : y; m.fn(m.x); };
    p.onpointerup = p.onpointercancel = () => { p.onpointermove = p.onpointerup = p.onpointercancel = null; const v = r.vel() / h; m.v = v;
      if (m.x + projeta(v, 0.995) > 0.45) { d.dataset.saindo = 1; m.ir(1, { v, resposta: 0.3 }).then(() => { d.close(); d.remove(); acabou(); }); } else m.ir(0, { v, resposta: 0.3, amort: 0.85 }); };
  });
  return { el: d, fechar, fim };
}
/* confirmacao so para o que nao tem volta */
export function confirma({ titulo, texto, acao, digitar }) {
  const c = el(`<form class="pilha"><p>${esc(texto)}</p>${digitar ? `<label class="campo"><span>Digite <b>${esc(digitar)}</b> para confirmar</span><input autocomplete="off" autocapitalize="none" spellcheck="false"></label>` : ''}
    <div class="botoes"><button type="button" class="bt nao">Cancelar</button><button class="bt perigo">${esc(acao)}</button></div></form>`);
  const f = folha({ titulo, corpo: c });
  if (digitar) { const b = $('.perigo', c), i = $('input', c); b.disabled = true; i.oninput = () => { b.disabled = i.value.trim() !== digitar; }; }
  $('.nao', c).onclick = () => f.fechar(false);
  c.onsubmit = (e) => { e.preventDefault(); f.fechar(true); };
  return f.fim.then((v) => v === true);
}

export const tamanho = (b) => (b >= 1073741824 ? (b / 1073741824).toFixed(b < 10737418240 ? 1 : 0).replace('.', ',') + ' GB' : b >= 1048576 ? Math.round(b / 1048576) + ' MB' : b ? Math.max(1, Math.round(b / 1024)) + ' KB' : '0 MB');
export const duracao = (s) => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, q = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${q}` : `${m}:${q}`; };

const T = {
  x: '<path d="M6 6l12 12M18 6L6 18"/>', volta: '<path d="M14.5 5L8 12l6.5 7"/>', fotos: '<rect x="3.5" y="6.5" width="14" height="12.5" rx="2.5"/><path d="M7 3.500h11a2.5 2.5 0 0 1 2.5 2.500v9.500M4 16l4-4 3.5 3.5 2-2 3.5 3.5"/>',
  ajustes: '<path d="M4 7.500h9M18 7.500h2M4 16.500h2M11 16.500h9"/><circle cx="15.5" cy="7.5" r="2.5"/><circle cx="8.5" cy="16.5" r="2.5"/>',
  conta: '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20c.8-3.800 3.700-6 7.5-6s6.700 2.200 7.5 6"/>',
  raio: '<path d="M13 3L5.5 13.500H12L11 21l7.5-10.500H12z"/>', 'raio-nao': '<path d="M13 3L9.5 8M7.200 11.200l-1.700 2.300H12L11 21l3.700-5.200M16.300 13.500l2.200-3H13M4 4l16 16"/>',
  tempo: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.500V9.500M9.5 3h5"/>', virar: '<path d="M4.5 11a7.5 7.5 0 0 1 13.300-4M19.5 13a7.5 7.5 0 0 1-13.300 4M18.200 3v4.200H14M5.800 21v-4.200H10"/>',
  cheia: '<path d="M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3"/>', menor: '<path d="M9 4v3a2 2 0 0 1-2 2H4M20 9h-3a2 2 0 0 1-2-2V4M15 20v-3a2 2 0 0 1 2-2h3M4 15h3a2 2 0 0 1 2 2v3"/>',
  baixar: '<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.500M5 20h14"/>', lixo: '<path d="M4.5 7h15M9.5 7V4.500h5V7M6.5 7l.8 12.500h9.400L17.5 7M10 11v5M14 11v5"/>', enviar: '<path d="M12 15.500V4M8 7.500L12 3.500l4 4M7 11H5.500v9.500h13V11H17"/>',
  coracao: '<path d="M12 20.200C6.500 16.300 3.600 13.200 3.600 9.400A4.650 4.650 0 0 1 12 6.700a4.650 4.650 0 0 1 8.400 2.700c0 3.800-2.900 6.900-8.400 10.800z"/>',
  mais: '<path d="M12 5v14M5 12h14"/>', certo: '<path d="M5 12.500l4.5 4.500L19 7.5"/>', dir: '<path d="M9.5 5l6.5 7-6.5 7"/>', play: '<path d="M8 5.500v13l10.5-6.500z" fill="currentColor"/>',
};
export const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${T[n]}</svg>`;
