/* Galeria privada: grade por dia, filtro por camera, visor de tela cheia que se arrasta. */
import { $, Mola, Rastro, S, api, aviso, duracao, el, elastico, esc, ic, projeta, tamanho } from './nucleo.js';
import { CAMERAS, porId } from './cameras.js';
import { baixar } from './envio.js';

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
function dia(ts) {
  const d = new Date(ts * 1000), h = new Date(), z = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), dif = Math.round((z(h) - z(d)) / 86400000);
  if (dif === 0) return 'Hoje'; if (dif === 1) return 'Ontem';
  return `${DIAS[d.getDay()]}, ${d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', ...(d.getFullYear() !== h.getFullYear() ? { year: 'numeric' } : {}) })}`.replace(/^./, (c) => c.toUpperCase());
}
const hora = (ts) => new Date(ts * 1000).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export class Galeria {
  constructor(raiz) {
    this.raiz = raiz; this.itens = []; this.prox = null; this.filtro = ''; this.sel = null; this.vez = 0;
    raiz.innerHTML = `<header class="barra vidro"><a class="redondo" href="#/mesa" aria-label="Voltar para a mesa">${ic('volta')}</a><h1>Fotos</h1><button type="button" class="bt leve escolher">Selecionar</button></header>
      <div class="rolo"><div class="chips" role="radiogroup" aria-label="Mostrar"></div><div class="grade"></div><div class="fim"></div></div>
      <div class="acoes vidro" hidden><span></span><button type="button" class="redondo baixa" aria-label="Baixar no celular">${ic('baixar')}</button><button type="button" class="redondo apaga" aria-label="Apagar">${ic('lixo')}</button></div>`;
    this.grade = $('.grade', raiz);
    const ch = $('.chips', raiz);
    ch.innerHTML = [['', 'Tudo'], ['video', 'Vídeos'], ...CAMERAS.map((c) => [c.id, c.nome])].map(([v, n]) => `<button type="button" role="radio" aria-checked="${v === ''}" data-v="${v}">${n}</button>`).join('');
    ch.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; this.filtro = b.dataset.v; ch.querySelectorAll('button').forEach((q) => q.setAttribute('aria-checked', q === b)); this.carregar(); };
    $('.escolher', raiz).onclick = () => this.selecionar(!this.sel);
    $('.apaga', raiz).onclick = () => { const l = [...this.sel]; if (l.length) { this.apagar(l); this.selecionar(false); } };
    $('.baixa', raiz).onclick = async () => { const l = this.itens.filter((m) => this.sel.has(m.id)); this.selecionar(false); aviso(l.length === 1 ? 'Baixando no aparelho.' : `Baixando ${l.length} no aparelho.`); for (const m of l) { baixar(m); await new Promise((r) => setTimeout(r, 500)); } };
    this.grade.onclick = (e) => {
      if (this.segurou) { this.segurou = false; return; }      // o dedo que segurou acabou de soltar: nao conta como toque
      const b = e.target.closest('.item'); if (!b) return; const id = b.dataset.id;
      if (this.sel) { this.sel.has(id) ? this.sel.delete(id) : this.sel.add(id); if (!this.sel.size && this.dedo) this.selecionar(false); else this.pintar(); } else if (!b.classList.contains('preparando')) location.hash = '#/fotos/' + id;
    };
    this.segurar();
    new IntersectionObserver((e) => { if (e[0].isIntersecting && this.prox && !this.indo) this.mais(); }, { root: $('.rolo', raiz), rootMargin: '900px' }).observe($('.fim', raiz));
    addEventListener('wm-salva', () => { if (this.aberta) this.carregar(); });
  }
  abrir() { this.aberta = true; return this.carregar(); }
  fechar() { this.aberta = false; this.solta(); this.selecionar(false); }
  url(antes) { const f = this.filtro; return '/api/media?' + new URLSearchParams({ ...(f === 'video' ? { kind: 'video' } : f ? { camera: f } : {}), ...(antes ? { before: antes } : {}) }); }
  async carregar() {
    const v = ++this.vez;
    try { const r = await api('GET', this.url()); if (v !== this.vez) return; this.itens = r.items; this.prox = r.next; this.desenhar(); }
    catch (e) { if (v === this.vez && e.status !== 401) this.vazio('Não consegui abrir as fotos', e.message, 'Tentar de novo', () => this.carregar()); }
  }
  async mais() { this.indo = true; const v = this.vez; try { const r = await api('GET', this.url(this.prox)); if (v === this.vez) { this.itens.push(...r.items); this.prox = r.next; this.desenhar(); } } catch { /* a proxima rolagem tenta de novo */ } finally { this.indo = false; } }
  vazio(t, d, b, fn) { this.grade.innerHTML = `<div class="vazio"><h2>${esc(t)}</h2><p>${esc(d)}</p></div>`; const x = el(`<button type="button" class="bt">${esc(b)}</button>`); x.onclick = fn; $('.vazio', this.grade).append(x); }
  desenhar() {
    $('.escolher', this.raiz).hidden = !this.itens.length && !this.sel;
    if (!this.itens.length) {
      const c = this.filtro && porId(this.filtro);
      this.vazio(c ? `Nada da ${c.nome} ainda` : this.filtro ? 'Nenhum vídeo ainda' : 'Nenhuma foto ainda', c ? c.texto : 'O que você fotografar aparece aqui, só para você.', c ? `Usar a ${c.nome}` : 'Ir para a mesa', () => { location.hash = c ? '#/camera/' + c.id : '#/mesa'; });
      return;
    }
    let ult = '', h = '';
    for (const m of this.itens) {
      const d = dia(m.taken_at); if (d !== ult) { h += `${ult ? '</div>' : ''}<h2>${d}</h2><div class="linhas">`; ult = d; }
      const p = m.state !== 'pronto', q = this.sel && this.sel.has(m.id);
      h += `<button type="button" class="item ${p ? 'preparando' : ''}" data-id="${m.id}" ${this.sel ? `aria-pressed="${!!q}"` : ''} aria-label="${m.kind === 'foto' ? 'Foto' : 'Vídeo'}, ${porId(m.camera).nome}, ${hora(m.taken_at)}">${p ? '' : `<img loading="lazy" decoding="async" draggable="false" src="/media/${m.id}/mini" alt="">`}${m.kind === 'video' ? `<span>${p ? 'Preparando' : ic('play') + duracao(m.duration)}</span>` : ''}<i class="marca">${ic('certo')}</i></button>`;
    }
    this.grade.innerHTML = h + '</div>';
  }
  selecionar(on) { this.sel = on ? new Set() : null; this.raiz.classList.toggle('selecionando', !!on); $('.escolher', this.raiz).textContent = on ? 'Cancelar' : 'Selecionar'; $('.acoes', this.raiz).hidden = !on; this.dedo = false; this.pintar(); }
  pintar() { this.grade.querySelectorAll('.item').forEach((b) => { if (this.sel) b.setAttribute('aria-pressed', this.sel.has(b.dataset.id)); else b.removeAttribute('aria-pressed'); }); this.contar(); }
  /* segurar numa foto comeca a selecao com ela marcada; sem soltar, arrastar marca (ou desmarca) todas do caminho.
     Tudo por id: a grade pode ser redesenhada com o dedo na tela (foto nova, mais uma pagina) */
  segurar() {
    const rolo = $('.rolo', this.raiz), TEMPO = 400; let g = null;
    const larga = () => { if (!g) return; clearTimeout(g.t); cancelAnimationFrame(g.raf); g.b.removeEventListener('touchmove', trava); g = null; };
    const trava = (e) => { if (g && g.ativo && e.cancelable) e.preventDefault(); };          // ja selecionando: o dedo marca, nao rola
    const marca = () => {
      const b = document.elementsFromPoint(g.x, g.y).find((q) => q.classList.contains('item')); if (b) g.ate = b.dataset.id;
      const i = this.itens.findIndex((m) => m.id === g.de), j = this.itens.findIndex((m) => m.id === g.ate); if (i < 0 || j < 0 || !this.sel) return;
      const k = `${i},${j}`; if (k === g.k) return; g.k = k;
      this.sel = new Set(g.antes); for (const m of this.itens.slice(Math.min(i, j), Math.max(i, j) + 1)) if (g.poe) this.sel.add(m.id); else this.sel.delete(m.id);
      this.pintar();
    };
    const roda = () => {                         // perto da borda a grade anda sozinha, mais depressa quanto mais perto
      const r = rolo.getBoundingClientRect(), c = r.top + 120 - g.y, d = g.y - (r.bottom - 120);
      if (g.andou) { const v = c > 0 ? -Math.min(1, c / 90) : d > 0 ? Math.min(1, d / 90) : 0; if (v) { rolo.scrollTop += v * 14; marca(); } }
      g.raf = requestAnimationFrame(roda);
    };
    this.grade.addEventListener('pointerdown', (e) => {
      this.segurou = false; const b = e.target.closest('.item'); if (g) { if (!g.ativo) larga(); return; } if (!b || e.button) return;
      g = { id: e.pointerId, b, de: b.dataset.id, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, toque: e.pointerType !== 'mouse' };
      b.addEventListener('touchmove', trava, { passive: false });      // na propria foto: continua valendo se ela sair da grade
      g.t = setTimeout(() => {
        if (!this.aberta) { larga(); return; }
        if (!this.sel) { this.selecionar(true); this.dedo = true; }
        g.ativo = this.segurou = true; g.poe = !this.sel.has(g.de); g.antes = new Set(this.sel); navigator.vibrate?.(14); g.ate = g.de; marca(); roda();
      }, TEMPO);
    });
    this.grade.addEventListener('touchmove', trava, { passive: false });
    addEventListener('pointermove', (e) => { if (!g || e.pointerId !== g.id) return; g.x = e.clientX; g.y = e.clientY; if (Math.hypot(g.x - g.x0, g.y - g.y0) > 9) { if (!g.ativo) { larga(); return; } g.andou = true; } if (g.ativo && g.andou) marca(); });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (!g || e.pointerId !== g.id) return; const vazia = g.ativo && this.dedo && this.sel && !this.sel.size; larga(); if (vazia) this.selecionar(false); });
    this.grade.addEventListener('contextmenu', (e) => { if (g && g.toque) e.preventDefault(); });      // sem o menu "salvar imagem" do navegador por cima
    this.solta = larga;
  }
  contar() { const n = this.sel ? this.sel.size : 0; $('.acoes span', this.raiz).textContent = n ? `${n} ${n === 1 ? 'selecionada' : 'selecionadas'}` : 'Toque nas fotos'; this.raiz.querySelectorAll('.acoes button').forEach((b) => { b.disabled = !n; }); }
  async apagar(ids) {
    try {
      const r = await api('POST', '/api/media/delete', { ids }); S.user.used = r.used;
      this.itens = this.itens.filter((m) => !ids.includes(m.id)); this.desenhar(); if (!this.itens.length) this.carregar();
      aviso(ids.length === 1 ? 'Apagada.' : `${ids.length} apagadas.`, 'Desfazer', async () => { try { S.user.used = (await api('POST', '/api/media/restore', { ids })).used; this.carregar(); } catch (e) { aviso(e.message); } });
      return true;
    } catch (e) { aviso(e.message); return false; }
  }
}

