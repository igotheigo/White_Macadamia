/* Entrar, ajustes da conta e contas (so o ADM). */
import { $, S, TEMAS, api, aplicarTema, aviso, confirma, el, esc, folha, guardarPrefs, ic, prefs, tamanho } from './nucleo.js';
import { CAMERAS } from './cameras.js';
import { salvaNoCelular } from './envio.js';

const campo = (nome, id, extra = '') => `<label class="campo"><span>${nome}</span><input id="${id}" name="${id}" autocapitalize="none" spellcheck="false" required ${extra}></label>`;
async function enviarForm(f, fn) {             // erro aparece junto do formulario, e o botao trava enquanto envia
  const b = f.querySelector('button:not([type=button])'), e = $('.erro', f); e.textContent = ''; b.disabled = true;
  try { await fn(); } catch (x) { e.textContent = x.message; } finally { b.disabled = false; }
}

export function telaEntrar(raiz, primeira, pronto) {
  const cam = CAMERAS[Math.floor(Math.random() * CAMERAS.length)];
  raiz.innerHTML = `<div class="parede"><i class="janela"></i></div><div class="tampo"><i class="veios"></i></div><div class="porta"><div class="cam-porta"><i class="sombra"></i>${cam.frente}</div>
    <form class="cartao vidro grosso pilha"><h1>White Macadamia</h1><p>${primeira ? 'Primeiro acesso: crie a conta de administrador. As outras contas você cria depois, nos ajustes.' : 'Entre para pegar uma câmera.'}</p>
    ${campo('Usuário', 'username', 'autocomplete="username" maxlength="32"')}${campo('Senha', 'password', `type="password" autocomplete="${primeira ? 'new-password' : 'current-password'}" ${primeira ? 'minlength="6"' : ''}`)}
    ${primeira ? campo('Repita a senha', 'de-novo', 'type="password" autocomplete="new-password"') : ''}<p class="erro" role="alert"></p><button class="bt forte">${primeira ? 'Criar conta' : 'Entrar'}</button></form></div>`;
  const f = $('form', raiz);
  f.onsubmit = (e) => { e.preventDefault(); enviarForm(f, async () => {
    if (primeira && f.password.value !== f['de-novo'].value) throw new Error('As duas senhas estão diferentes.');
    S.user = (await api('POST', primeira ? '/api/setup' : '/api/login', { username: f.username.value, password: f.password.value })).user; aplicarTema(); pronto();
  }); };
}

const barraUso = (u) => `<div class="uso"><i style="width:${u.quota ? Math.min(100, (u.used / u.quota) * 100) : 0}%" class="${u.quota && u.used / u.quota > 0.9 ? 'cheio' : ''}"></i></div>`;
const textoUso = (u) => (u.quota ? `${tamanho(u.used)} de ${tamanho(u.quota)}` : `${tamanho(u.used)}, sem limite`);

