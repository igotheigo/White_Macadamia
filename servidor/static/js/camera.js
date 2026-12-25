/* A visao da camera: o corpo desenhado em volta do visor, os botoes, a foto e o video. */
import { $, Mola, Rastro, S, aviso, api, duracao, el, elastico, espera, esc, folha, guardarPrefs, ic, prefs, projeta, reduz } from './nucleo.js';
import { CAMERAS, paletasDe, porId } from './cameras.js';
import { Laboratorio, cupom, destino, folheto, letreiro, moldurinha, papel, retrato } from './filtros.js';
import { EnvioVideo, fotoNova } from './envio.js';

const par = (v) => Math.max(2, Math.round(v / 2) * 2);
const EV_MAX = 3, EV_PASSO = 1 / 3, EV_PX = 48;          // EV_PX = pixels da regua por ponto de luz
const evTexto = (v) => { const r = Math.round(v * 10) / 10; return r ? (r > 0 ? '+' : '\u2212') + String(Math.abs(r)).replace('.', ',') : '0'; };
/* papel das irmas da Instanta: quase preto ou claro, com a legenda na cor que se le */
const PRETO = { cor: '#17171a', fibra: ['#1e1e22', '#111113'], letra: '#f4ead6' }, CLARO = { letra: '#2f3550' };
const MIMES = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.4D0028,mp4a.40.2', 'video/mp4;codecs=avc1.42E028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/webm;codecs=h264,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];