/* ---------------- uma foto em tela cheia: arrasta de lado para trocar, para baixo para fechar */
export class Visor {
  constructor(raiz, gal) {
    this.raiz = raiz; this.gal = gal;
    raiz.innerHTML = `<div class="fundo"></div><div class="fita"></div>
      <header><button type="button" class="redondo vidro fecha" aria-label="Fechar">${ic('x')}</button><p><b></b><span></span></p></header>
      <footer><button type="button" class="redondo vidro baixa" aria-label="Baixar no celular">${ic('baixar')}</button><button type="button" class="redondo vidro manda" aria-label="Compartilhar">${ic('enviar')}</button><button type="button" class="redondo vidro apaga" aria-label="Apagar">${ic('lixo')}</button></footer>`;
    this.fita = $('.fita', raiz); this.fundo = $('.fundo', raiz);
    $('.fecha', raiz).onclick = () => this.sair();
    $('.baixa', raiz).onclick = () => { baixar(this.m); aviso('Baixando no aparelho.'); };
    $('.manda', raiz).onclick = () => this.mandar();
    $('.apaga', raiz).onclick = async () => { const i = this.i, id = this.m.id; if (!await this.gal.apagar([id])) return; const l = this.gal.itens; if (l.length) { this.i = Math.min(i, l.length - 1); this.trocar(); } else this.sair(); };
    this.mx = new Mola(0, () => this.por()); this.my = new Mola(0, () => this.por());
    addEventListener('keydown', (e) => { if (!this.aberta) return; if (e.key === 'Escape') this.sair(); if (e.key === 'ArrowLeft') this.passar(-1); if (e.key === 'ArrowRight') this.passar(1); });
    this.gesto();
  }
  sair() { location.hash = '#/fotos'; }
  async abrir(id) {
    this.aberta = true;
    if (!this.gal.itens.some((m) => m.id === id)) { try { await this.gal.carregar(); if (!this.gal.itens.some((m) => m.id === id)) this.gal.itens.unshift(await api('GET', '/api/media/' + id)); } catch { this.sair(); return; } }
    this.i = this.gal.itens.findIndex((m) => m.id === id); this.montar();
    this.mx.pular(0); this.my.pular(0);
    const o = this.gal.grade.querySelector(`[data-id="${id}"]`), a = o && o.getBoundingClientRect(), c = this.fita.children[1];
    if (a && a.width) { c.style.transformOrigin = '50% 50%'; const e = new Mola(0, (t) => { c.style.transform = t === 1 ? '' : `translate(${(a.left + a.width / 2 - innerWidth / 2) * (1 - t)}px,${(a.top + a.height / 2 - innerHeight / 2) * (1 - t)}px) scale(${0.3 + 0.7 * t})`; c.style.opacity = Math.min(1, t * 2.5); }); e.fn(0); e.ir(1, { resposta: 0.36 }); }
  }
  fechar() { this.aberta = false; this.fita.replaceChildren(); }
  montar() {
    const l = this.gal.itens, m = this.m = l[this.i];
    this.fita.replaceChildren(...[-1, 0, 1].map((d) => { const x = l[this.i + d], c = el('<div class="quadro"></div>'); if (!x || x.state !== 'pronto') return c;
      if (x.kind === 'video' && d === 0) { const v = el(`<video src="/media/${x.id}/file" poster="/media/${x.id}/mini" controls playsinline loop autoplay></video>`); c.append(v); v.play().catch(() => {}); }
      else c.append(el(`<img src="/media/${x.id}/${x.kind === 'video' ? 'mini' : 'file'}" alt="" draggable="false" ${x.width ? `width="${x.width}" height="${x.height}"` : ''}>`));
      return c; }));
    this.fita.dataset.camera = m.camera;
    $('p b', this.raiz).textContent = porId(m.camera).nome; $('p span', this.raiz).textContent = `${dia(m.taken_at)}, ${hora(m.taken_at)} · ${tamanho(m.size)}`;
    if (this.i > l.length - 5 && this.gal.prox && !this.gal.indo) this.gal.mais();
    this.por();
  }
  trocar() { this.m = this.gal.itens[this.i]; this.mx.pular(0); history.replaceState(null, '', '#/fotos/' + this.m.id); this.montar(); }
  por() { const W = innerWidth + 20, y = this.my.x; this.fita.style.transform = `translate3d(${this.mx.x - W}px,${y}px,0) scale(${1 - Math.min(0.25, Math.max(0, y) / 1600)})`; this.fundo.style.opacity = 1 - Math.min(0.8, Math.abs(y) / 420); this.raiz.classList.toggle('puxando', Math.abs(y) > 6); }
  async passar(d, v) { const l = this.gal.itens; if (!l[this.i + d]) { this.mx.ir(0, { v, resposta: 0.3 }); return; } await this.mx.ir(-d * (innerWidth + 20), { v, resposta: 0.3 }); if (Math.abs(this.mx.x + d * (innerWidth + 20)) < 2) { this.i += d; this.trocar(); } }
  gesto() {
    let g = null; const z = this.fita;
    z.addEventListener('pointerdown', (e) => { if (e.button || (e.target.tagName === 'VIDEO' && e.offsetY > e.target.clientHeight - 70)) return; this.mx.parar(); this.my.parar(); g = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: this.mx.x, y0: this.my.x, rx: new Rastro(), ry: new Rastro(), eixo: '' }; g.rx.poe(e.clientX); g.ry.poe(e.clientY); });
    z.addEventListener('pointermove', (e) => {
      if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; g.rx.poe(e.clientX); g.ry.poe(e.clientY);
      if (!g.eixo) { if (Math.hypot(dx, dy) < 9) return; g.eixo = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; z.setPointerCapture(e.pointerId); }
      if (g.eixo === 'x') { const l = this.gal.itens, x = g.x0 + dx, preso = (x > 0 && !l[this.i - 1]) || (x < 0 && !l[this.i + 1]); this.mx.x = preso ? elastico(x, innerWidth) : x; }
      else { const y = g.y0 + dy; this.my.x = y < 0 ? elastico(y, 300) : y; }
      this.por();
    });
    const fim = (e) => { if (!g || e.pointerId !== g.id) return; const q = g; g = null; if (!q.eixo) { this.mx.ir(0); this.my.ir(0); return; }
      if (q.eixo === 'x') { const v = q.rx.vel(), a = this.mx.x + projeta(v, 0.994), m = innerWidth * 0.42; if (a > m) this.passar(-1, v); else if (a < -m) this.passar(1, v); else this.mx.ir(0, { v, resposta: 0.3 }); }
      else { const v = q.ry.vel(); if (this.my.x + projeta(v, 0.994) > 170) this.sair(); else this.my.ir(0, { v, resposta: 0.35, amort: 0.85 }); } };
    z.addEventListener('pointerup', fim); z.addEventListener('pointercancel', fim);
  }
  async mandar() {
    const m = this.m;
    try {
      const b = await (await fetch(`/media/${m.id}/file`)).blob(), f = new File([b], `${porId(m.camera).nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(' ', '-')}.${m.ext}`, { type: b.type });
      if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] }); else { baixar(m); aviso('Este navegador não compartilha direto. Baixei no aparelho.'); }
    } catch (e) { if (e.name !== 'AbortError') aviso('Não consegui compartilhar.'); }
  }
}