export function telaAjustes(raiz) {
  const u = S.user, p = prefs();
  const chave = (k, nome, on, dica = '') => `<label class="chave"><span>${nome}${dica ? `<small>${dica}</small>` : ''}</span><input type="checkbox" role="switch" data-k="${k}" ${on ? 'checked' : ''}></label>`;
  raiz.innerHTML = `<header class="barra vidro"><a class="redondo" href="#/mesa" aria-label="Voltar para a mesa">${ic('volta')}</a><h1>Ajustes</h1><span></span></header><div class="rolo"><div class="coluna">
    <section class="grupo conta-eu"><div class="quem"><b>${esc(u.username)}</b><span>${u.is_admin ? 'Administrador' : 'Conta'}</span></div>${u.quota ? barraUso(u) : ''}<p class="dica">${textoUso(u)}</p></section>
    <h2>Aparência</h2><section class="grupo"><div class="temas" role="radiogroup" aria-label="Tema">${TEMAS.map(([id, n]) => `<button type="button" role="radio" data-t="${id}" aria-checked="${(p.theme || 'macadamia') === id}"><i class="am-${id}"><b></b></i>${n}</button>`).join('')}</div>
      ${chave('reduce_motion', 'Reduzir movimento', p.reduce_motion)}${chave('reduce_transparency', 'Reduzir transparência', p.reduce_transparency)}</section>
    <h2>Câmeras</h2><section class="grupo">${chave('save_phone', 'Salvar também neste aparelho', salvaNoCelular(), 'Cada foto e vídeo é baixado assim que fica pronto')}${chave('shutter_sound', 'Som das câmeras', p.shutter_sound !== false)}</section>
    <h2>Conta</h2><section class="grupo">${u.is_admin ? `<a class="linha" href="#/contas"><span>Contas de quem usa</span>${ic('dir')}</a>` : ''}<button type="button" class="linha senha"><span>Trocar minha senha</span>${ic('dir')}</button><button type="button" class="linha perigo sair"><span>Sair</span></button></section></div></div>`;
  $('.temas', raiz).onclick = (e) => { const b = e.target.closest('button'); if (!b) return; raiz.querySelectorAll('.temas button').forEach((q) => q.setAttribute('aria-checked', q === b)); guardarPrefs({ theme: b.dataset.t }); };
  raiz.querySelectorAll('[data-k]').forEach((i) => { i.onchange = () => guardarPrefs({ [i.dataset.k]: i.checked }); });
  $('.senha', raiz).onclick = () => {
    const f = el(`<form class="pilha"><input hidden autocomplete="username" value="${esc(u.username)}">${campo('Senha atual', 'old', 'type="password" autocomplete="current-password"')}${campo('Senha nova', 'new', 'type="password" autocomplete="new-password" minlength="6"')}<p class="erro" role="alert"></p><button class="bt forte">Trocar senha</button></form>`), x = folha({ titulo: 'Trocar minha senha', corpo: f });
    f.onsubmit = (e) => { e.preventDefault(); enviarForm(f, async () => { await api('POST', '/api/me/password', { old: f.old.value, new: f.new.value }); x.fechar(); aviso('Senha trocada. Os outros aparelhos vão pedir a senha nova.'); }); };
  };
  $('.sair', raiz).onclick = async () => { try { await api('POST', '/api/logout'); } catch { /* sai mesmo assim */ } location.hash = '#/mesa'; location.reload(); };
}