export class Camera {
  constructor(raiz) {
    this.raiz = raiz;
    raiz.innerHTML = `<div class="corpo"></div>
      <div class="visor"><canvas class="imagem"></canvas><div class="lamina"></div><div class="conta" aria-live="assertive"></div><div class="zoom"></div><div class="dial" role="slider" tabindex="0" aria-label="Exposição (EV)" aria-valuemin="-3" aria-valuemax="3" hidden><button type="button" class="valor" tabindex="-1"></button><div class="escala"></div><i class="agulha"></i></div><div class="recado"></div></div>
      <button type="button" class="b sair" aria-label="Voltar para a mesa">${ic('volta')}</button><button type="button" class="b regular" aria-label="Ajustes da câmera">${ic('ajustes')}</button>
      <button type="button" class="b flash" aria-pressed="false"></button><button type="button" class="b timer"></button><button type="button" class="b ev" aria-expanded="false"></button><button type="button" class="b cheia"></button>
      <div class="modo" role="radiogroup" aria-label="Foto ou vídeo"><i></i><button type="button" role="radio" data-m="foto">Foto</button><button type="button" role="radio" data-m="video">Vídeo</button></div>
      <a class="b ultima" href="#/fotos" aria-label="Minhas fotos">${ic('fotos')}</a><button type="button" class="disparo" aria-label="Tirar foto"><i></i></button><button type="button" class="b virar" aria-label="Trocar entre câmera de trás e da frente">${ic('virar')}</button>
      <div class="rec" aria-live="off"><i></i><span>0:00</span></div><input type="file" accept="image/*" hidden><div class="sonda"></div>`;
    this.q = (s) => $(s, raiz);
    this.canvas = this.q('.imagem');
    this.video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, autoplay: true });
    this.video.setAttribute('playsinline', '');
    this.sobre = document.createElement('canvas'); this.sobreV = 0;
    this.lado = 'environment'; this.modo = 'foto'; this.tempo = 0; this.flash = false; this.grande = false; this.zoom = 1; this.escala = 1; this.vez = 0;
    this.q('.sair').onclick = () => { location.hash = '#/mesa'; };
    this.q('.regular').onclick = () => this.ajustar();
    this.q('.flash').onclick = () => { this.flash = !this.flash; this.pintar(); };
    this.q('.timer').onclick = () => { this.tempo = { 0: 3, 3: 10, 10: 0 }[this.tempo]; this.pintar(); };
    this.q('.cheia').onclick = () => { this.grande = !this.grande; this.pintar(); this.arrumar(true); };
    this.q('.virar').onclick = () => { this.lado = this.lado === 'user' ? 'environment' : 'user'; this.zoom = 1; this.q('.virar').classList.toggle('girado'); this.ligar(); };
    this.ev = this.hw = this.hwE = 0; this.montarDial();
    raiz.querySelectorAll('.modo button').forEach((b) => { b.onclick = () => this.trocarModo(b.dataset.m); });
    const d = this.q('.disparo');
    d.onclick = () => this.disparar();
    this.q('input').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) this.deArquivo(f); };
    raiz.addEventListener('contextmenu', (e) => e.preventDefault());
    this.pinca();
    new ResizeObserver(() => { if (this.aberta) this.arrumar(false); }).observe(raiz);
    document.addEventListener('visibilitychange', () => { if (!this.aberta) return; if (document.hidden) { this.parar(); this.desligar(); } else this.ligar(); });
    addEventListener('wm-salva', (e) => { if (this.aberta && e.detail.kind === 'video') this.miniatura(`/media/${e.detail.id}/mini`); });
    addEventListener('keydown', (e) => { if (!this.aberta || $('dialog[open]')) return; if (e.key === 'Escape') location.hash = '#/mesa'; else if ((e.key === ' ' || e.key === 'Enter') && (e.target === document.body || e.target === d)) { e.preventDefault(); if (!e.repeat) this.disparar(); } });
  }

  /* ---------------- abrir e fechar */
  async abrir(id) {
    this.fechar();                               // veio direto de outra camera: encerra gravacao e revelacao dela
    this.c = porId(id); this.aberta = true; this.zoom = 1; this.escala = 1; this.novaSemente();
    this.raiz.dataset.camera = id; this.ultT = 0; this.mira = [0.5, 0.45]; this.alvo = [0.5, 0.45]; this.tM = 0; this.antesM = null; this.med = { luz: 0.5, mexe: 0 }; this.mEv.pular(0); this.abrirDial(false);
    for (const [k, v] of Object.entries(this.c.pele)) this.raiz.style.setProperty('--' + k, v);
    this.canvas.style.imageRendering = this.c.pixel ? 'pixelated' : '';
    if (id === 'fitinha' && !this.pilha) { this.pilha = { level: 0.6 }; navigator.getBattery?.().then((b) => { this.pilha = b; }).catch(() => {}); }
    if (id === 'datilografa') document.fonts.load('20px Maquina').catch(() => {});
    $('meta[name=theme-color]').content = getComputedStyle(this.raiz).getPropertyValue('--anel').trim() || '#000';
    if (!this.lab) { try { this.lab = new Laboratorio(this.canvas); } catch (e) { this.recado(e.message); } }
    this.q('.ultima').classList.remove('tem'); this.q('.ultima').style.backgroundImage = '';
    api('GET', '/api/media').then((r) => { if (r.items[0] && !this.q('.ultima').classList.contains('tem')) this.miniatura(`/media/${r.items[0].id}/mini`); }).catch(() => {});
    this.pintar(); this.arrumar(false);
    await Promise.race([this.ligar(), espera(1500)]);
  }
  fechar() { if (!this.aberta) return; this.aberta = false; this.contando = 0; this.pular?.(); this.parar(); this.desligar(); this.folha?.fechar(); }

  aj() { return { ...this.c.padrao, ...((prefs().cameras || {})[this.c.id] || {}) }; }
  novaSemente() { this.semente = Math.random(); }

  /* ---------------- onde fica cada coisa. Tudo sai do tamanho real da tela */
  medidas() {
    const W = this.raiz.clientWidth, H = this.raiz.clientHeight, s = getComputedStyle(this.q('.sonda'));
    const [st, sr, sb, sl] = ['Top', 'Right', 'Bottom', 'Left'].map((k) => parseFloat(s['padding' + k]) || 0);
    const deitado = W > H * 1.05, f = this.fixo ? this.fixo.w / this.fixo.h : this.c.formato[deitado ? 1 : 0], L = { W, H, deitado, pos: {} }, p = L.pos, temFlash = !this.q('.flash').hidden;
    if (!deitado) {
      const topo = L.topo = 54 + st, base = 14 + 46 + 18 + 84 + 26 + sb, m = Math.max(24, W * 0.055), livre = H - topo - 20 - base - 14;
      let w = Math.min(W - 2 * m, 620), h = w / f; if (h > livre) { h = livre; w = h * f; }
      const sobra = livre - h, y = topo + 20 + (sobra > 54 ? 0 : sobra / 2);
      L.visor = { x: (W - w) / 2, y, w, h };
      if (sobra > 54) L.sobra = { y: y + h + 22, h: sobra - 8 };
      const ya = H - base + 14 + 23, yb = ya + 23 + 18 + 42;
      L.faixa = L.sobra ? L.sobra.y + L.sobra.h / 2 : ya - 38;
      const larg = Math.min(W, 520), x0 = (W - larg) / 2, a1 = larg < 350 ? 27 : larg < 400 ? 30 : 42, a2 = a1 + (larg < 400 ? 50 : 52);
      this.raiz.classList.toggle('estreito', larg < 350);
      Object.assign(p, { sair: [30 + sl, st + 27], regular: [W - 30 - sr, st + 27], flash: [x0 + a1, ya], timer: [x0 + (temFlash ? a2 : a1), ya], modo: [W / 2, ya], ev: [x0 + larg - a2, ya], cheia: [x0 + larg - a1, ya], ultima: [x0 + larg * 0.18, yb], disparo: [W / 2, yb, 38], virar: [x0 + larg * 0.82, yb] });
      L.nome = { x: W / 2, y: st + 33 }; L.base = base;
    } else {
      const topo = L.topo = 50 + st, ce = 84 + sl, cd = 172 + sr, ax = ce, ay = topo + 18, aw = W - ce - cd, ah = H - ay - 18 - sb;
      let w = aw, h = w / f; if (h > ah) { h = ah; w = h * f; }
      L.visor = { x: ax + (aw - w) / 2, y: ay + (ah - h) / 2, w, h };
      const xe = sl + 40, xd = W - sr - cd / 2 + sr / 2 + 4, meio = topo + (H - sb - topo) / 2, r = Math.min(38, (H - topo - 160) / 2 + 10);
      Object.assign(p, { sair: [30 + sl, st + 25], regular: [W - 30 - sr, st + 25], flash: [xe, meio - 81], timer: [xe, meio - (temFlash ? 27 : 54)], ev: [xe, meio + (temFlash ? 27 : 0)], cheia: [xe, meio + (temFlash ? 81 : 54)], modo: [xd, meio - r - 46], disparo: [xd, meio, r], ultima: [xd - 38, meio + r + 44], virar: [xd + 38, meio + r + 44] });
      L.nome = { x: ax + aw / 2, y: st + 31 }; L.base = 0;
    }
    L.disparo = { x: p.disparo[0], y: p.disparo[1], r: p.disparo[2] };
    if (this.grande) {
      let w = W, h = w / f; if (h > H) { h = H; w = h * f; }
      const alto = !deitado && h < H - L.base - L.topo ? L.topo + (H - L.base - L.topo - h) / 2 : (H - h) / 2;
      L.visor = { x: (W - w) / 2, y: alto, w, h };
    }
    return L;
  }
  arrumar(animar) {
    const antes = this.L && this.L.visor, L = this.L = this.medidas(), v = L.visor;
    if (!L.W || !L.H) return;
    this.q('.corpo').innerHTML = `<svg width="${L.W}" height="${L.H}" viewBox="0 0 ${L.W} ${L.H}" aria-hidden="true">${this.c.corpo({ ...L, visor: this.grande ? { ...this.normal(L) } : v })}</svg>`;
    for (const [k, [x, y, r]] of Object.entries(L.pos)) { const b = this.q('.' + k); b.style.left = x + 'px'; b.style.top = y + 'px'; if (r) b.style.setProperty('--r', r + 'px'); }
    const e = this.q('.visor'); Object.assign(e.style, { left: v.x + 'px', top: v.y + 'px', width: v.w + 'px', height: v.h + 'px' });
    this.raiz.classList.toggle('deitado', L.deitado); this.raiz.classList.toggle('grande', this.grande);
    if (animar && antes) { this.mv ||= new Mola(1, () => {}); const a = antes;
      this.mv.fn = (t) => { const q = 1 - t; e.style.transform = t === 1 ? '' : `translate(${(a.x + a.w / 2 - v.x - v.w / 2) * q}px,${(a.y + a.h / 2 - v.y - v.h / 2) * q}px) scale(${1 + (a.w / v.w - 1) * q},${1 + (a.h / v.h - 1) * q})`; };
      this.mv.pular(0); this.mv.ir(1, { resposta: 0.4 }); }
  }
  normal() { this.grande = false; const n = this.medidas(); this.grande = true; return n.visor; }

  pintar() {
    const f = this.q('.flash'), t = this.q('.timer'), c = this.q('.cheia');
    f.innerHTML = ic(this.flash ? 'raio' : 'raio-nao'); f.setAttribute('aria-pressed', this.flash); f.setAttribute('aria-label', this.flash ? 'Flash ligado' : 'Flash desligado'); f.classList.toggle('on', this.flash);
    const some = !(this.temLuz || this.lado === 'user'); if (f.hidden !== some) { f.hidden = some; if (this.L) this.arrumar(false); }
    t.innerHTML = ic('tempo') + (this.tempo ? `<b>${this.tempo}</b>` : ''); t.setAttribute('aria-label', this.tempo ? `Temporizador de ${this.tempo} segundos` : 'Temporizador desligado'); t.classList.toggle('on', !!this.tempo);
    c.innerHTML = ic(this.grande ? 'menor' : 'cheia'); c.setAttribute('aria-label', this.grande ? 'Voltar ao visor da câmera' : 'Tela cheia');
    this.raiz.classList.toggle('em-video', this.modo === 'video');
    this.raiz.querySelectorAll('.modo button').forEach((b) => b.setAttribute('aria-checked', b.dataset.m === this.modo));
    this.q('.disparo').setAttribute('aria-label', this.modo === 'foto' ? 'Tirar foto' : this.rec ? 'Parar de gravar' : 'Gravar vídeo');
    this.raiz.classList.toggle('gravando', !!this.rec); this.raiz.classList.toggle('contando', !!this.contando);
  }
  trocarModo(m) { if (this.rec || this.modo === m) return; this.modo = m; this.pintar(); }

  /* ---------------- imagem da camera do aparelho */
  async ligar() {
    const vez = ++this.vez; this.desligar(false); this.recado('');
    if (!navigator.mediaDevices?.getUserMedia) {
      this.recado(isSecureContext ? 'Este navegador não deixa o site usar a câmera. Abra no Chrome.' : 'A câmera só abre no endereço que começa com https.', false); return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: this.lado }, width: { ideal: 1920 }, height: { ideal: 1440 }, frameRate: { ideal: 30 } } });
      if (vez !== this.vez || !this.aberta) { s.getTracks().forEach((t) => t.stop()); return; }
      this.stream = s; this.faixa = s.getVideoTracks()[0]; this.hw = this.hwE = 0; this.hwRuim = false;
      this.temLuz = !!this.faixa.getCapabilities?.().torch;
      this.faixa.onended = () => { if (this.stream === s && this.aberta) { this.parar(); this.recado('A câmera foi desligada pelo aparelho.'); } };
      this.video.srcObject = s; await this.video.play().catch(() => {});
      this.pintar();
      await new Promise((ok) => { const v = () => (vez !== this.vez || !this.aberta || (this.video.readyState >= 2 && this.video.videoWidth)) ? ok() : setTimeout(v, 30); v(); });
      if (vez === this.vez && this.aberta) { this.rodar(); this.evAparelho(); }
    } catch (e) {
      if (vez !== this.vez || !this.aberta) return;
      this.recado({ NotAllowedError: 'O navegador bloqueou a câmera. Libere a permissão de câmera para este site e tente de novo.', NotFoundError: 'Não achei nenhuma câmera neste aparelho.', NotReadableError: 'Outro aplicativo está usando a câmera. Feche ele e tente de novo.' }[e.name] || 'Não consegui abrir a câmera.');
    }
  }
  desligar(tudo = true) {
    if (tudo) this.vez++;
    cancelAnimationFrame(this.raf); this.raf = 0;
    if (this.faixa) this.faixa.onended = null;
    this.stream?.getTracks().forEach((t) => t.stop()); this.stream = this.faixa = null; this.temLuz = false; this.video.srcObject = null;
  }
  recado(t, denovo = true) {
    const r = this.q('.recado'); r.innerHTML = ''; r.classList.toggle('on', !!t);
    if (!t) return;
    r.append(el(`<p>${esc(t)}</p>`));
    if (denovo) { const b = el('<button type="button" class="bt">Tentar de novo</button>'); b.onclick = () => this.ligar(); r.append(b); }
    const a = el('<button type="button" class="bt leve">Usar uma foto do celular</button>'); a.onclick = () => this.q('input').click(); r.append(a);
  }

  tam(longo, f) { return f >= 1 ? [par(longo), par(longo / f)] : [par(longo * f), par(longo)]; }
  rodar() {
    cancelAnimationFrame(this.raf); let ult = 0, n = 0, soma = 0;
    const passo = (t) => {
      this.raf = requestAnimationFrame(passo);
      if (t - ult < 30 || this.video.readyState < 2) return;
      if (ult) { soma += Math.min(200, t - ult); if (++n === 45) { if (soma / n > 55 && this.escala > 0.5 && !this.rec) this.escala *= 0.75; n = soma = 0; } }   // aparelho lento: visor menor, mesma foto
      ult = t; this.desenhar(t / 1000);
    };
    this.raf = requestAnimationFrame(passo);
  }
  desenhar(t, forcar) {
    if (!this.lab || !this.L) return;
    if (this.c.quadros && !forcar && t - this.ultT < 1 / this.c.quadros - 0.008) return;      // brinquedo de fita: poucos quadros por segundo
    const dt = Math.min(0.5, Math.max(0, t - this.ultT)); this.hwE += (this.hw - this.hwE) * (1 - Math.exp(-dt / 0.16)); this.ultT = t;
    const c = this.c, v = this.L.visor, a = this.aj(), f = this.fixo ? this.fixo.w / this.fixo.h : c.formato[this.L.deitado ? 1 : 0];
    let w, h;
    if (this.fixo) ({ w, h } = this.fixo);
    else if (c.pixel) [w, h] = c.pixel.video;
    else [w, h] = this.tam(Math.min(c.video, Math.max(v.w, v.h) * Math.min(devicePixelRatio, 2.5) * this.escala), f);
    const seg = this.rec ? (performance.now() - this.rec.t0) / 1000 : 0, agora = new Date();
    if (c.mira) this.mirar(t, dt, f);
    const est = this.est(a, agora, t, seg), chave = [c.id, w, h, a.date, agora.getMinutes(), this.rec ? Math.floor(seg) : '', a.caption, c.mira ? [agora.getSeconds(), a.palette, this.semente] : '', c.id === 'fitinha' ? Math.ceil(this.pilha.level * 3) : '', c.id === 'itinerario' && this.corre(a.caption) ? Math.floor(t * 16) : ''].join();
    if (chave !== this.chave) { this.chave = chave; const [lw, lh] = c.placa || [w, h]; if (this.sobre.width !== lw || this.sobre.height !== lh) { this.sobre.width = lw; this.sobre.height = lh; } this.temSobre = letreiro(this.sobre, c.id, est); this.sobreV++; }
    try {
      this.lab.revelar(this.video, this.video.videoWidth, this.video.videoHeight, { camera: c.id, w, h, espelho: this.lado === 'user', zoom: this.zoom, t, semente: this.semente, ...a, sobre: this.temSobre ? this.sobre : null, sobreV: this.sobreV, memoria: !!c.memoria, ev: this.ev - this.hwE, mira: this.mira });
    } catch (e) { cancelAnimationFrame(this.raf); this.recado(e.message, false); }
    if (this.rec) this.q('.rec span').textContent = duracao(Math.floor(seg));
  }

  est(a, quando, t, seg = 0) { return { data: !!a.date, quando, gravando: !!this.rec, seg, texto: a.caption, t, sorte: this.semente, bateria: this.pilha?.level, ...this.med, cor: this.c.mira ? paletasDe(this.c.id)[a.palette || 0].cores[3] : '' }; }
  corre(s) { if (this.corS !== s) { this.corS = s; this.corV = destino(s).corre; } return this.corV; }

  /* Automato: olha a cena em 32 x 24, mede luz e movimento de verdade e aponta para o que se mexe; parado, para o que tem mais contraste */
  medir(fonte, sw, sh, f, zoom, espelho, antes) {
    const W = 32, H = 24, c = (this.olho ||= Object.assign(document.createElement('canvas'), { width: W, height: H })), x = c.getContext('2d', { willReadFrequently: true }), cw = Math.min(sw, sh * f) / zoom, ch = cw / f;
    x.setTransform(espelho ? -1 : 1, 0, 0, 1, espelho ? W : 0, 0); x.drawImage(fonte, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, W, H);
    const p = x.getImageData(0, 0, W, H).data, l = new Float32Array(W * H); let luz = 0, mexe = 0; for (let i = 0; i < l.length; i++) { l[i] = (p[i * 4] * 0.3 + p[i * 4 + 1] * 0.59 + p[i * 4 + 2] * 0.11) / 255; luz += l[i]; if (antes && Math.abs(l[i] - antes[i]) > 0.07) mexe++; }
    luz /= l.length; mexe /= l.length; const vale = (i, j) => { const k = j * W + i; return antes && mexe > 0.015 ? Math.max(0, Math.abs(l[k] - antes[k]) - 0.05) : Math.abs(l[k] - l[k + 1]) + Math.abs(l[k] - l[k + W]); };
    let m = -1, bx = 0.5, by = 0.45; for (let j = 0; j <= H - 7; j += 2) for (let i = 0; i <= W - 9; i += 2) { let s = 0, sx = 0, sy = 0; for (let b = 0; b < 6; b++) for (let a = 0; a < 8; a++) { const v = vale(i + a, j + b); s += v; sx += v * (i + a + 0.5); sy += v * (j + b + 0.5); }
      const q = s * (1 - 0.5 * Math.hypot((i + 4) / W - 0.5, (j + 3) / H - 0.45)); if (s > 0 && q > m) { m = q; bx = sx / s / W; by = sy / s / H; } }
    const mx = 0.2 / Math.max(1, f) + 0.02, my = 0.2 * Math.min(1, f) + 0.07;          // a mira inteira fica dentro da imagem e longe das letras
    return { l, luz, mexe: Math.min(1, mexe * 1.6), x: Math.max(mx, Math.min(1 - mx, bx)), y: Math.max(my, Math.min(1 - my - 0.08, by)) };
  }
  mirar(t, dt, f) {
    if (t - this.tM > 0.24 && this.video.videoWidth) {
      const m = this.medir(this.video, this.video.videoWidth, this.video.videoHeight, f, Math.max(1, this.zoom), this.lado === 'user', this.antesM); this.antesM = m.l; this.tM = t; this.med = { luz: m.luz, mexe: m.mexe };
      if (m.mexe > 0.02 || t - (this.tA || 0) > 3) { this.alvo = [m.x, m.y]; this.tA = t; }
    }
    const k = 1 - Math.exp(-dt / 0.2); this.mira = this.mira.map((v, i) => v + (this.alvo[i] - v) * k);
  }

  /* pinca no visor (ou roda do mouse) = zoom */
  pinca() {
    const v = this.q('.visor'), d = new Map(); let base = null, some = 0;
    const poe = (z) => { this.zoom = Math.max(0.9, z < 1 ? 1 + elastico(z - 1, 0.3) : z > 6 ? 6 + elastico(z - 6, 1) : z); const q = this.q('.zoom'); q.textContent = Math.max(1, Math.min(6, this.zoom)).toFixed(1).replace('.', ',') + 'x'; q.classList.add('on'); clearTimeout(some); some = setTimeout(() => q.classList.remove('on'), 900); };
    const dist = () => { const [a, b] = [...d.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    v.addEventListener('pointerdown', (e) => { if (e.target.closest('button,.dial')) return; v.setPointerCapture(e.pointerId); d.set(e.pointerId, [e.clientX, e.clientY]); if (d.size === 2) base = [dist(), this.zoom]; });
    v.addEventListener('pointermove', (e) => { if (!d.has(e.pointerId)) return; d.set(e.pointerId, [e.clientX, e.clientY]); if (d.size === 2 && base) poe((base[1] * dist()) / base[0]); });
    const fim = (e) => { d.delete(e.pointerId); if (base && d.size < 2) { base = null; const m = new Mola(this.zoom, (z) => { this.zoom = z; }); m.ir(Math.max(1, Math.min(6, this.zoom)), { resposta: 0.3 }); } };
    v.addEventListener('pointerup', fim); v.addEventListener('pointercancel', fim);
    v.addEventListener('wheel', (e) => { e.preventDefault(); poe(Math.max(1, Math.min(6, this.zoom * Math.exp(-e.deltaY * 0.002)))); }, { passive: false });
  }

  /* ---------------- EV: luz a mais ou a menos. Regua que corre sob uma agulha fixa, colada no dedo.
     Na hora, quem clareia ou escurece e o filtro (instantaneo, igual em visor, foto e video). Ao soltar, se o aparelho
     souber, a propria camera assume o ajuste (recupera ceu estourado de verdade) e o filtro devolve a parte dele aos poucos. */
  montarDial() {
    const d = this.dial = this.q('.dial'), esc = $('.escala', d);
    esc.innerHTML = Array.from({ length: 19 }, (_, i) => { const v = i / 3 - 3, int = i % 3 === 0; return `<i class="${int ? 'int' : ''}" style="left:${v * EV_PX}px">${int ? `<b>${evTexto(v)}</b>` : ''}</i>`; }).join('');
    this.mEv = new Mola(0, (x) => {
      esc.style.transform = `translate3d(${-x * EV_PX}px,0,0)`;
      const antes = this.ev, v = this.ev = Math.max(-EV_MAX, Math.min(EV_MAX, Math.abs(x) < 0.02 ? 0 : x));
      if (antes && antes * v <= 0 && !d.hidden) navigator.vibrate?.(12);          // passou pelo zero
      const t = evTexto(v); if (t !== this.evT) { this.evT = t; $('.valor', d).textContent = t; d.setAttribute('aria-valuenow', Math.round(v * 10) / 10); d.setAttribute('aria-valuetext', t); this.pintarEv(); }
    });
    this.mEv.fn(0);
    const vai = (v, o) => this.mEv.ir(Math.max(-EV_MAX, Math.min(EV_MAX, Math.round(v / EV_PASSO) * EV_PASSO)), { resposta: 0.3, ...o }).then(() => this.evAparelho());
    this.q('.ev').onclick = () => this.abrirDial(!this.dialOn);
    $('.valor', d).onclick = () => vai(0);
    let g = null;
    d.addEventListener('pointerdown', (e) => { if (e.button || g) return; this.mEv.parar(); g = { id: e.pointerId, x: e.clientX, v: this.mEv.x, r: new Rastro(), pegou: false, zero: !!e.target.closest('.valor') }; g.r.poe(e.clientX); });
    d.addEventListener('pointermove', (e) => { if (!g || e.pointerId !== g.id) return; g.r.poe(e.clientX);
      if (!g.pegou) { if (Math.abs(e.clientX - g.x) < 5) return; g.pegou = true; g.x = e.clientX; d.setPointerCapture(e.pointerId); }
      let x = g.v - (e.clientX - g.x) / EV_PX; if (Math.abs(x) > EV_MAX) x = Math.sign(x) * (EV_MAX + elastico(Math.abs(x) - EV_MAX, 1)); this.mEv.x = this.mEv.alvo = x; this.mEv.fn(x); });
    const fim = (e) => { if (!g || e.pointerId !== g.id) return; const q = g; g = null; if (!q.pegou) { if (!q.zero) vai(this.mEv.x); return; } const v = -q.r.vel() / EV_PX; vai(this.mEv.x + projeta(v, 0.99), { v }); };
    d.addEventListener('pointerup', fim); d.addEventListener('pointercancel', fim);
    d.addEventListener('keydown', (e) => { const p = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (p) { e.preventDefault(); vai(this.mEv.alvo + p * EV_PASSO); } else if (e.key === 'Home' || e.key === '0') { e.preventDefault(); vai(0); } });
  }
  abrirDial(on) {
    const d = this.dial; this.mDial ||= new Mola(1, (y) => { d.style.transform = `translateY(${y * 130}%)`; d.style.opacity = 1 - y; if (y >= 0.999 && !this.dialOn) d.hidden = true; });
    this.dialOn = !!on; if (on) d.hidden = false;
    this.q('.visor').classList.toggle('com-dial', !!on); this.q('.ev').setAttribute('aria-expanded', !!on);
    if (this.aberta || on) this.mDial.ir(on ? 0 : 1, { resposta: 0.32 }); else this.mDial.pular(1);
  }
  pintarEv() { const b = this.q('.ev'), z = this.evT === '0'; b.innerHTML = z ? '<span>EV</span>' : `<span><small>EV</small>${this.evT}</span>`; b.setAttribute('aria-label', `Exposição, EV ${this.evT}`); b.classList.toggle('on', !z); }

  /* tudo que se pede a camera do aparelho vai junto: um pedido novo apaga o anterior */
  pedir(o) { const c = this.faixa?.getCapabilities?.() || {}; return this.faixa ? this.faixa.applyConstraints({ advanced: [{ ...(this.temLuz ? { torch: !!this.acesa } : {}), ...(c.exposureCompensation && !this.hwRuim ? { exposureCompensation: this.hw } : {}), ...o }] }) : Promise.resolve(); }
  luz(on) { this.acesa = on; return this.pedir({ torch: on }).catch(() => {}); }
  claridade() { const c = (this.medidor ||= Object.assign(document.createElement('canvas'), { width: 24, height: 18 })), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(this.video, 0, 0, 24, 18); const p = x.getImageData(0, 0, 24, 18).data; let s = 0; for (let i = 0; i < p.length; i += 4) s += p[i] + 2 * p[i + 1] + p[i + 2]; return s / p.length; }
  async evAparelho() {
    const f = this.faixa, c = f?.getCapabilities?.().exposureCompensation;
    if (!c || !(c.max > c.min) || this.hwRuim || this.rec || !this.raf) return;
    const p = c.step || EV_PASSO, alvo = Math.max(c.min, Math.min(c.max, Math.round(this.ev / p) * p)), de = this.hw;
    if (Math.abs(alvo - de) < 0.01) return;
    const antes = this.claridade();
    try { await this.pedir({ exposureCompensation: alvo }); } catch { this.hwRuim = true; return; }
    if (f !== this.faixa) return;
    this.hw = alvo; await espera(900);
    if (f !== this.faixa || this.hw !== alvo || Math.abs(alvo - de) < 0.6 || antes < 14 || antes > 232) return;
    /* ha aparelho que aceita o pedido e nao muda nada: ai o filtro volta a fazer tudo */
    if (Math.log2(Math.max(1, this.claridade()) / antes) * Math.sign(alvo - de) < 0.08) { this.hw = 0; this.pedir({ exposureCompensation: 0 }).catch(() => {}); this.hwRuim = true; }
  }

  /* ---------------- disparo */
  async disparar() {
    this.pular?.();                            // retrato ainda revelando: some e ja tira a proxima
    if (this.rec) { this.parar(); return; }
    if (this.contando) { this.contando = 0; this.q('.conta').textContent = ''; this.pintar(); return; }
    if (this.ocupada || !this.stream || !this.raf) return;
    if (this.tempo) {
      const vez = this.contando = Math.random();
      this.pintar();
      for (let i = this.tempo; i > 0; i--) { this.q('.conta').textContent = i; this.bip(); await espera(1000); if (this.contando !== vez || !this.aberta) return; }
      this.contando = 0; this.q('.conta').textContent = ''; this.pintar();
    }
    if (this.modo === 'video') { this.gravar(); return; }
    this.ocupada = true;
    const luz = this.flash && this.temLuz, tela = this.flash && !this.temLuz && this.lado === 'user';
    try {
      if (luz) { await this.luz(true); await espera(450); }
      if (tela) { this.raiz.classList.add('luz-tela'); await espera(380); }
      if (!this.video.videoWidth || !this.aberta) return;
      /* congela o quadro ja: quem mexe o celular depois do clique nao borra a foto */
      const w = this.video.videoWidth, h = this.video.videoHeight, q = document.createElement('canvas'); q.width = w; q.height = h; q.getContext('2d').drawImage(this.video, 0, 0);
      this.clique();
      await this.foto(q, w, h, { espelho: this.lado === 'user', zoom: this.zoom, ev: this.ev - this.hwE });
    } catch (e) { aviso('Não consegui tirar a foto. ' + (e.message || '')); }
    finally { if (luz) this.luz(false); this.raiz.classList.remove('luz-tela'); this.ocupada = false; }
  }
  async foto(fonte, sw, sh, { espelho = false, zoom = 1, formato, ev = this.ev } = {}) {
    const c = this.c, a = this.aj(), t = Date.now(), f = formato || c.formato[this.L.deitado ? 1 : 0];
    const util = (sw / sh > f ? sh * Math.max(f, 1) : (sw / f) * Math.max(f, 1)) / zoom;       // lado maior que a imagem realmente tem
    let [w, h] = c.pixel ? c.pixel.foto : this.tam(Math.min(c.foto, Math.max(1200, util * 1.2)), f);
    this.lab2 ||= new Laboratorio(document.createElement('canvas'));
    const s = document.createElement('canvas'), quando = new Date(t), vivo = !formato; [s.width, s.height] = c.placa || [w, h];
    let mira = this.mira; if (c.mira && !vivo) { const m = this.medir(fonte, sw, sh, f, zoom, espelho); mira = [m.x, m.y]; this.med = { luz: m.luz, mexe: 0 }; }
    const tem = letreiro(s, c.id, this.est(a, quando, this.ultT));
    this.v2 = (this.v2 || 0) + 1;
    if (c.id === 'datilografa') await document.fonts.load('20px Maquina').catch(() => {});
    const ok = this.lab2.revelar(fonte, sw, sh, { camera: c.id, w, h, espelho, zoom, mira, t: c.mira || c.placa ? this.ultT : Math.random() * 500, semente: this.semente, ...a, ev, sobre: tem ? s : null, sobreV: this.v2, memoria: c.memoria && zoom === this.zoom && !formato ? this.canvas : null });
    if (!ok) throw new Error('Tente de novo.');
    let sai = this.lab2.canvas;
    if (c.id === 'cordel') { const tt = (a.caption || '').trim(); await document.fonts.load('40px Madeira', tt || 'A').catch(() => {}); sai = folheto(sai, tt, (paletasDe('cordel')[a.palette || 0]).cores); }
    if (c.id === 'instanta' || c.id === 'lambe') { await document.fonts.load('600 40px Caveat', a.caption || 'a').catch(() => {}); sai = (c.id === 'lambe' ? retrato : papel)(sai, (a.caption || '').trim()); }
    if (['redonda', 'tintas', 'miuda'].includes(c.id)) {
      const lg = (a.caption || '').trim(), pal = paletasDe(c.id)[a.palette || 0]; await document.fonts.load('600 40px Caveat', lg || 'a').catch(() => {});
      sai = c.id === 'miuda' ? moldurinha(sai, lg, pal) : papel(sai, lg, c.id === 'tintas' ? PRETO : { ...(pal.escura ? PRETO : CLARO), cor: pal.cores[0], redonda: true });
    }
    if (c.id === 'cupom') sai = cupom(sai, a.caption, quando);
    const blob = await new Promise((r) => sai.toBlob(r, 'image/jpeg', 0.92));
    if (!blob) throw new Error('O aparelho ficou sem memória.');
    this.novaSemente();
    if (c.id === 'disquete') this.disquete();
    if (c.id === 'radio') this.chiado(sai);
    if (c.revela) (c.revela === 'descola' ? this.descolar(blob) : this.mostrar(blob, c.revela, c.id === 'espiral' ? paletasDe(c.id)[a.palette || 0].cores[0] : '')).then(() => { if (this.aberta) this.voar(blob); }); else this.voar(blob);
    await fotoNova(blob, c.id, t);
  }
  async deArquivo(arq) {
    try {
      const b = await createImageBitmap(arq, { imageOrientation: 'from-image' }), m = Math.min(1, 3000 / Math.max(b.width, b.height)), q = document.createElement('canvas');
      q.width = Math.round(b.width * m); q.height = Math.round(b.height * m); q.getContext('2d').drawImage(b, 0, 0, q.width, q.height);
      const [pe, dt] = this.c.formato; await this.foto(q, q.width, q.height, { formato: q.width > q.height ? dt : pe }); aviso(`Foto revelada na ${this.c.nome}.`);
    } catch { aviso('Não consegui abrir essa foto.'); }
  }

  /* como a foto nasce antes de ir para o canto: negativo e retrato (lambe-lambe), prensa (cordel), linha por linha (datilografa),
     papel saindo da impressora (cupom), linha por linha com chiado (radioamadora), peca por peca (azulejo), do centro para fora (espiral).
     A foto ja esta sendo enviada; toque para pular */
  mostrar(blob, tipo, fundo = '') {
    this.pular?.();
    const u = URL.createObjectURL(blob), calmo = reduz(), [col, lin] = this.L.deitado ? [8, 6] : [6, 8], e = el(`<div class="banho ${tipo}"><img src="${u}" alt="">${tipo === 'negativo' ? '<span>Negativo</span>' : tipo === 'recebe' ? '<b class="varre"></b>' : tipo === 'monta' ? `<div class="pecas" style="grid-template:repeat(${lin},1fr)/repeat(${col},1fr)">${'<i></i>'.repeat(col * lin)}</div>` : ''}</div>`), i = $('img', e), r = $('span', e);
    if (fundo) e.style.background = fundo;
    this.q('.visor').append(e);
    return new Promise((ok) => {
      const dur = calmo ? 1400 : { negativo: 3000, prensa: 2000, digita: 2600, imprime: 2700, recebe: 5000, monta: 2300, gira: 2500 }[tipo], some = [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1 }];
      const fim100 = 'inset(0 0 100% 0)', tudo = 'inset(0 0 0% 0)';
      if (tipo === 'recebe' && !calmo) $('.varre', e).animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: `translateY(${this.L.visor.h}px)`, opacity: 1, offset: 0.86 }, { transform: `translateY(${this.L.visor.h}px)`, opacity: 0, offset: 0.87 }, { opacity: 0 }], { duration: dur, fill: 'both' });
      if (tipo === 'monta') e.querySelectorAll('.pecas i').forEach((q, k) => q.animate(calmo ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.86)' }], { duration: calmo ? 300 : 150, delay: calmo ? 0 : 120 + ((k * 29) % (col * lin)) * (1450 / (col * lin)), fill: 'both', easing: 'ease-out' }));
      const a = i.animate(tipo === 'monta' ? [{ opacity: 1 }, { opacity: 1 }] : calmo && tipo in { imprime: 1, recebe: 1, gira: 1 } ? some
        : tipo === 'gira' ? [{ clipPath: 'circle(0% at 50% 50%)', easing: 'cubic-bezier(.3,0,.5,1)' }, { clipPath: 'circle(71% at 50% 50%)', offset: 0.8 }, { clipPath: 'circle(71% at 50% 50%)' }]
        : tipo === 'recebe' ? [{ clipPath: fim100, easing: 'steps(64)' }, { clipPath: tudo, offset: 0.86 }, { clipPath: tudo }]
        : tipo === 'imprime' ? [{ transform: 'translateY(108%)', easing: 'steps(24)' }, { transform: 'translateY(0)', offset: 0.62 }, { transform: 'translateY(0)' }] : tipo === 'digita' ? [{ clipPath: 'inset(0 0 100% 0)', easing: 'steps(20)' }, { clipPath: 'inset(0 0 0% 0)', offset: 0.7 }, { clipPath: 'inset(0 0 0% 0)' }]
        : tipo === 'prensa' ? [{ opacity: 0, transform: reduz() ? 'none' : 'scale(1.16)', easing: 'cubic-bezier(.5,0,.9,.4)' }, { opacity: 1, transform: reduz() ? 'none' : 'scale(.985)', offset: 0.14 }, { opacity: 1, transform: 'none', offset: 0.24 }, { opacity: 1, transform: 'none' }] : [{ filter: 'invert(1) sepia(.35) brightness(.35)', offset: 0 }, { filter: 'invert(1) sepia(.35) brightness(.95)', offset: 0.18 }, { filter: 'invert(1) sepia(.35) brightness(.95)', offset: 0.5 },
        { filter: 'invert(0) sepia(0) brightness(.55)', offset: 0.505 }, { filter: 'invert(0) sepia(0) brightness(1)', offset: 0.8 }, { filter: 'none', offset: 1 }], { duration: dur, fill: 'both' });
      const troca = r ? setTimeout(() => { r.textContent = 'Retrato'; }, dur * 0.5) : 0;
      const fim = () => { if (this.pular !== fim) return; this.pular = null; this.calar?.(); clearTimeout(troca); a.cancel(); e.remove(); URL.revokeObjectURL(u); ok(); };
      this.pular = fim; a.onfinish = fim; e.addEventListener('pointerdown', (q) => { q.stopPropagation(); fim(); });
    });
  }
  /* Destacavel: o papel de cima sai colado no dedo e, do avesso, leva o negativo. Soltar depois de um pedaco termina sozinho;
     tocar tambem descola; sem ninguem mexer, descola sozinho. p = quanto ja saiu (0 a 1); a dobra anda metade do dedo */
  descolar(blob) {
    this.pular?.();
    const u = URL.createObjectURL(blob), calmo = reduz(), e = el(`<div class="banho descola"><img src="${u}" alt=""><i class="dobra"></i><div class="capa"><b>puxe</b></div><div class="avesso"><img src="${u}" alt=""></div></div>`), capa = $('.capa', e), av = $('.avesso', e), dob = $('.dobra', e);
    this.q('.visor').append(e);
    return new Promise((ok) => {
      let g = null, indo = false, t = 0;
      const m = new Mola(0, (x) => { const p = Math.max(0, Math.min(1, x)), k = (1 - p) * 100; capa.style.clipPath = `inset(0 ${p * 100}% 0 0)`; av.style.transform = `translateX(${(1 - 2 * p) * 100}%) scaleX(-1)`; av.style.clipPath = `inset(0 0 0 ${k}%)`; dob.style.left = k + '%'; dob.style.opacity = Math.min(1, p * 12); }); m.fn(0);
      const fim = () => { if (this.pular !== fim) return; this.pular = null; clearTimeout(t); m.parar(); e.remove(); URL.revokeObjectURL(u); ok(); };
      const vai = (v, resposta = 0.55) => { if (indo) return; indo = true; clearTimeout(t); this.rasgo(); navigator.vibrate?.(14); if (calmo) { e.classList.add('sumiu'); t = setTimeout(fim, 1300); return; } m.ir(1, { v, resposta }).then(() => { if (this.pular === fim) t = setTimeout(fim, 700); }); };
      this.pular = fim; t = setTimeout(() => vai(0, 1.3), 3600);
      e.addEventListener('pointerdown', (q) => { q.stopPropagation(); if (q.button || g) return; if (indo) { fim(); return; } clearTimeout(t); m.parar(); e.setPointerCapture(q.pointerId); g = { id: q.pointerId, x: q.clientX, p: m.x, r: new Rastro(), pegou: false }; g.r.poe(q.clientX); });
      e.addEventListener('pointermove', (q) => { if (!g || q.pointerId !== g.id || indo) return; g.r.poe(q.clientX); const dx = q.clientX - g.x; if (!g.pegou) { if (Math.abs(dx) < 6) return; g.pegou = true; } if (calmo) return; m.x = Math.max(0, g.p - dx / (2 * e.clientWidth)); m.fn(m.x); });
      const solta = (q) => { if (!g || q.pointerId !== g.id) return; const a = g; g = null; const v = -a.r.vel() / (2 * e.clientWidth); if (!a.pegou || calmo || m.x + projeta(v, 0.994) > 0.2) vai(a.pegou ? v : 0); else { m.ir(0, { v, resposta: 0.3, amort: 0.85 }); t = setTimeout(() => vai(0, 1.3), 3600); } };
      e.addEventListener('pointerup', solta); e.addEventListener('pointercancel', solta);
    });
  }
  rasgo() { this.som((A, t) => { const n = Math.floor(A.sampleRate * 0.5), b = A.createBuffer(1, n, A.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) { const k = i / n; x[i] = (Math.random() * 2 - 1) * (0.35 + 0.65 * Math.abs(Math.sin(k * 61))) * Math.min(1, k * 14) * (1 - k); } const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.setValueAtTime(1500, t); f.frequency.exponentialRampToValueAtTime(3400, t + 0.45); f.Q.value = 0.7; g.gain.value = 0.16; s.connect(f).connect(g).connect(A.destination); s.start(t); }); }

  /* o disquete rangendo enquanto grava, com a luzinha */
  disquete() {
    clearTimeout(this.led); this.raiz.classList.add('salvando'); this.led = setTimeout(() => this.raiz.classList.remove('salvando'), 1700);
    this.som((A, t) => { for (let i = 0; i < 13; i++) { const d = 0.15 + i * 0.105 + (i % 4 === 3 ? 0.05 : 0), o = A.createOscillator(), g = A.createGain(); o.type = 'square'; o.frequency.setValueAtTime(i % 4 === 3 ? 92 : 138, t + d); o.frequency.exponentialRampToValueAtTime(60, t + d + 0.05);
      g.gain.setValueAtTime(0.035, t + d); g.gain.exponentialRampToValueAtTime(0.0004, t + d + 0.055); o.connect(g).connect(A.destination); o.start(t + d); o.stop(t + d + 0.06); } });
  }

  /* Radioamadora: o som e a propria foto. Cada linha tem um apito de sincronia (1200 Hz) e depois a luz vira tom: 1500 Hz no preto, 2300 Hz no branco */
  chiado(foto) {
    if (reduz()) return;
    this.som((A, t) => {
      const W = 48, H = 56, R = 22050, dur = 4.3, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(foto, 0, 0, W, H); const p = x.getImageData(0, 0, W, H).data;
      const n = Math.floor(R * dur), b = A.createBuffer(1, n, R), s = b.getChannelData(0), l = n / H; let fase = 0;
      for (let i = 0; i < n; i++) { const y = Math.min(H - 1, Math.floor(i / l)), q = (i - y * l) / l, k = (y * W + Math.min(W - 1, Math.floor(((q - 0.1) / 0.9) * W))) * 4; fase += (2 * Math.PI * (q < 0.1 ? 1200 : 1500 + 800 * (p[k] * 0.3 + p[k + 1] * 0.59 + p[k + 2] * 0.11) / 255)) / R; s[i] = Math.sin(fase) * Math.min(1, i / 400, (n - i) / 400); }
      const o = A.createBufferSource(), g = A.createGain(); o.buffer = b; g.gain.value = 0.045; o.connect(g).connect(A.destination); o.start(t + 0.05);
      this.calar = () => { this.calar = null; try { o.stop(); } catch { /* ja tinha acabado */ } };
    });
  }

  /* a foto sai do visor e vai para o canto, para onde ela realmente foi guardada */
  voar(blob) {
    const u = URL.createObjectURL(blob), alvo = this.q('.ultima').getBoundingClientRect(), v = this.q('.visor').getBoundingClientRect(), r = this.raiz.getBoundingClientRect();
    this.miniatura(u); if (this.urlMini) URL.revokeObjectURL(this.urlMini); this.urlMini = u;
    if (reduz()) return;
    const i = el(`<img class="voando" src="${u}" alt="">`); Object.assign(i.style, { left: v.left - r.left + 'px', top: v.top - r.top + 'px', width: v.width + 'px', height: v.height + 'px' });
    this.raiz.append(i);
    const m = new Mola(0, (t) => { const e = 1 + (alvo.width / v.width - 1) * t; i.style.transform = `translate(${(alvo.left + alvo.width / 2 - v.left - v.width / 2) * t}px,${(alvo.top + alvo.height / 2 - v.top - v.height / 2) * t}px) scale(${e})`; i.style.opacity = t < 0.75 ? 1 : Math.max(0, 1 - (t - 0.75) * 4); });
    m.fn(0); i.decode().catch(() => {}).then(() => m.ir(1, { resposta: 0.5 })).then(() => i.remove());
  }
  miniatura(u) { const m = this.q('.ultima'); m.style.backgroundImage = `url("${u}")`; m.classList.add('tem'); }

  /* ---------------- som e vibracao, no mesmo instante do obturador */
  som(fn) {
    if (prefs().shutter_sound === false) return;
    try { const A = (this.audio ||= new (window.AudioContext || window.webkitAudioContext)()); A.resume(); fn(A, A.currentTime); } catch { /* sem som */ }
  }
  clique() {
    const l = this.q('.lamina'); l.classList.remove('on'); void l.offsetWidth; l.classList.add('on');
    navigator.vibrate?.(18);
    const k = CAMERAS.indexOf(this.c) % 8, digital = ['ciberlux', 'pixelito', 'disquete'].includes(this.c.id);
    this.som((A, t) => {
      const nota = (f, d, dur, vol, tipo = 'sine') => { const o = A.createOscillator(), g = A.createGain(); o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(vol, t + d); g.gain.exponentialRampToValueAtTime(0.0004, t + d + dur); o.connect(g).connect(A.destination); o.start(t + d); o.stop(t + d + dur + 0.01); };
      if (this.c.id === 'cartucho') { [[523, 0], [659, 0.06], [784, 0.12], [1047, 0.18]].forEach(([f, d]) => nota(f, d, 0.07, 0.035, 'square')); return; }
      if (this.c.id === 'astigmatica') { [[2093, 0], [2637, 0.07], [3136, 0.14], [4186, 0.23]].forEach(([f, d]) => nota(f, d, 0.5, 0.028)); return; }
      if (this.c.id === 'lata') { nota(165, 0, 0.12, 0.2, 'triangle'); [[1240, 0.05], [2870, 0.03], [4130, 0.016]].forEach(([f, v]) => nota(f, 0.01, 0.55, v)); return; }
      if (this.c.id === 'flip') { [[1568, 0], [2093, 0.08], [1568, 0.16], [2637, 0.24]].forEach(([f, d]) => nota(f, d, 0.1, 0.05, 'triangle')); return; }
      if (this.c.id === 'itinerario') { nota(1175, 0, 0.8, 0.07); nota(2349, 0, 0.45, 0.03); nota(3240, 0, 0.2, 0.02); return; }
      if (this.c.id === 'automato') { const o = A.createOscillator(), g = A.createGain(); o.type = 'square'; o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(1500, t + 0.09); o.frequency.exponentialRampToValueAtTime(640, t + 0.2); g.gain.setValueAtTime(0.03, t); g.gain.exponentialRampToValueAtTime(0.0004, t + 0.24); o.connect(g).connect(A.destination); o.start(t); o.stop(t + 0.25); return; }
      if (this.c.id === 'radio') { nota(1900, 0, 0.12, 0.04); nota(1200, 0.12, 0.05, 0.04); return; }
      if (this.c.id === 'fitinha') { [[1760, 0], [2217, 0.09]].forEach(([f, d]) => nota(f, d, 0.08, 0.04)); return; }
      if (this.c.id === 'espiral') { const n = Math.floor(A.sampleRate * 2), b = A.createBuffer(1, n, A.sampleRate), x = b.getChannelData(0); let g0 = 0; for (let i = 0; i < n; i++) { const k = i / n; g0 += k * 9 * Math.PI * 2 / n * 4; x[i] = (Math.random() * 2 - 1) * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(g0))) * Math.min(1, k * 20, (1 - k) * 12); } const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = 3600; f.Q.value = 0.9; g.gain.value = 0.05; s.connect(f).connect(g).connect(A.destination); s.start(t); return; }      // lapis girando no papel
      if (this.c.id === 'cordel') { nota(74, 0, 0.22, 0.4); nota(150, 0.005, 0.08, 0.16, 'triangle'); return; }
      const tique = (d, vol, tom) => { const n = Math.floor(A.sampleRate * 0.03), b = A.createBuffer(1, n, A.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.exp((-i / n) * 8); const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = tom; f.Q.value = 1.1; g.gain.value = vol; s.connect(f).connect(g).connect(A.destination); s.start(t + d); };
      if (this.c.id === 'cupom') { for (let i = 0; i < 24; i++) { tique(i * 0.07, 0.16, 2100 + (i % 3) * 260); nota(196, i * 0.07, 0.045, 0.016, 'square'); } tique(1.78, 0.6, 1300); return; }
      if (this.c.id === 'mateira') { tique(0, 0.12, 900); tique(0.22, 0.09, 700); return; }      // discreta, para nao espantar o bicho
      if (this.c.id === 'telona') { tique(0, 0.75, 1900); tique(0.011, 0.6, 900); nota(150, 0, 0.07, 0.22, 'triangle'); return; }
      if (this.c.id === 'azulejo') { for (let i = 0; i < 18; i++) { tique(0.12 + i * 0.08, 0.13, 3300 + (i * 613) % 900); nota(2300 + (i * 379) % 1100, 0.12 + i * 0.08, 0.07, 0.012); } return; }
      if (this.c.id === 'datilografa') { for (let i = 0; i < 20; i++) tique(i * 0.09 + (i % 3) * 0.012, 0.28 + (i % 4) * 0.05, 1500 + (i * 377) % 900); nota(2350, 1.86, 0.7, 0.05); return; }
      if (['redonda', 'tintas', 'miuda'].includes(this.c.id)) { tique(0, 0.5, 1900); tique(0.05, 0.3, 1100); const o = A.createOscillator(), f = A.createBiquadFilter(), g = A.createGain(), d = this.c.id === 'miuda' ? 210 : 150; o.type = 'sawtooth'; o.frequency.setValueAtTime(d * 0.7, t + 0.14); o.frequency.linearRampToValueAtTime(d, t + 0.3); o.frequency.setValueAtTime(d, t + 0.95); o.frequency.linearRampToValueAtTime(d * 0.6, t + 1.1); f.type = 'lowpass'; f.frequency.value = 900; g.gain.setValueAtTime(0.0004, t + 0.14); g.gain.linearRampToValueAtTime(0.045, t + 0.22); g.gain.setValueAtTime(0.045, t + 0.95); g.gain.linearRampToValueAtTime(0.0004, t + 1.1); o.connect(f).connect(g).connect(A.destination); o.start(t + 0.14); o.stop(t + 1.12); return; }      // motorzinho empurrando a foto
      if (digital) { for (const [f, d] of this.c.id === 'pixelito' ? [[988, 0], [1319, 0.07]] : [[2100, 0], [2100, 0.09]]) { const o = A.createOscillator(), g = A.createGain(); o.type = this.c.id === 'pixelito' ? 'square' : 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.05, t + d); g.gain.exponentialRampToValueAtTime(0.0005, t + d + 0.06); o.connect(g).connect(A.destination); o.start(t + d); o.stop(t + d + 0.07); } return; }
      for (const [d, vol, tom] of [[0, 0.5, 2600 - k * 220], [0.055 + k * 0.006, 0.34, 1500 - k * 90]]) {
        const n = Math.floor(A.sampleRate * 0.045), b = A.createBuffer(1, n, A.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.exp((-i / n) * 7);
        const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = tom; f.Q.value = 0.8; g.gain.value = vol; s.connect(f).connect(g).connect(A.destination); s.start(t + d);
      }
    });
  }
  bip() { this.som((A, t) => { const o = A.createOscillator(), g = A.createGain(); o.frequency.value = 1100; g.gain.setValueAtTime(0.04, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.08); o.connect(g).connect(A.destination); o.start(t); o.stop(t + 0.09); }); }

  /* ---------------- video: grava o que o visor mostra, com o som do microfone */
  async gravar() {
    if (this.ocupada) return;
    if (!window.MediaRecorder || !this.canvas.captureStream) { aviso('Este navegador não grava vídeo. Abra no Chrome.'); return; }
    this.ocupada = true;
    let som = null;
    try { som = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } }); }
    catch { aviso('Sem permissão para o microfone: o vídeo vai sem som.'); }
    const mime = MIMES.find((m) => MediaRecorder.isTypeSupported(m));
    this.ocupada = false;
    if (!this.aberta || !this.raf || !mime) { som?.getTracks().forEach((t) => t.stop()); if (!mime) aviso('Este navegador não grava vídeo. Abra no Chrome.'); return; }
    const c = this.c, [w, h] = c.pixel ? c.pixel.video : this.tam(c.video, c.formato[this.L.deitado ? 1 : 0]);
    this.fixo = { w, h }; this.desenhar(performance.now() / 1000, true);
    const s = this.canvas.captureStream(30); som?.getAudioTracks().forEach((t) => s.addTrack(t));
    let r;
    try { r = new MediaRecorder(s, { mimeType: mime, videoBitsPerSecond: 6_000_000, audioBitsPerSecond: 128_000 }); }
    catch { this.fixo = null; som?.getTracks().forEach((t) => t.stop()); aviso('O aparelho não conseguiu começar a gravação.'); return; }
    const env = new EnvioVideo({ camera: c.id, mime, w, h, t: Date.now(), cheio: () => this.parar() });
    r.ondataavailable = (e) => { if (e.data.size) env.pedaco(e.data); };
    const rec = this.rec = { r, t0: performance.now(), som, luz: this.flash && this.temLuz };
    r.onstop = () => { som?.getTracks().forEach((t) => t.stop()); s.getTracks().forEach((t) => t.stop()); env.fim((rec.t1 - rec.t0) / 1000); };
    r.onerror = () => this.parar();
    if (rec.luz) this.luz(true);
    r.start(3000); navigator.vibrate?.(18);
    navigator.wakeLock?.request('screen').then((l) => { if (this.rec === rec) rec.trava = l; else l.release(); }).catch(() => {});
    this.pintar();
  }
  parar() {
    const x = this.rec; if (!x) return; this.rec = null; this.fixo = null; x.t1 = performance.now();
    if (x.r.state !== 'inactive') x.r.stop();
    if (x.luz) this.luz(false);
    this.evAparelho();
    x.trava?.release().catch(() => {}); navigator.vibrate?.([14, 60, 14]); this.novaSemente(); this.pintar(); if (this.aberta) this.arrumar(false);
  }

  /* ---------------- poucos ajustes, com o resultado ao vivo no visor */
  ajustar() {
    if (this.rec) return;
    const c = this.c, a = this.aj(), corpo = el('<div class="pilha"></div>');
    const muda = (k, v) => { a[k] = v; guardarPrefs({ cameras: { ...(prefs().cameras || {}), [c.id]: { ...a } } }); };
    const num = (k, v) => (k === 'angle' ? Math.round(v * 1.8) + '°' : v + '%');
    const regua = (k, nome) => { nome = c.rotulos?.[k] || nome; const l = el(`<label class="regua"><span>${nome}</span><output>${num(k, Math.round(a[k] * 100))}</output><input type="range" min="0" max="100" value="${Math.round(a[k] * 100)}" style="--p:${a[k] * 100}%"></label>`), i = $('input', l);
      i.oninput = () => { $('output', l).textContent = num(k, +i.value); i.style.setProperty('--p', i.value + '%'); muda(k, i.value / 100); }; return l; };
    for (const k of c.ajustes) {
      if (k === 'mix') corpo.append(regua(k, 'Intensidade'));
      if (k === 'angle') corpo.append(regua(k, 'Ângulo'));
      if (k === 'grain') corpo.append(regua(k, { fitacam: 'Chiado', ciberlux: 'Ruído', disquete: 'Ruído', cassete: 'Chiado', estudio: 'Chiado', fecula: 'Pontinhos', flip: 'Ruído', mateira: 'Ruído', radio: 'Chiado', fitinha: 'Ruído' }[c.id] || 'Granulado'));
      if (k === 'date') { const l = el(`<label class="chave"><span>${c.rotulos?.date || 'Data na foto'}</span><input type="checkbox" role="switch" ${a.date ? 'checked' : ''}></label>`); $('input', l).onchange = (e) => muda('date', e.target.checked); corpo.append(l); }
      if (k === 'caption') { const l = el(`<label class="campo"><span>${c.rotulos?.caption || 'Legenda escrita no papel'}</span><input maxlength="40" autocomplete="off" placeholder="Ex.: ${c.exemplo || 'domingo no parque'}" value="${esc(a.caption || '')}"></label>`); $('input', l).oninput = (e) => muda('caption', e.target.value); corpo.append(l); }
      if (k === 'palette') { const l = el(`<div class="paletas" role="radiogroup" aria-label="Cores">${paletasDe(c.id).map((p, i) => `<button type="button" role="radio" aria-checked="${i === (a.palette || 0)}" data-i="${i}"><i>${p.cores.map((x) => `<b style="background:${x}"></b>`).join('')}</i>${p.nome}</button>`).join('')}</div>`);
        l.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; muda('palette', +b.dataset.i); l.querySelectorAll('button').forEach((q) => q.setAttribute('aria-checked', q === b)); }; corpo.append(l); }
    }
    const pe = el('<div class="botoes"><button type="button" class="bt leve arq">Usar uma foto do celular</button><button type="button" class="bt leve pad">Voltar ao padrão</button></div>');
    corpo.append(pe);
    const f = this.folha = folha({ titulo: c.nome, corpo, veu: false });
    $('.pad', pe).onclick = () => { guardarPrefs({ cameras: { ...(prefs().cameras || {}), [c.id]: { ...c.padrao } } }); f.fechar(); };
    $('.arq', pe).onclick = () => { this.q('input[type=file]').click(); f.fechar(); };
  }
}
