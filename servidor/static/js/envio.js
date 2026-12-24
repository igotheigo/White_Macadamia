/* Envio ao servidor e copia para o celular.
   Foto: entra numa fila guardada no aparelho (IndexedDB) e sai dela so quando o servidor confirma. Sem conexao, espera.
   Video: vai em pedacos ENQUANTO grava, por isso nao tem limite de tempo nem enche a memoria do celular. */
import { S, api, aviso, espera, prefs, toque } from './nucleo.js';
import { porId } from './cameras.js';

export const salvaNoCelular = () => prefs().save_phone ?? toque();

function clicar(href, nome) { const a = document.createElement('a'); a.href = href; a.download = nome || ''; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove(); }
export const baixar = (m) => clicar(`/media/${m.id}/file?baixar=1`, '');
export function baixarBlob(b, nome) { const u = URL.createObjectURL(b); clicar(u, nome); setTimeout(() => URL.revokeObjectURL(u), 60000); }
const nomeDe = (camera, t, ext) => `${porId(camera).nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(' ', '-')}_${new Date(t - new Date(t).getTimezoneOffset() * 60000).toISOString().slice(0, 19).replace('T', '_').replaceAll(':', '-')}.${ext}`;

/* ---------------- fila de fotos */
const memoria = new Map();                     // reserva se o aparelho nao deixar usar o IndexedDB
let banco;
function abrir() {
  return (banco ||= new Promise((ok, erro) => { const r = indexedDB.open('white-macadamia', 1); r.onupgradeneeded = () => r.result.createObjectStore('fila', { keyPath: 'key' }); r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error); }));
}
async function loja(modo, fn) { const d = await abrir(); return new Promise((ok, erro) => { const t = d.transaction('fila', modo), r = fn(t.objectStore('fila')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => erro(t.error); }); }
async function todas() { let l = []; try { l = await loja('readonly', (s) => s.getAll()); } catch { /* sem IndexedDB */ } return [...l, ...memoria.values()].filter((x) => S.user && x.user === S.user.id).sort((a, b) => a.t - b.t); }
async function tira(key) { memoria.delete(key); try { await loja('readwrite', (s) => s.delete(key)); } catch { /* sem IndexedDB */ } }
const emite = (n, detail) => dispatchEvent(new CustomEvent(n, { detail }));

export async function fotoNova(blob, camera, t) {
  const f = { key: (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + t), camera, t, blob, user: S.user.id };
  try { await loja('readwrite', (s) => s.add(f)); } catch { memoria.set(f.key, f); }
  processar(true);
}
let rodando = null, denovo = false;
export function processar(avisar = false) {
  if (rodando) { denovo = true; return rodando; }
  return (rodando = (async () => {
    try {
      do {
        denovo = false;
        for (const f of await todas()) {
          try {
            const m = await api('POST', `/api/photos?camera=${f.camera}&taken_at=${f.t}&key=${f.key}`, f.blob, true);
            await tira(f.key); emite('wm-salva', m);
            if (salvaNoCelular()) baixar(m);
          } catch (e) {
            if (e.status === 413 || e.status === 400) {   // nao vai caber nunca: a foto nao se perde, fica no celular
              await tira(f.key); baixarBlob(f.blob, nomeDe(f.camera, f.t, 'jpg')); aviso(e.message + ' A foto foi salva só no celular.', null, null, 7000);
            } else { if (avisar && e.status !== 401) aviso('Sem conexão. A foto ficou guardada aqui e vai sozinha quando voltar.'); return; }
          }
        }
      } while (denovo);
    } finally { rodando = null; emite('wm-fila', (await todas()).length); }
  })());
}
addEventListener('online', () => processar());
setInterval(async () => { if (S.user && !rodando && (await todas()).length) processar(); }, 20000);

/* ---------------- video em pedacos */
export const videos = new Set();
addEventListener('beforeunload', (e) => { if (videos.size) { e.preventDefault(); e.returnValue = ''; } });

export class EnvioVideo {
  constructor({ camera, mime, w, h, t, cheio }) {
    this.fila = []; this.n = 0; this.enviado = 0; this.total = 0; this.cheio = cheio; this.dados = { camera, mime, width: w, height: h, taken_at: t };
    videos.add(this); this.correr();
  }
  async insiste(fn) {                          // rede ruim: tenta de novo ate dar, avisando na tela
    for (let i = 0; ; i++) {
      try { const r = await fn(); if (this.sem) { this.sem = false; this.conta(); } return r; }
      catch (e) { if (e.status && e.status < 500) throw e; this.sem = true; this.conta(); await espera(Math.min(8000, 600 * 2 ** i)); }
    }
  }
  pedaco(b) { this.fila.push(b); this.total += b.size; this.acorda?.(); }
  fim(seg) { this.seg = seg; this.acabou = true; this.acorda?.(); }
  conta() { emite('wm-video', this); }
  async correr() {
    try {
      this.id = (await this.insiste(() => api('POST', '/api/videos', this.dados))).id;
      for (;;) {
        if (this.fila.length) {
          const b = this.fila[0], n = this.n;
          const r = await this.insiste(() => api('PUT', `/api/videos/${this.id}/chunks/${n}`, b, true).catch((e) => { if (e.status === 409 && e.dados.next === n + 1) return e.dados; throw e; }));
          this.n = r.next; this.fila.shift(); this.enviado += b.size; this.conta();
        } else if (this.acabou) break;
        else await new Promise((r) => { this.acorda = r; });
      }
      if (!this.n) { this.some(); return; }
      this.pronto = true; this.conta();
      let m = await this.insiste(() => api('POST', `/api/videos/${this.id}/finish`, { chunks: this.n, duration: this.seg }));
      while (m.state === 'preparando') { await espera(700); m = await this.insiste(() => api('GET', `/api/media/${this.id}`)); }
      this.some();
      if (m.state !== 'pronto') { aviso('O vídeo chegou com defeito e não pôde ser salvo.'); return; }
      emite('wm-salva', m); if (salvaNoCelular()) baixar(m);
    } catch (e) {
      const resto = this.fila; this.cheio?.(e);
      if (this.id && this.n) { api('POST', `/api/videos/${this.id}/finish`, { duration: 0 }).catch(() => {}); }
      else if (resto.length) baixarBlob(new Blob(resto, { type: this.dados.mime }), nomeDe(this.dados.camera, this.dados.taken_at, this.dados.mime.includes('mp4') ? 'mp4' : 'webm'));
      this.some(); aviso(e.message + (this.n ? ' Guardei o que já tinha sido gravado.' : ''), null, null, 7000);
    }
  }
  some() { videos.delete(this); this.fila = []; this.conta(); }
}