const visto = (t) => { if (!t) return 'Nunca entrou'; const d = Math.floor((Date.now() / 1000 - t) / 86400); return d < 1 ? 'Usou hoje' : d === 1 ? 'Usou ontem' : `Usou há ${d} dias`; };
const senhaBoa = () => [...crypto.getRandomValues(new Uint8Array(10))].map((x) => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join('');

export async function telaContas(raiz) {
  raiz.innerHTML = `<header class="barra vidro"><a class="redondo" href="#/ajustes" aria-label="Voltar para os ajustes">${ic('volta')}</a><h1>Contas</h1><button type="button" class="redondo nova" aria-label="Criar conta">${ic('mais')}</button></header><div class="rolo"><div class="coluna"><section class="grupo lista"></section><p class="dica livre"></p></div></div>`;
  const lista = $('.lista', raiz);
  async function ver() {
    let r; try { r = await api('GET', '/api/admin/users'); } catch (e) { lista.innerHTML = `<p class="dica">${esc(e.message)}</p>`; return; }
    lista.replaceChildren(...r.users.map((u) => { const l = el(`<button type="button" class="linha pessoa ${u.active ? '' : 'parada'}"><i class="letra">${esc(u.username[0].toUpperCase())}</i><span><b>${esc(u.username)}</b><small>${[u.is_admin ? 'Administrador' : '', u.active ? visto(u.last_seen) : 'Desativada', `${u.photos} ${u.photos === 1 ? 'foto' : 'fotos'}, ${u.videos} ${u.videos === 1 ? 'vídeo' : 'vídeos'}`, textoUso(u)].filter(Boolean).map((s) => s.replaceAll(' ', '\u00a0')).join(' · ')}</small>${u.quota ? barraUso(u) : ''}</span>${ic('dir')}</button>`); l.onclick = () => editar(u); return l; }));
    $('.livre', raiz).textContent = `Espaço livre no servidor: ${tamanho(r.disk.free)}. Você vê quanto cada pessoa ocupa, nunca as fotos dela.`;
  }
  const limite = (gb) => `<label class="campo"><span>Limite de espaço, em GB (0 = sem limite)</span><input name="gb" type="number" min="0" max="100000" step="any" inputmode="decimal" required value="${gb}"></label>`;
  $('.nova', raiz).onclick = () => {
    const f = el(`<form class="pilha">${campo('Usuário', 'username', 'autocomplete="off" maxlength="32"')}<label class="campo"><span>Senha</span><span class="junto"><input name="password" autocomplete="off" autocapitalize="none" spellcheck="false" required minlength="6"><button type="button" class="bt leve sorteia">Sortear</button></span></label>${limite(10)}
      <label class="chave"><span>Administrador<small>Também cria e apaga contas</small></span><input type="checkbox" role="switch" name="adm"></label><p class="erro" role="alert"></p><button class="bt forte">Criar conta</button></form>`), x = folha({ titulo: 'Nova conta', corpo: f });
    $('.sorteia', f).onclick = () => { f.password.value = senhaBoa(); };
    f.onsubmit = (e) => { e.preventDefault(); enviarForm(f, async () => { const s = f.password.value, u = await api('POST', '/api/admin/users', { username: f.username.value, password: s, quota_gb: +f.gb.value, is_admin: f.adm.checked }); x.fechar(); ver(); aviso(`Conta ${u.username} criada. Senha: ${s}`, 'Copiar', () => navigator.clipboard?.writeText(`${location.origin}\nUsuário: ${u.username}\nSenha: ${s}`), 20000); }); };
  };
  function editar(u) {
    const eu = u.id === S.user.id, gb = Math.round((u.quota / 1073741824) * 100) / 100;
    const f = el(`<div class="pilha"><form class="pilha lim">${limite(gb)}<p class="erro" role="alert"></p><button class="bt">Salvar limite</button></form>
      ${eu ? '' : `<form class="pilha sen"><label class="campo"><span>Senha nova</span><span class="junto"><input name="password" autocomplete="off" autocapitalize="none" spellcheck="false" required minlength="6"><button type="button" class="bt leve sorteia">Sortear</button></span></label><p class="erro" role="alert"></p><button class="bt">Trocar senha</button></form>
      <label class="chave"><span>Conta ativa<small>Desativada não entra, mas as fotos ficam</small></span><input type="checkbox" role="switch" name="ativa" ${u.active ? 'checked' : ''}></label>
      <label class="chave"><span>Administrador<small>Também cria e apaga contas</small></span><input type="checkbox" role="switch" name="adm" ${u.is_admin ? 'checked' : ''}></label><button type="button" class="bt perigo apagar">Apagar conta e fotos</button>`}</div>`);
    const x = folha({ titulo: u.username, corpo: f }), muda = (d) => api('PATCH', '/api/admin/users/' + u.id, d).then((r) => { ver(); if (eu) S.user.quota = r.quota; return r; });
    const lim = $('.lim', f), sen = $('.sen', f);
    lim.onsubmit = (e) => { e.preventDefault(); enviarForm(lim, async () => { await muda({ quota_gb: +lim.gb.value }); aviso('Limite salvo.'); x.fechar(); }); };
    if (eu) return;
    $('.sorteia', f).onclick = () => { sen.password.value = senhaBoa(); };
    sen.onsubmit = (e) => { e.preventDefault(); enviarForm(sen, async () => { const s = sen.password.value; await muda({ password: s }); x.fechar(); aviso(`Senha nova de ${u.username}: ${s}`, 'Copiar', () => navigator.clipboard?.writeText(s), 20000); }); };
    for (const [n, k] of [['ativa', 'active'], ['adm', 'is_admin']]) $(`[name=${n}]`, f).onchange = async (e) => { try { await muda({ [k]: e.target.checked }); } catch (q) { e.target.checked = !e.target.checked; aviso(q.message); } };
    $('.apagar', f).onclick = async () => {
      await x.fechar();
      if (!await confirma({ titulo: `Apagar ${u.username}?`, texto: `Somem a conta, ${u.photos} fotos e ${u.videos} vídeos. Não tem como desfazer.`, acao: 'Apagar tudo', digitar: u.username })) return;
      try { await api('DELETE', '/api/admin/users/' + u.id, { confirm: u.username }); aviso(`Conta ${u.username} apagada.`); ver(); } catch (e) { aviso(e.message); }
    };
  }
  await ver();
}
