/* Liga as telas: entrar -> mesa -> camera / fotos / ajustes. O veu preto e a troca entre mesa e camera. */
import { $, Mola, S, api, aplicarTema, aviso, comPendentes, el, reduz } from './nucleo.js';
import { porId } from './cameras.js';
import { criarMesa } from './mesa.js';
import { Camera } from './camera.js';
import { Galeria, Visor } from './galeria.js';
import { telaAjustes, telaContas, telaEntrar } from './ajustes.js';
import { processar, videos } from './envio.js';

const tela = (id) => document.getElementById(id);
const TELAS = ['entrar', 'mesa', 'camera', 'fotos', 'visor', 'ajustes', 'contas'];
let mesa, camera, galeria, visor, atual = '', vez = 0;
const veu = new Mola(0, (v) => { const e = tela('veu'); e.style.opacity = v; e.style.visibility = v > 0.003 ? 'visible' : 'hidden'; });
const veuIr = (v, resposta) => { if (reduz()) { tela('veu').classList.add('suave'); veu.pular(v); return new Promise((r) => setTimeout(r, 200)); } tela('veu').classList.remove('suave'); return veu.ir(v, { resposta }); };

function mostra(...ids) { for (const t of TELAS) { const e = tela(t); e.hidden = !ids.includes(t); e.inert = ids.length > 1 && t !== ids[ids.length - 1]; } }

async function rota() {
  const minha = ++vez, [, nome = 'mesa', id] = (location.hash || '#/mesa').split('/');
  document.querySelectorAll('dialog[open]').forEach((d) => { d.close(); d.remove(); });
  if (!S.user) { mostra('entrar'); return; }
  const antes = atual, cam = nome === 'camera' && porId(id); atual = nome;
  if (cam) {
    if (antes !== 'veu') await veuIr(1, 0.34);
    if (minha !== vez) return;
    mostra('camera'); await camera.abrir(cam.id);
    if (minha !== vez) return;
    veuIr(0, 0.6); return;
  }
  if (antes === 'camera') { await veuIr(1, 0.3); if (minha !== vez) return; }
  camera.fechar();
  if (nome !== 'fotos') { galeria.fechar(); visor.fechar(); }
  aplicarTema();
  if (nome === 'fotos') { if (id) { mostra('fotos', 'visor'); $('meta[name=theme-color]').content = '#000'; if (!galeria.aberta) galeria.abrir(); await visor.abrir(id); } else { visor.fechar(); mostra('fotos'); if (!galeria.aberta) await galeria.abrir(); } }
  else if (nome === 'ajustes') { S.user = comPendentes((await api('GET', '/api/state').catch(() => S)).user || S.user); telaAjustes(tela('ajustes')); mostra('ajustes'); }
  else if (nome === 'contas' && S.user.is_admin) { telaContas(tela('contas')); mostra('contas'); }
  else { atual = 'mesa'; mostra('mesa'); mesa.atualizar(); mesa.medir(); document.querySelectorAll('.cam.indo').forEach((b) => b.classList.remove('indo')); }
  veuIr(0, 0.5);
}

function montar() {
  if (mesa) return;
  /* toque na camera: ela cresce um pouco, a tela escurece e volta a iluminar ja no visor */
  mesa = criarMesa(tela('mesa'), (id, b) => { b.classList.add('indo'); location.hash = '#/camera/' + id; });
  camera = new Camera(tela('camera')); galeria = new Galeria(tela('fotos')); visor = new Visor(tela('visor'), galeria);
}

function pilula() {                            // situacao do envio, visivel em qualquer tela
  const c = tela('envios'), v = [...videos].filter((x) => x.acabou || x.sem), n = +c.dataset.fila || 0;
  const t = v.length ? (v[0].sem ? 'Vídeo esperando conexão' : v[0].pronto ? 'Preparando vídeo' : `Enviando vídeo ${Math.round((v[0].enviado / Math.max(1, v[0].total)) * 100)}%`) : n ? `${n} ${n === 1 ? 'foto esperando' : 'fotos esperando'} conexão` : '';
  c.innerHTML = ''; if (t) { const p = el('<span class="vidro"><i></i></span>'); p.append(t); c.append(p); }
}
addEventListener('wm-video', pilula);
addEventListener('wm-fila', (e) => { tela('envios').dataset.fila = e.detail; pilula(); });
addEventListener('wm-saiu', () => { camera?.fechar(); aplicarTema(); veu.pular(0); inicio(); });
addEventListener('hashchange', rota);

async function inicio() {
  try { const r = await api('GET', '/api/state'); S.user = r.user; S.primeira = r.setup_needed; try { if (r.user) localStorage.setItem('wm-eu', JSON.stringify(r.user)); else localStorage.removeItem('wm-eu'); } catch { /* so conveniencia */ } }
  catch (e) {                                  // sem conexao: quem ja entrou neste aparelho ainda fotografa; o envio espera
    try { S.user = JSON.parse(localStorage.getItem('wm-eu')); } catch { S.user = null; }
    if (!S.user) { tela('carregando').innerHTML = ''; const v = el('<div class="vazio"><h2>Sem conexão</h2><p></p><button type="button" class="bt">Tentar de novo</button></div>'); $('p', v).textContent = e.message; $('button', v).onclick = () => location.reload(); tela('carregando').append(v); return; }
    aviso('Sem conexão: dá para fotografar, o envio espera.');
  }
  aplicarTema(); tela('carregando')?.remove();
  if (!S.user) { mostra('entrar'); telaEntrar(tela('entrar'), S.primeira, () => { tela('entrar').replaceChildren(); montar(); rota(); processar(); }); return; }
  montar(); rota(); processar();
}
/* resposta no toque, nao ao soltar */
document.addEventListener('pointerdown', () => {}, { passive: true });
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('/sw.js').catch(() => {});
aplicarTema(); inicio();
