"""Uso de verdade no navegador, com camera e microfone de mentira. Uso: python testes/test_tela.py [pasta-das-fotos-de-tela]
Precisa de: pip install playwright (com chromium) e ffmpeg. WM_CANAL=chrome usa o Chrome instalado (grava mp4).
WM_SO=mesa prova so os dois andares da mesa e as favoritas, WM_SO=segurar so a selecao na galeria, WM_SO=leva4 so as oito cameras da versao 9 (um minuto; o completo leva uns quinze)."""
import json
import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

AQUI = Path(__file__).resolve().parent.parent
SAIDA = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(tempfile.mkdtemp())
SAIDA.mkdir(parents=True, exist_ok=True)
D = Path(tempfile.mkdtemp())
CENA = os.environ.get("WM_CENA")
video = D / "cam.mjpeg"
fonte = ["-loop", "1", "-i", CENA] if CENA else ["-f", "lavfi", "-i", "testsrc2=s=1500x960:r=30"]
subprocess.run(["ffmpeg", "-v", "error", "-y", *fonte, "-vf", "crop=1280:960:x='100+80*sin(t)':y=0", "-t", "4", "-r", "30", "-pix_fmt", "yuvj420p", "-c:v", "mjpeg", "-q:v", "4", str(video)], check=True)
PORTA = 8793
U = "http://127.0.0.1:%d" % PORTA
OK = FALHA = 0
CAMS = ["solara", "nocta", "festa", "instanta", "ciberlux", "fitacam", "bobina", "pixelito", "lambe", "lunar", "ferrotipo", "fecula", "disquete", "cassete", "estudio",
        "cartucho", "astigmatica", "cordel", "datilografa",
        "cupom", "lata", "flip", "radio", "duas", "mateira", "telona", "azulejo", "itinerario", "automato",
        "espiral", "redonda", "tintas", "destaca", "miuda", "trocada", "fitinha", "monoculo"]
N = len(CAMS)


def ver(nome, cond, extra=""):
    global OK, FALHA
    if cond:
        OK += 1
    else:
        FALHA += 1
        print("FALHA:", nome, extra)


def sobe():
    p = subprocess.Popen([sys.executable, str(AQUI / "servidor/app.py")], env=dict(os.environ, WM_DATA=str(D / "dados"), PORT=str(PORTA)), stdout=subprocess.DEVNULL, stderr=open(D / "sv.log", "a"))
    for _ in range(60):
        time.sleep(0.1)
        try:
            import urllib.request
            urllib.request.urlopen(U + "/healthz", timeout=1)
            return p
        except OSError:
            pass
    raise SystemExit("servidor nao subiu")


sv = sobe()
erros = []
ARGS = ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--use-file-for-fake-video-capture=%s" % video, "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"]


def pagina(b, w=412, h=820, toque=True, **k):
    cx = b.new_context(viewport={"width": w, "height": h}, has_touch=toque, is_mobile=toque, locale="pt-BR", accept_downloads=True, **k)
    pg = cx.new_page()
    pg.on("pageerror", lambda e: erros.append(str(e)))
    pg.on("console", lambda m: erros.append(m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
    return pg


def ir(pg, h):
    pg.evaluate("h=>{location.hash=h}", h)


def camera_pronta(pg, cid):
    try:
        _pronta(pg, cid)
    except Exception:
        pg.screenshot(path=SAIDA / "erro.png")
        print("ESTADO", pg.url, pg.evaluate("[document.querySelector('#veu').style.cssText,document.querySelector('#camera').hidden,document.querySelector('#camera').dataset.camera,document.visibilityState]"), erros[-3:])
        raise


def _pronta(pg, cid):
    pg.wait_for_function("c=>{const r=document.querySelector('#camera');return !r.hidden&&r.dataset.camera===c&&+getComputedStyle(document.querySelector('#veu')).opacity<.02}", arg=cid, timeout=30000)


def itens(pg, q=""):
    return pg.evaluate("q=>fetch('/api/media'+q).then(r=>r.json()).then(r=>r.items)", q)


def espera_itens(pg, n, q="", t=40):
    fim = time.time() + t
    while time.time() < fim:
        i = itens(pg, q)
        if len(i) >= n and all(x["state"] == "pronto" for x in i):
            return i
        pg.wait_for_timeout(300)
    return itens(pg, q)


def vaza(pg):   # nada passa da largura, e botoes visiveis nao se sobrepoem
    return pg.evaluate("""()=>{const r=[],W=innerWidth,H=innerHeight;const v=[...document.querySelectorAll('#camera .b,#camera .modo,#camera .disparo')].filter(e=>e.offsetParent!==null&&getComputedStyle(e).opacity>.1);
      const b=v.map(e=>[e.className,e.getBoundingClientRect()]);for(const [n,q] of b){if(q.left<-1||q.right>W+1||q.top<-1||q.bottom>H+1)r.push(n+' fora');if(Math.min(q.width,q.height)<44)r.push(n+' pequeno '+q.width+'x'+q.height)}
      for(let i=0;i<b.length;i++)for(let j=i+1;j<b.length;j++){const a=b[i][1],c=b[j][1];if(a.left<c.right-1&&c.left<a.right-1&&a.top<c.bottom-1&&c.top<a.bottom-1)r.push(b[i][0]+' x '+b[j][0])}
      const g=document.querySelector('#camera').classList.contains('grande');if(!g){const q=document.querySelector('#camera .visor').getBoundingClientRect();for(const [n,a] of b)if(a.left<q.right-1&&q.left<a.right-1&&a.top<q.bottom-1&&q.top<a.bottom-1)r.push(n+' sobre o visor')}return r}""")


FANT = [c for c in CAMS if c in ("espiral", "astigmatica", "cordel", "datilografa", "cartucho", "cupom", "azulejo", "itinerario", "automato")]; REAIS = [c for c in CAMS if c not in FANT]
# a = os dois andares (0 prateleira, 1 mesa): vis = cameras a vista, da esquerda para a direita; c = a do centro; x = quanto ela esta fora do centro. centro/x/vis = as do andar em uso
MESA = """()=>{const W=innerWidth,$=s=>document.querySelector(s),R=e=>e.getBoundingClientRect(),a=[0,1].map(a=>{const v=[...document.querySelectorAll('.cam[data-a="'+a+'"]')].filter(e=>e.style.visibility!=='hidden'&&e.style.transform),X=e=>parseFloat(e.style.transform.split('(')[1]);
    const c=v.find(e=>e.tabIndex===0),p=$('.plaquinha[data-a="'+a+'"]');return {vis:v.filter(e=>R(e).right>3&&R(e).left<W-3).sort((x,y)=>X(x)-X(y)).map(e=>+e.dataset.i),c:c?+c.dataset.i:-1,x:c?X(c):0,placa:p.hidden?'':p.textContent,minha:p.classList.contains('minha'),uso:p.getAttribute('aria-pressed')==='true',vago:!$('.vago[data-a="'+a+'"]').hidden}});
  const f=$('.fav'),p=[...document.querySelectorAll('.pontos i')],foco=+$('#mesa').dataset.foco;
  return {a,foco,centro:a[foco].c,x:a[foco].x,vis:a[foco].vis,nome:$('.ficha h2').textContent,cheio:f.getAttribute('aria-pressed')==='true',ponto:p.findIndex(x=>x.classList.contains('on')),pontos:p.length,
    favo:p.filter(x=>x.classList.contains('favo')).length,seletor:!$('.quais').hidden,so:$('.quais').classList.contains('so'),rotulo:f.getAttribute('aria-label')}}"""
FAVS = "fetch('/api/state').then(r=>r.json()).then(r=>r.user.prefs.favorites||[])"
PREF = "f=>{const h={'X-WM':'1','Content-Type':'application/json'};return fetch('/api/me/prefs',{method:'PATCH',headers:h,body:JSON.stringify({favorites:f})}).then(r=>r.status)}"


def anda(q, n, andar=None):
    """n colunas pelo teclado, a partir da camera do centro do andar pedido (ou do que esta em uso)."""
    q.focus(".cam.centro")
    if andar is not None:
        q.keyboard.press("ArrowDown" if andar else "ArrowUp")
    for _ in range(abs(n)):
        q.keyboard.press("ArrowRight" if n > 0 else "ArrowLeft")
    q.wait_for_timeout(900)


def volta_da_camera(q):
    ir(q, "#/mesa"); q.wait_for_function("+getComputedStyle(document.querySelector('#veu')).opacity<.02&&!document.querySelector('#mesa').hidden"); q.wait_for_timeout(300)


def andares(b, est):
    """A prateleira (fantasia) e a mesa (reais) andam juntas, dao a volta, e qualquer camera abre num toque."""
    i = CAMS.index; q = pagina(b, storage_state=est); q.goto(U); q.wait_for_selector(".ficha h2"); q.wait_for_timeout(700); c = q.context.new_cdp_session(q)
    T = lambda t, x=0, y=0: c.send("Input.dispatchTouchEvent", {"type": "touch" + t, "touchPoints": [] if t == "End" else [{"x": x, "y": y}]})

    def puxa(x0, x1, y, n=8, dt=12, espera=900):
        T("Start", x0, y)
        for k in range(1, n + 1):
            T("Move", x0 + (x1 - x0) * k / n, y); q.wait_for_timeout(dt)
        T("End"); q.wait_for_timeout(espera)
    onde = lambda sel: q.evaluate("s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left,r.top,r.width,r.height]}", sel)
    e = q.evaluate(MESA)
    ver("fantasia na prateleira, reais na mesa, nenhuma de fora", q.evaluate("()=>[0,1].map(a=>[...document.querySelectorAll('.cam[data-a=\"'+a+'\"]')].map(e=>+e.dataset.i))") == [[i(x) for x in FANT], [i(x) for x in REAIS]] and len(FANT) == 9)
    ver("abre na primeira de cada andar, com a ficha na mesa", e["foco"] == 1 and [CAMS[x["c"]] for x in e["a"]] == [FANT[0], REAIS[0]] and e["nome"] == "Solara 35" and e["a"][0]["placa"] == "Cartucho 16", e)
    ver("a prateleira fica acima da mesa", onde('.cam[data-a="0"][tabindex="0"] svg')[1] + onde('.cam[data-a="0"][tabindex="0"] svg')[3] < onde('.cam[data-a="1"][tabindex="0"] svg')[1] + 60 and q.evaluate("()=>[...document.querySelectorAll('.rotulo')].map(e=>e.textContent+(e.getBoundingClientRect().top<innerHeight*.35))") == ["Fantasiatrue", "Reaisfalse"])
    ver("dos dois lados ja tem camera, nos dois andares", [[CAMS[k] for k in x["vis"]] for x in e["a"]] == [[FANT[-1], FANT[0], FANT[1]], [REAIS[-1], REAIS[0], REAIS[1]]], e)
    # o dedo na prateleira leva os dois juntos
    ya, yb = 290, 560; T("Start", 330, ya); jun = []
    for k in range(1, 13):
        T("Move", 330 - 9 - k * 7, ya); q.wait_for_timeout(16); d = q.evaluate(MESA); jun.append(abs(d["a"][0]["x"] - d["a"][1]["x"]))
    ver("os dois andares andam juntos com o dedo", max(jun) < .6 and abs(d["a"][0]["x"]) > 50, (max(jun), d["a"][0]["x"]))
    ver("puxar a prateleira passa a ficha para ela", d["foco"] == 0 and d["nome"] == d["a"][0]["placa"] and d["a"][0]["uso"] and not d["a"][1]["uso"] and d["pontos"] == 9, d)
    T("End"); q.wait_for_timeout(900); d = q.evaluate(MESA); ver("param cada um numa camera", abs(d["a"][0]["x"]) < .6 and abs(d["a"][1]["x"]) < .6 and d["a"][0]["placa"] != "" and d["a"][1]["placa"] == "Nocta M", d)
    q.screenshot(path=SAIDA / "74-prateleira-em-uso.png")
    # encostar o dedo sem puxar nao mexe em nada
    xs = "()=>[...document.querySelectorAll('.cam')].filter(e=>e.style.visibility!=='hidden').map(e=>e.dataset.i+e.style.transform)+document.querySelector('.maos').style.transform"
    a1 = q.evaluate(xs); T("Start", 60, 770); a2 = q.evaluate(xs); T("End"); q.wait_for_timeout(500); ver("encostar o dedo nao faz nada pular", a1 == a2 == q.evaluate(xs) and "camera" not in q.url)
    # muitos embalos: nunca acaba, nunca falta camera, a madeira nao pula
    q.evaluate("()=>{window.__s=[];const f=()=>{const e=document.querySelector('.prateleira .veios');window.__s.push(parseFloat(e.style.transform.split('(')[1]));window.__r=requestAnimationFrame(f)};f()}"); cheio = True; nomes = set()
    for k in range(26):
        puxa(340, 60, yb if k % 2 else ya, 4, 8, 260); d = q.evaluate(MESA); nomes |= {d["a"][0]["placa"], d["a"][1]["placa"]}; cheio &= all(len(x["vis"]) >= 2 for x in d["a"])
    q.wait_for_timeout(900); s = q.evaluate("()=>{cancelAnimationFrame(window.__r);return window.__s}"); pulo = max(abs((y - x + 360) % 720 - 360) for x, y in zip(s, s[1:]))
    ver("da a volta sem fim e sem buraco nos dois andares", cheio and len(nomes) > 20, len(nomes)); ver("a madeira nao pula", pulo < 200, pulo)
    ver("parado, o apoio da prateleira fica entre duas cameras", q.evaluate("()=>{const m=[...document.querySelectorAll('.maos i')].map(e=>{const r=e.getBoundingClientRect();return (r.left+r.right)/2-innerWidth/2}),p=parseFloat(getComputedStyle(document.querySelector('#mesa')).getPropertyValue('--passo'));return Math.min(...m.map(x=>Math.abs(Math.abs(x)-p/2)))}") < 1)
    # contas da volta
    q.evaluate("sessionStorage.removeItem('wm-mesa')"); q.reload(); q.wait_for_selector(".ficha h2"); q.wait_for_timeout(600)
    anda(q, -1); d = q.evaluate(MESA); ver("antes da primeira vem a ultima", [CAMS[x["c"]] for x in d["a"]] == [FANT[-1], REAIS[-1]] and d["nome"] == "Monóculo", d)
    anda(q, 1 + len(REAIS)); d = q.evaluate(MESA); ver("uma volta inteira na mesa chega na primeira", [CAMS[x["c"]] for x in d["a"]] == [FANT[len(REAIS) % 9], REAIS[0]] and d["ponto"] == 0, d)
    ver("o foco do teclado fica na camera do centro", q.evaluate("document.activeElement===document.querySelector('.cam.centro')"))
    q.keyboard.press("ArrowUp"); q.wait_for_timeout(300); d = q.evaluate(MESA); ver("seta para cima vai para a prateleira", d["foco"] == 0 and q.evaluate("document.activeElement===document.querySelector('.cam.centro[data-a=\"0\"]')"), d)
    # a etiqueta so le; a camera abre
    q.tap('.plaquinha[data-a="1"]'); q.wait_for_timeout(400); d = q.evaluate(MESA); ver("tocar na etiqueta mostra a ficha sem abrir", d["foco"] == 1 and d["nome"] == "Solara 35" and "camera" not in q.url, d)
    al = q.evaluate("()=>[...document.querySelectorAll('.plaquinha')].map(e=>{const r=e.getBoundingClientRect(),p=getComputedStyle(e,'::before');return r.height-parseFloat(p.top)*2})"); ver("etiqueta tem area de toque de sobra", min(al) >= 44, al)
    for andar, lado in ((0, 1), (1, -1), (0, -1), (0, 0), (1, 0)):
        d = q.evaluate(MESA); v = d["a"][andar]["vis"]; alvo = v[v.index(d["a"][andar]["c"]) + lado]; r = onde('.cam[data-i="%d"] svg' % alvo)
        q.touchscreen.tap(min(405, max(7, r[0] + r[2] / 2)), r[1] + r[3] * .72); camera_pronta(q, CAMS[alvo]); volta_da_camera(q); d = q.evaluate(MESA)
        ver("um toque abre a %s da %s, e ao voltar ela esta no centro" % (("do centro", "da direita", "da esquerda")[lado], ("prateleira", "mesa")[andar]), d["foco"] == andar and d["centro"] == alvo and abs(d["x"]) < 1 and abs(d["a"][1 - andar]["x"]) < 1, (CAMS[alvo], d))
    # tocar com a mesa correndo so para ela
    puxa(350, 60, yb, 4, 8, 60); q.touchscreen.tap(206, yb); q.wait_for_timeout(800); d = q.evaluate(MESA); ver("tocar com a mesa correndo so para ela", "camera" not in q.url and abs(d["x"]) < 1, d)
    q.reload(); q.wait_for_selector(".ficha h2"); q.wait_for_timeout(600); e = q.evaluate(MESA); ver("recarregar volta para as mesmas cameras", [x["c"] for x in e["a"]] == [x["c"] for x in d["a"]] and e["foco"] == d["foco"], (d, e))
    q.evaluate("sessionStorage.setItem('wm-mesa','nocta')"); q.reload(); q.wait_for_selector(".ficha h2"); q.wait_for_timeout(500); ver("lembranca da versao antiga nao atrapalha", q.evaluate(MESA)["nome"] == "Solara 35")
    # reduzir movimento
    q.emulate_media(reduced_motion="reduce"); q.focus(".cam.centro"); q.keyboard.press("ArrowRight"); q.wait_for_timeout(60); d = q.evaluate(MESA); ver("com reduzir movimento, troca na hora", d["nome"] == "Nocta M" and abs(d["x"]) < .5 and abs(d["a"][0]["x"]) < .5, d)
    # virar o aparelho nao troca as cameras do centro
    q.set_viewport_size({"width": 820, "height": 375}); q.wait_for_timeout(500); e = q.evaluate(MESA); ver("virar o aparelho mantem as cameras do centro", [x["c"] for x in e["a"]] == [x["c"] for x in d["a"]] and all(abs(x["x"]) < 1 for x in e["a"]), (d, e))
    q.context.close()


def favoritas(b, est):
    """O coracao marca a camera da ficha, as marcadas vao para o comeco do andar delas e o seletor deixa so elas."""
    i = CAMS.index; nR, nF = len(REAIS), len(FANT)
    q = pagina(b, storage_state=est); q.goto(U); q.wait_for_selector(".ficha h2"); q.wait_for_timeout(600)
    e = q.evaluate(MESA)
    ver("sem favoritas: ordem normal, coracao vazio, sem seletor", e["centro"] == 0 and not e["cheio"] and not e["seletor"] and e["pontos"] == nR and e["favo"] == 0, e)
    anda(q, FANT.index("cordel"), 0); a = q.evaluate(MESA); ver("na prateleira o coracao fala da camera dela", a["nome"] == "Cordel" and "Cordel" in a["rotulo"], a)
    q.evaluate("document.querySelector('.fav').click()"); d = q.evaluate(MESA)      # sem espera: a resposta tem de ser na hora
    ver("marcar enche o coracao na hora", d["cheio"] and d["seletor"] and "Tirar a Cordel" in d["rotulo"] and d["a"][0]["minha"], d)
    ver("marcar nao tira a camera do centro, ela vira a primeira do andar", a["nome"] == d["nome"] and abs(a["x"] - d["x"]) < 2 and d["ponto"] == 0 and d["favo"] == 1, (a, d))
    ver("as vizinhas sao a primeira e a ultima da prateleira", d["vis"] == [i(FANT[-1]), i("cordel"), i(FANT[0])], d)
    ver("a mesa nao se mexe", d["a"][1]["c"] == a["a"][1]["c"] and d["a"][1]["vis"] == a["a"][1]["vis"], (a, d))
    ver("explica na primeira vez", "começo da prateleira" in q.inner_text("#avisos"))
    q.wait_for_timeout(900); q.screenshot(path=SAIDA / "70-favorita.png")
    ver("fica na conta", q.evaluate(FAVS) == ["cordel"])
    q.keyboard.press("ArrowDown"); n = REAIS.index("cassete") - q.evaluate(MESA)["ponto"]; anda(q, n, 1); q.tap(".fav"); q.wait_for_timeout(700); d = q.evaluate(MESA)
    ver("a da mesa vai para o comeco da mesa", CAMS[d["centro"]] == "cassete" and d["ponto"] == 0 and d["favo"] == 1 and d["vis"] == [i(REAIS[-1]), i("cassete"), 0], d)
    anda(q, 2); q.tap(".fav"); q.wait_for_timeout(700); d = q.evaluate(MESA)
    ver("a segunda vai para depois da primeira", d["nome"] == "Nocta M" and d["ponto"] == 1 and d["vis"] == [i("cassete"), i("nocta"), 0] and q.evaluate(FAVS) == ["cordel", "cassete", "nocta"], d)
    # no meio de um embalo vale a que esta escrita
    q.focus(".cam.centro"); [q.keyboard.press("ArrowRight") for _ in range(9)]; q.wait_for_timeout(200)
    r = q.evaluate("()=>{const n=document.querySelector('.ficha h2').textContent;const f=document.querySelector('.fav');const t=f.getAttribute('aria-pressed');f.click();return [n,document.querySelector('.ficha h2').textContent,t,f.getAttribute('aria-pressed')]}")
    ver("tocar no coracao com a mesa andando marca a que esta escrita", r[0] == r[1] and r[2] != r[3], r)
    q.wait_for_timeout(800); d = q.evaluate(MESA); ver("e a mesa para nela", d["nome"] == r[0] and abs(d["x"]) < 1, d)
    est2 = q.context.storage_state(); q.context.close()
    # outro dia: abre com as favoritas na frente
    q = pagina(b, storage_state=est2); q.goto(U); q.wait_for_selector(".ficha h2"); q.wait_for_timeout(600); d = q.evaluate(MESA)
    todas = q.evaluate(FAVS); antes = [c for c in todas if c in REAIS]; k = len(antes)
    ver("ao abrir de novo a primeira favorita de cada andar esta na frente", k == 3 and d["ponto"] == 0 and CAMS[d["centro"]] == antes[0] and CAMS[d["a"][0]["c"]] == "cordel", (d, todas))
    for tema in ("branco", "preto", "macadamia"):
        ir(q, "#/ajustes"); q.wait_for_selector(".temas"); q.click("[data-t=%s]" % tema); ir(q, "#/mesa"); q.wait_for_timeout(900); q.screenshot(path=SAIDA / ("73-%s.png" % tema))
    # so as favoritas: param nas pontas, e a prateleira com uma so espera nela
    q.tap(".quais [data-q=fav]"); q.wait_for_timeout(500); d = q.evaluate(MESA)
    ver("Favoritas deixa so elas, cada uma no seu andar", d["so"] and d["pontos"] == k and d["favo"] == 0 and d["a"][0]["vis"] == [i("cordel")] and d["a"][1]["vis"] == [i(x) for x in antes[:2]], d)
    anda(q, 12); d = q.evaluate(MESA); ver("a mesa termina na ultima favorita", CAMS[d["centro"]] == antes[-1] and d["ponto"] == k - 1 and d["a"][0]["vis"] == [i("cordel")] and abs(d["a"][0]["x"]) < 1, (d, antes))
    ver("nada depois da ultima", q.evaluate("()=>[...document.querySelectorAll('.enfeite')].filter(e=>e.style.visibility!=='hidden').length") <= k - 1)
    q.screenshot(path=SAIDA / "71-so-favoritas.png")
    q.touchscreen.tap(206, 540); camera_pronta(q, antes[-1]); ver("tocar abre a camera certa", True)
    volta_da_camera(q); d = q.evaluate(MESA); ver("ao voltar da camera a mesa esta igual", d["so"] and CAMS[d["centro"]] == antes[-1], d)
    # a unica da prateleira sai: o andar fica vazio e diz isso
    q.tap('.plaquinha[data-a="0"]'); q.wait_for_timeout(300); q.tap(".fav"); q.wait_for_timeout(700); d = q.evaluate(MESA)
    ver("andar sem favorita avisa e a ficha vai para o outro", d["a"][0]["vago"] and d["a"][0]["vis"] == [] and d["a"][0]["placa"] == "" and d["foco"] == 1 and CAMS[d["centro"]] in antes and not d["a"][1]["vago"], d)
    q.screenshot(path=SAIDA / "75-andar-vazio.png"); q.click("#avisos button"); q.wait_for_timeout(700); d = q.evaluate(MESA)
    ver("Desfazer traz ela de volta para a prateleira", d["foco"] == 0 and CAMS[d["centro"]] == "cordel" and not d["a"][0]["vago"] and q.evaluate(FAVS) == todas, (d, q.evaluate(FAVS)))
    anda(q, 1 - k, 1); anda(q, 1); nome = q.evaluate(MESA)["nome"]
    q.tap(".fav"); q.wait_for_timeout(700); d = q.evaluate(MESA)
    ver("tirar dentro de Favoritas some com ela e mostra a vizinha", d["pontos"] == k - 1 and d["ponto"] == min(1, k - 2) and d["nome"] != nome and nome + " saiu" in q.inner_text("#avisos"), d)
    q.click("#avisos button"); q.wait_for_timeout(700); d = q.evaluate(MESA)
    ver("Desfazer devolve no mesmo lugar", d["nome"] == nome and d["ponto"] == 1 and q.evaluate(FAVS) == todas, (d, q.evaluate(FAVS)))
    q.tap(".quais [data-q=todas]"); q.wait_for_timeout(600); d = q.evaluate(MESA)
    ver("Todas traz as outras sem sair da camera", d["nome"] == nome and d["pontos"] == nR and d["favo"] == k and len(d["a"][0]["vis"]) == 3, d)
    # sair correndo para outra tela, e sem conexao
    anda(q, 6); alvo = CAMS[q.evaluate(MESA)["centro"]]
    q.evaluate("()=>{document.querySelector('.fav').click();location.hash='#/ajustes'}"); q.wait_for_selector(".temas"); ir(q, "#/mesa"); q.wait_for_timeout(900)
    ver("marcar e sair na mesma hora nao perde", q.evaluate(MESA)["cheio"] and alvo in q.evaluate(FAVS), (alvo, q.evaluate(FAVS)))
    anda(q, 5); alvo = CAMS[q.evaluate(MESA)["centro"]]
    q.context.set_offline(True); q.tap(".fav"); q.wait_for_timeout(900); q.context.set_offline(False); q.wait_for_timeout(900)
    ver("marcada sem conexao vai para a conta quando a conexao volta", alvo in q.evaluate(FAVS), (alvo, q.evaluate(FAVS)))
    # a pilula de envio nao cobre o seletor
    s = q.evaluate("()=>{dispatchEvent(new CustomEvent('wm-fila',{detail:2}));const a=document.querySelector('#envios span').getBoundingClientRect(),c=document.querySelector('.quais').getBoundingClientRect();dispatchEvent(new CustomEvent('wm-fila',{detail:0}));return [a.top,c.bottom]}")
    ver("a pilula de envio fica abaixo do seletor", s[0] >= s[1], s)
    # outra conta neste mesmo navegador
    q.evaluate("()=>{const h={'X-WM':'1','Content-Type':'application/json'};return fetch('/api/admin/users',{method:'POST',headers:h,body:JSON.stringify({username:'bia',password:'segredo2'})}).then(r=>r.status)}")
    q.tap(".quais [data-q=fav]"); q.wait_for_timeout(400); ir(q, "#/ajustes"); q.wait_for_selector("#ajustes .sair"); q.click("#ajustes .sair"); q.wait_for_selector("#entrar form")
    q.fill("#username", "bia"); q.fill("#password", "segredo2"); q.click("#entrar .forte"); q.wait_for_selector(".ficha h2"); q.wait_for_timeout(700); d = q.evaluate(MESA)
    ver("outra conta nao herda as favoritas", d["pontos"] == nR and d["favo"] == 0 and not d["seletor"] and not d["so"] and not d["cheio"], d)
    # a sessao cai sem recarregar a pagina: a mesa e a mesma, a ordem tem de ser a da conta nova
    anda(q, 4 - d["ponto"]); q.tap(".fav"); q.wait_for_timeout(700)
    q.evaluate("()=>{const h={'X-WM':'1','Content-Type':'application/json'};return fetch('/api/logout',{method:'POST',headers:h}).then(r=>r.status)}"); q.tap(".fav"); q.wait_for_selector("#entrar form")
    q.fill("#username", "igor"); q.fill("#password", "segredo1"); q.click("#entrar .forte"); q.wait_for_selector("#mesa:not([hidden])"); q.wait_for_timeout(900); d = q.evaluate(MESA); f = q.evaluate(FAVS)
    ver("trocar de conta sem recarregar usa a ordem da conta nova", d["favo"] == len([x for x in f if (x in FANT) == (d["foco"] == 0)]) and f[:4] == todas[:4], (d, f, todas))
    # tira todas: volta a ordem de sempre
    q.evaluate(PREF, ["nocta"]); q.reload(); q.wait_for_selector(".ficha h2"); q.wait_for_timeout(600); q.focus(".cam.centro"); q.keyboard.press("ArrowDown"); d = q.evaluate(MESA); anda(q, -d["ponto"], 1); d = q.evaluate(MESA); q.tap(".fav"); q.wait_for_timeout(700); e = q.evaluate(MESA)
    ver("tirar a ultima volta a ordem de sempre, no mesmo lugar", d["nome"] == e["nome"] == "Nocta M" and d["ponto"] == 0 and e["ponto"] == 1 and not e["seletor"] and e["vis"] == [0, 1, 2] and q.evaluate(FAVS) == [], (d, e))
    # tudo cabe em todas as telas, em todas as cameras dos dois andares, com e sem o seletor
    est = q.context.storage_state()
    for favs in (["telona", "radio", "automato"], []):
        q.evaluate(PREF, favs)
        for nome, w, h, t in (("bem-estreito", 320, 620, True), ("curto", 320, 568, True), ("estreito", 360, 640, True), ("celular", 412, 820, True), ("deitado", 820, 375, True), ("deitado-pequeno", 640, 340, True), ("pc", 1366, 768, False), ("tablet", 834, 1112, True), ("tela-grande", 1920, 1080, False)):
            z = pagina(b, w, h, t, storage_state=est); z.goto(U); z.wait_for_selector(".ficha h2"); z.wait_for_timeout(600); z.screenshot(path=SAIDA / ("72-%s%s.png" % (nome, "" if favs else "-sem")))
            z.emulate_media(reduced_motion="reduce"); z.focus(".cam.centro")
            r = z.evaluate("""async n=>{const o=[],W=innerWidth,H=innerHeight,$=s=>document.querySelector(s),R=e=>e.getBoundingClientRect(),bate=(a,c)=>a.left<c.right-2&&c.left<a.right-2&&a.top<c.bottom-2&&c.top<a.bottom-2;const f=R($('.fav')),tem=!$('.quais').hidden,q=tem?R($('.quais')):{left:0,right:0,top:0,bottom:0};
              const baixo=W>H&&H<=560,sai=(k,a)=>{if(a.left<0||a.right>W||a.top<0||a.bottom>H)o.push(k+' fora '+[a.left,a.top,a.right,a.bottom].map(Math.round))};
              for(const [k,a] of [['coracao',f],...(tem?[['seletor',q]]:[])]){sai(k,a);if(Math.min(a.width,a.height)<43.9)o.push(k+' pequeno')}
              for(const e of document.querySelectorAll('.topo h1,.topo a'))if(getComputedStyle(e).visibility!=='hidden'&&bate(R(e),q))o.push('seletor x topo');
              for(const e of document.querySelectorAll('.rotulo'))if(!baixo){const g=document.createRange();g.selectNodeContents(e);const a=R(g);sai('rotulo',a);for(const s of ['.quais','.topo h1','.prateleira','.seta.ant'])if($(s).offsetParent&&bate(a,R($(s))))o.push(e.textContent+' x '+s)}
              const tecla=k=>document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true})),dorme=t=>new Promise(r=>setTimeout(r,t)),cam=a=>$('.cam[data-a="'+a+'"][tabindex="0"] svg'),vistas=new Set();
              for(const a of [0,1]){tecla(a?'ArrowDown':'ArrowUp');for(let i=0;i<(a?n:9);i++){tecla('ArrowRight');await dorme(30);const nome=$('.ficha h2').textContent;vistas.add(nome);
                for(const s of ['h2','.epoca','.texto'])for(const e of document.querySelectorAll('.ficha '+s)){const g=document.createRange();g.selectNodeContents(e);for(const r of g.getClientRects())if(r.width){sai(nome+' '+s,r);if(bate(r,f))o.push(nome+' x coracao');if(r.top<R($('.tampo')).top)o.push(nome+' '+s+' em cima da mesa')}}
                for(const e of document.querySelectorAll('.pontos i')){const r=R(e);if(r.left<0||r.right>W||bate(r,f))o.push('pontos')}
                for(const e of document.querySelectorAll('.plaquinha')){if(getComputedStyle(e).opacity<.1)continue;const r=R(e);sai('etiqueta '+nome,r);for(const s of ['.fav','.ficha h2'])if(bate(r,R($(s)))&&!(s==='.ficha h2'&&r.bottom<=R($('.ficha h2')).top+3))o.push('etiqueta '+nome+' x '+s)}
                const c0=R(cam(0)),c1=R(cam(1)),p=R($('.prateleira')),t=R($('.tampo'));if(c0.top<-2)o.push('camera fora em cima '+Math.round(c0.top));if(Math.abs(c0.left+c0.width/2-W/2)>1||Math.abs(c1.left+c1.width/2-W/2)>1)o.push('fora do centro');
                if(tem&&bate(c0,q)&&c0.top<q.top-2)o.push('camera cobre o seletor');if(c1.bottom<t.top||c0.bottom<p.top)o.push('camera no ar')}}
              return [vistas.size,[...new Set(o)].slice(0,8)]}""", nR)
            ver("%s%s: tudo cabe e nada cobre nada" % (nome, "" if favs else " sem favoritas"), r == [N, []], r); z.context.close()
    q.evaluate(PREF, []); q.context.close()


def leva4(pg, c):
    """Espiral, irmas da Instanta, Destacavel, Trocada, Fitinha e Monoculo: cada uma faz o que promete."""
    r = pg.evaluate("""async()=>{const {Laboratorio,letreiro,papel,moldurinha}=await import('/js/filtros.js');const {paletasDe}=await import('/js/cameras.js');
      const cv=document.createElement('canvas'),L=new Laboratorio(cv),f=document.createElement('canvas');f.width=f.height=480;const x=f.getContext('2d'),r={};
      const tudo=()=>{const g=cv.getContext('webgl'),p=new Uint8Array(cv.width*cv.height*4);g.readPixels(0,0,cv.width,cv.height,g.RGBA,g.UNSIGNED_BYTE,p);return p},px=(X,Y)=>{const p=tudo(),k=((cv.height-1-Y)*cv.width+X)*4;return [p[k],p[k+1],p[k+2]]};
      const enche=(c)=>{x.fillStyle=c;x.fillRect(0,0,480,480)},rev=(o)=>L.revelar(f,480,480,{w:480,h:480,t:1,semente:.9,mix:.5,grain:0,...o});
      // espiral: quanto de tinta dentro do circulo; e a linha e UMA so (pinta a partir do centro e conta o que sobrou solto)
      const tinta=()=>{const p=tudo(),W=cv.width;let s=0,n=0;for(let j=0;j<W;j++)for(let i=0;i<W;i++){if(Math.hypot(i-W/2,j-W/2)>W*.47)continue;n++;if(p[(j*W+i)*4]<128)s++}return s/n};
      const E={camera:'espiral',w:960,h:960,grain:.55};enche('#fff');rev(E);const branco=tinta();enche('#000');rev(E);const preto=tinta();enche('#808080');rev(E);const meio=tinta();r.espiral=[branco,meio,preto];
      const p=tudo(),W=960,on=new Uint8Array(W*W);for(let i=0;i<W*W;i++)on[i]=p[i*4]<128?1:0;let total=on.reduce((a,b)=>a+b,0),ini=-1;for(let k=0;k<40&&ini<0;k++)for(let a=0;a<64&&ini<0;a++){const i=(Math.round(W/2+k*Math.sin(a*.1))*W+Math.round(W/2+k*Math.cos(a*.1)));if(on[i])ini=i}
      const fila=[ini];on[ini]=0;let ligados=0;while(fila.length){const q=fila.pop();ligados++;for(const d of [1,-1,W,-W,W+1,W-1,-W+1,-W-1]){const z=q+d;if(z>=0&&z<W*W&&on[z]){on[z]=0;fila.push(z)}}}r.linha=ligados/total;
      const voltas=()=>{const q=tudo();let n=0,a=0;for(let i=W/2;i<W;i++){const b=q[(W/2*W+i)*4]<128?1:0;if(b&&!a)n++;a=b}return n};rev({...E,grain:0});const v0=voltas();rev({...E,grain:1});r.voltas=[v0,voltas()];enche('#000');rev({...E,palette:1});r.noite=tinta();
      // redonda: canto e da cor da moldura mesmo com intensidade zero, e o meio nao
      enche('#3a7');r.redonda=[0,1].map(q=>{rev({camera:'redonda',mix:0,palette:q});return [px(3,3),px(240,240)]});rev({camera:'redonda',mix:0});const j=papel(cv,'',{cor:'#17171a',redonda:true}),jd=j.getContext('2d').getImageData(Math.round(480*.07)+6,Math.round(480*.07)+6,1,1).data;r.janela=[jd[0],jd[1],jd[2],j.width,j.height];
      // duas tintas: branco vira a cor, preto vira preto, e cor nenhuma escapa
      r.tintas=[0,1,2,3].map(q=>{enche('#fff');rev({camera:'tintas',palette:q});const a=px(240,240);enche('#000');rev({camera:'tintas',palette:q});return [a,px(240,240)]});enche('#1040ff');rev({camera:'tintas'});r.azulao=px(240,240);
      // destacavel: a borda de papel fica com intensidade zero; o meio e a cena
      enche('#2060a0');rev({camera:'destaca',mix:0});r.destaca=[px(4,240),px(240,4),px(240,240)];
      // trocada: cinza neutro sai esverdeado
      enche('#909090');rev({camera:'trocada',mix:1});r.trocada=px(240,240);
      // fitinha: letreiro so quando ligado; gravando muda
      const s=document.createElement('canvas');s.width=640;s.height=480;const foto=(o)=>{const t=letreiro(s,'fitinha',{data:true,quando:new Date(2026,11,25,9,5),bateria:.6,seg:2,...o});return [t,s.toDataURL()]};const a=foto({}),b=foto({gravando:true}),d=foto({bateria:.1}),e=foto({data:false});r.fitinha=[a[0],b[1]!==a[1],d[1]!==a[1],e[0]];
      // monoculo: slide no meio, parede da cor do plastico, e a parede apaga quando o slide e escuro
      r.mono=[0,1,2,3].map(q=>{enche('#fff');rev({camera:'monoculo',palette:q});return px(240,66)});const meioM=px(240,240);enche('#000');rev({camera:'monoculo'});r.monoEscuro=[px(240,66),meioM,px(240,240),px(2,2)];
      // miuda: cada moldura e uma; a legenda muda a imagem
      const q=document.createElement('canvas');q.width=300;q.height=400;r.miuda=[0,1,2,3].map(k=>moldurinha(q,'',paletasDe('miuda')[k]).toDataURL()).filter((u,i,l)=>l.indexOf(u)===i).length;r.legenda=moldurinha(q,'oi',paletasDe('miuda')[0]).toDataURL()!==moldurinha(q,'',paletasDe('miuda')[0]).toDataURL();return r}""")
    b, m, p = r["espiral"]
    ver("espiral: linha fina no claro, media no cinza, grossa no escuro", b < .12 < m - .15 and .3 < m < .7 and p > .8, r["espiral"])
    ver("espiral: e uma linha so, do centro ate a borda", r["linha"] > .995, r["linha"])
    ver("espiral: o ajuste muda as voltas, e a paleta Noite inverte", 32 <= r["voltas"][0] <= 36 and 80 <= r["voltas"][1] <= 88 and r["noite"] > .85, (r["voltas"], r["noite"]))
    ver("redonda: fora do circulo e a cor da moldura", r["redonda"][0][0] == [23, 23, 26] and r["redonda"][1][0] == [247, 243, 234] and r["redonda"][0][1][1] > 140, r["redonda"])
    ver("redonda: no papel tambem nao aparece canto da foto", max(r["janela"][:3]) < 40 and r["janela"][3:] == [548, 639], r["janela"])
    ver("duas tintas: so preto e a cor escolhida", all(sum(a) > 380 and max(z) < 60 for a, z in r["tintas"]) and len({tuple(a) for a, _ in r["tintas"]}) == 4 and r["azulao"][2] < r["azulao"][0], (r["tintas"], r["azulao"]))
    ver("destacavel: a borda de papel nao some com a intensidade", min(r["destaca"][0] + r["destaca"][1]) > 190 and r["destaca"][2][2] > r["destaca"][2][0] + 60, r["destaca"])
    ver("trocada: cinza vira verde-amarelado", r["trocada"][1] > r["trocada"][0] + 5 and r["trocada"][1] > r["trocada"][2] + 25, r["trocada"])
    ver("fitinha: letreiro, REC e bateria de verdade; desligado some", r["fitinha"] == [True, True, True, False], r["fitinha"])
    mo = r["mono"]
    ver("monoculo: a parede tem a cor do plastico e acende com o slide", mo[0][0] > mo[0][2] + 60 and mo[1][2] > mo[1][0] + 60 and mo[2][1] > mo[2][0] + 40 and min(mo[3][:2]) > mo[3][2] + 40 and sum(r["monoEscuro"][0]) < sum(mo[0]) * .5 and sum(r["monoEscuro"][1]) > 600 and max(r["monoEscuro"][3]) < 8, (mo, r["monoEscuro"]))
    ver("miuda: quatro molduras diferentes e legenda escrita", r["miuda"] == 4 and r["legenda"], (r["miuda"], r["legenda"]))

    # Destacavel com o dedo: acompanha, volta se puxar pouco, termina se puxar bastante
    apaga = "i=>fetch('/api/media/delete',{method:'POST',headers:{'X-WM':'1','Content-Type':'application/json'},body:JSON.stringify({ids:[i]})})"

    def dedo(t, x=0):
        c.send("Input.dispatchTouchEvent", {"type": "touch" + t, "touchPoints": [] if t == "End" else [{"x": x, "y": 300}]})

    def puxa(de, ate, n=12, dt=20):
        for i in range(1, n + 1):
            dedo("Move", de + (ate - de) * i / n); pg.wait_for_timeout(dt)
    FALTA = "()=>{const c=document.querySelector('.capa');return c?100-parseFloat(c.style.clipPath.split(' ')[1]):-1}"
    ir(pg, "#/camera/destaca"); camera_pronta(pg, "destaca"); pg.wait_for_timeout(400); n0 = len(itens(pg)); pg.click(".disparo"); pg.wait_for_selector(".descola"); pg.wait_for_timeout(200)
    larg = pg.evaluate("document.querySelector('.descola').clientWidth"); ver("destacavel: comeca coberta", pg.evaluate(FALTA) == 100 and larg > 200, larg)
    dedo("Start", 360); puxa(360, 300); pg.wait_for_timeout(150); q = pg.evaluate(FALTA)
    ver("destacavel: a dobra anda metade do dedo", abs(q - (100 - 60 / (2 * larg) * 100)) < 1.5, q)
    dedo("End"); pg.wait_for_timeout(900); ver("destacavel: puxar pouco volta", pg.evaluate(FALTA) > 99.5, pg.evaluate(FALTA))
    dedo("Start", 360); puxa(360, 120); pg.screenshot(path=SAIDA / "75-descola.png"); q = pg.evaluate(FALTA); dedo("End"); pg.wait_for_timeout(500); z = pg.evaluate(FALTA)
    ver("destacavel: puxar bastante termina sozinho", q < 70 and -1 <= z < 10, (q, z))
    pg.wait_for_selector(".descola", state="detached", timeout=4000); ver("destacavel: a foto foi guardada", len(espera_itens(pg, n0 + 1)) == n0 + 1)
    pg.click(".disparo"); pg.wait_for_selector(".descola"); pg.wait_for_timeout(200); pg.touchscreen.tap(200, 300); pg.wait_for_selector(".descola", state="detached", timeout=3000)
    ver("destacavel: um toque tambem descola", True)
    pg.click(".disparo"); pg.wait_for_selector(".descola"); pg.wait_for_selector(".descola", state="detached", timeout=9000); ver("destacavel: sem ninguem mexer, descola sozinha", True)
    pg.emulate_media(reduced_motion="reduce"); pg.click(".disparo"); pg.wait_for_selector(".descola"); pg.wait_for_timeout(200); pg.touchscreen.tap(200, 300); pg.wait_for_timeout(500)
    ver("destacavel: com movimento reduzido, so esmaece", pg.evaluate("()=>{const c=document.querySelector('.capa');return !!c&&+getComputedStyle(c).opacity<.05&&c.style.clipPath==='inset(0px 0% 0px 0px)'}")); pg.wait_for_selector(".descola", state="detached", timeout=4000); pg.emulate_media(reduced_motion="no-preference")
    f = espera_itens(pg, n0 + 4); ver("destacavel: as quatro foram guardadas", len(f) == n0 + 4, len(f))
    for i in f[:4]:
        pg.evaluate(apaga, i["id"])
    # as molduras com legenda e cor
    for cid, legenda in (("miuda", "meu gato"), ("redonda", "domingo"), ("tintas", "lagoa")):
        ir(pg, "#/camera/" + cid); camera_pronta(pg, cid); pg.click(".regular"); pg.wait_for_timeout(600); pg.fill(".folha .campo input", legenda); pg.locator(".paletas button").nth(1).click(); pg.wait_for_timeout(500)
        pg.screenshot(path=SAIDA / ("76-ajustes-%s.png" % cid)); pg.click(".fechar"); pg.wait_for_selector("dialog", state="detached", timeout=6000); n0 = len(itens(pg)); pg.click(".disparo"); f = espera_itens(pg, n0 + 1)
        ver(cid + ": sai com a moldura escolhida", len(f) == n0 + 1 and f[0]["camera"] == cid, f[:1]); (SAIDA / ("foto-%s-legenda.jpg" % cid)).write_bytes(pg.request.get(U + "/media/%s/file" % f[0]["id"]).body()); pg.evaluate(apaga, f[0]["id"])


def segurar(b, est):
    """Segurar numa foto comeca a selecao; sem soltar, arrastar marca as do caminho."""
    q = pagina(b, storage_state=est); q.goto(U); q.wait_for_selector(".ficha h2")
    novas = q.evaluate("""async()=>{const ids=[];for(let i=0;i<75;i++){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle=`hsl(${i*9} 60% 55%)`;x.fillRect(0,0,64,64);
      const f=await new Promise(r=>c.toBlob(r,'image/jpeg'));const r=await fetch('/api/photos?camera=solara',{method:'POST',headers:{'X-WM':'1','Content-Type':'application/octet-stream'},body:f});if(!r.ok)throw Error(r.status);ids.push((await r.json()).id)}return ids}""")
    ir(q, "#/fotos"); q.wait_for_selector(".item"); q.wait_for_timeout(900)
    menu = "()=>{const e=new MouseEvent('contextmenu',{bubbles:true,cancelable:true});document.querySelectorAll('.item img')[4].dispatchEvent(e);return e.defaultPrevented}"      # o navegador de teste nao abre o menu sozinho
    c = q.context.new_cdp_session(q)

    def toque(tipo, x=0, y=0):
        c.send("Input.dispatchTouchEvent", {"type": "touch" + tipo, "touchPoints": [] if tipo == "End" else [{"x": x, "y": y}]})

    def meio(n):
        r = q.locator(".item").nth(n).bounding_box(); return r["x"] + r["width"] / 2, r["y"] + r["height"] / 2

    def est_():
        return q.evaluate("()=>({modo:!document.querySelector('.acoes').hidden,texto:document.querySelector('.acoes span').textContent,botao:document.querySelector('.escolher').textContent,quais:[...document.querySelectorAll('.item')].flatMap((b,i)=>b.getAttribute('aria-pressed')==='true'?[i]:[]),rolo:document.querySelector('#fotos .rolo').scrollTop,n:document.querySelectorAll('.item').length,url:location.hash})")

    def segura(n, ms=700):
        toque("Start", *meio(n)); q.wait_for_timeout(ms)
    img = q.evaluate_handle("document.querySelectorAll('.item img')[4]")
    segura(4); e = est_()
    ver("segurar comeca a selecao ainda com o dedo na tela", e["modo"] and e["quais"] == [4] and e["texto"] == "1 selecionada" and e["botao"] == "Cancelar", e)
    ver("segurar nao redesenha a grade", q.evaluate("i=>i.isConnected", img))
    ver("o menu do navegador nao cobre a selecao", q.evaluate(menu))
    toque("End"); q.wait_for_timeout(500); e = est_()
    ver("sem o dedo, o menu do botao direito continua", not q.evaluate(menu))
    ver("soltar nao desmarca nem abre a foto", e["quais"] == [4] and e["url"] == "#/fotos", e)
    q.touchscreen.tap(*meio(7)); q.touchscreen.tap(*meio(1)); q.wait_for_timeout(200); e = est_()
    ver("depois e so tocar nas outras", e["quais"] == [1, 4, 7] and e["texto"] == "3 selecionadas", e); q.screenshot(path=SAIDA / "74-segurar.png")
    for n in (1, 4, 7):
        q.touchscreen.tap(*meio(n))
    q.wait_for_timeout(200); e = est_(); ver("desmarcar a ultima sai da selecao", not e["modo"] and e["botao"] == "Selecionar" and q.locator(".item[aria-pressed]").count() == 0, e)
    segura(3, 440); toque("End"); q.wait_for_timeout(400); e = est_(); ver("soltar logo que marca tambem vale", e["quais"] == [3] and e["url"] == "#/fotos", e)
    q.click(".escolher"); ver("Cancelar sai", not est_()["modo"])
    # sem soltar, arrastar
    segura(2); a, d = meio(2), meio(9)
    for i in range(1, 9):
        toque("Move", a[0] + (d[0] - a[0]) * i / 8, a[1] + (d[1] - a[1]) * i / 8); q.wait_for_timeout(25)
    e = est_(); ver("segurar e arrastar marca as do caminho, sem rolar", e["quais"] == list(range(2, 10)) and e["rolo"] == 0, e)
    toque("Move", *meio(5)); q.wait_for_timeout(100); e = est_(); ver("voltar o dedo desmarca o que passou", e["quais"] == [2, 3, 4, 5], e)
    toque("End"); q.wait_for_timeout(300)
    segura(3); toque("Move", *meio(4)); q.wait_for_timeout(60); toque("Move", meio(4)[0] + 2, meio(4)[1]); q.wait_for_timeout(100); toque("End"); q.wait_for_timeout(300); e = est_()
    ver("comecar numa marcada desmarca o caminho", e["quais"] == [2, 5], e)
    # ate a borda: rola sozinha e passa da primeira pagina sem perder o dedo
    x, y = meio(6); segura(6); n0 = est_()["n"]
    for i in range(1, 9):
        toque("Move", x, y + (780 - y) * i / 8); q.wait_for_timeout(20)
    q.wait_for_timeout(1200); e = est_()
    for _ in range(40):
        g = est_()
        if g["n"] > n0 and len(g["quais"]) > n0:
            break
        q.wait_for_timeout(300)
    ver("arrastar passa para a segunda pagina de fotos", g["n"] > n0 and len(g["quais"]) > n0, (n0, g["n"], len(g["quais"])))
    q.evaluate("dispatchEvent(new Event('wm-salva'))"); q.wait_for_timeout(700); toque("Move", x, 779); toque("Move", x, 500); q.wait_for_timeout(300); f = est_()
    ver("na borda a grade rola e continua marcando", e["rolo"] > 300 and len(e["quais"]) > 14, (e["rolo"], len(e["quais"])))
    ver("grade redesenhada com o dedo na tela: a selecao continua", f["modo"] and len(f["quais"]) > 14 and f["quais"][0] == 2, (f["rolo"], len(f["quais"])))
    toque("End"); q.wait_for_timeout(300); r0 = est_()["rolo"]; q.wait_for_timeout(400); ver("soltar para de rolar", est_()["rolo"] == r0)
    q.click(".escolher"); q.evaluate("document.querySelector('#fotos .rolo').scrollTop=0"); q.wait_for_timeout(300)
    # rolar e tocar continuam como eram
    toque("Start", 206, 600)
    for i in range(1, 9):
        toque("Move", 206, 600 - i * 40); q.wait_for_timeout(16)
    q.wait_for_timeout(600); toque("End"); q.wait_for_timeout(600); e = est_(); ver("rolar com o dedo parado no fim nao seleciona", e["rolo"] > 150 and not e["modo"], e)
    q.evaluate("document.querySelector('#fotos .rolo').scrollTop=0"); q.wait_for_timeout(300); q.touchscreen.tap(*meio(3)); q.wait_for_timeout(700); ver("toque curto abre a foto", "#/fotos/" in est_()["url"])
    ir(q, "#/fotos"); q.wait_for_timeout(500); q.click(".escolher"); q.touchscreen.tap(*meio(0)); q.touchscreen.tap(*meio(0)); q.wait_for_timeout(200); e = est_()
    ver("pelo botao Selecionar, zerar continua na selecao", e["modo"] and e["quais"] == [] and e["texto"] == "Toque nas fotos", e)
    q.click(".escolher"); segura(1); toque("End"); ir(q, "#/mesa"); q.wait_for_timeout(700); ir(q, "#/fotos"); q.wait_for_timeout(700); ver("sair da galeria limpa a selecao", not est_()["modo"])
    ver("limpa o que a prova criou", q.evaluate("ids=>fetch('/api/media/delete',{method:'POST',headers:{'X-WM':'1','Content-Type':'application/json'},body:JSON.stringify({ids})}).then(r=>r.status)", novas) == 200)
    q.context.close()


SO = os.environ.get("WM_SO", "")
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=ARGS, channel=os.environ.get("WM_CANAL", "chromium"))
        pg = pagina(b, device_scale_factor=2)
        pg.goto(U)
        pg.wait_for_selector("form")
        pg.fill("#username", "igor"); pg.fill("#password", "segredo1"); pg.fill("#de-novo", "outra999")
        pg.click(".forte")
        pg.wait_for_function("document.querySelector('.erro').textContent.includes('diferentes')")
        ver("senhas diferentes avisam", True)
        pg.screenshot(path=SAIDA / "01-entrar.png")
        pg.fill("#de-novo", "segredo1"); pg.click(".forte")
        pg.wait_for_selector(".ficha h2")
        pg.wait_for_timeout(700)
        ver("mesa com todas as cameras", pg.locator(".cam").count() == N and pg.inner_text(".ficha h2") == "Solara 35")
        pg.screenshot(path=SAIDA / "02-mesa.png")

        if SO == "mesa":
            andares(b, pg.context.storage_state()); favoritas(b, pg.context.storage_state())
        if SO == "segurar":
            segurar(b, pg.context.storage_state())
        if SO == "leva4":
            leva4(pg, pg.context.new_cdp_session(pg))
        if SO:
            ver("pagina sem erro de JS", not erros, str(erros[:5]))
            print("%d OK / %d FALHA   telas em %s" % (OK, FALHA, SAIDA)); raise SystemExit(1 if FALHA else 0)
        baixou = []; pg.on("download", lambda d: baixou.append(d.suggested_filename))

        # mesa desliza com o dedo e segue o embalo
        c = pg.context.new_cdp_session(pg)

        def arrasta(x0, x1, y, passos=8, dt=12):
            c.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x0, "y": y}]})
            for i in range(1, passos + 1):
                c.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x0 + (x1 - x0) * i / passos, "y": y}]})
                pg.wait_for_timeout(dt)
            c.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        arrasta(330, 120, 400, 14, 25)
        pg.wait_for_timeout(1000)
        n1 = pg.locator(".cam.centro").get_attribute("data-i")
        ver("arrastar desliza a mesa", int(n1) >= 1, n1); pg.focus(".cam.centro"); pg.keyboard.press("ArrowDown")
        ver("arrastar nao abre camera", "camera" not in pg.url)
        topo = "()=>+getComputedStyle(document.querySelector('.cena .topo')).opacity"
        c.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": 200, "y": 400}]}); op = []
        for i in range(1, 9):
            c.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": 200 + i * 12, "y": 400}]}); pg.wait_for_timeout(30); op.append(pg.evaluate(topo))
        ver("o topo nao some com o dedo arrastando", pg.locator(".cena.puxando").count() == 1 and min(op) == 1, op)
        pg.screenshot(path=SAIDA / "03-mesa-arrastando.png")
        c.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); pg.wait_for_timeout(700)
        anda(pg, len(REAIS) - 1 - pg.evaluate(MESA)["ponto"], 1)
        ver("chega na ultima da mesa", pg.inner_text(".ficha h2") == "Monóculo")
        pg.screenshot(path=SAIDA / "03-mesa-fim.png")

        # tocar na camera: escurece e volta a iluminar ja no visor
        pg.evaluate("()=>{window.__v=[];const e=document.querySelector('#veu');const f=()=>{window.__v.push(+e.style.opacity||0);if(window.__v.length<400)requestAnimationFrame(f)};f()}")
        pg.touchscreen.tap(206, 540)
        camera_pronta(pg, "monoculo")
        v = pg.evaluate("window.__v")
        ver("escurece por completo e volta", max(v) > 0.98 and v[-1] < 0.05 and pg.url.endswith("#/camera/monoculo"), str((max(v), v[-1])))

        # cada camera: visor vivo, botoes no lugar, foto no formato certo
        esperado = {"solara": .75, "nocta": .75, "festa": .75, "instanta": 1440 * 1.14 / (1440 * 1.33), "ciberlux": .75, "fitacam": 4 / 3, "bobina": 4 / 3, "pixelito": 8 / 7,
                    "lambe": 1008 / 1308, "lunar": 1, "ferrotipo": .75, "fecula": .75, "disquete": 4 / 3, "cassete": 4 / 3, "estudio": 4 / 3,
                    "cartucho": 1, "astigmatica": .75, "cordel": 1036 / 1358, "datilografa": .75,
                    "cupom": 1394 / 1952, "lata": .75, "flip": .75, "radio": 1.25, "duas": 4 / 3, "mateira": 4 / 3, "telona": 2.39, "azulejo": .75, "itinerario": 1, "automato": .75,
                    "espiral": 1, "redonda": 1440 * 1.14 / (1440 * 1.33), "tintas": 1440 * 1.14 / (1440 * 1.33), "destaca": .75, "miuda": 1.174 / (4 / 3 + .425), "trocada": .75, "fitinha": 4 / 3, "monoculo": 1}
        for k, cid in enumerate(CAMS):
            ir(pg, "#/camera/" + cid); camera_pronta(pg, cid); pg.wait_for_timeout(500)
            viva = pg.evaluate("()=>{const c=document.querySelector('.imagem'),g=c.getContext('webgl'),p=new Uint8Array(4*64);g.readPixels(c.width/2-32,c.height/2,64,1,g.RGBA,g.UNSIGNED_BYTE,p);return new Set(p).size}")
            ver(cid + ": visor vivo", viva > 3, viva)
            ver(cid + ": botoes no lugar", vaza(pg) == [], vaza(pg))
            pg.screenshot(path=SAIDA / ("1-%s.png" % cid))
            pg.click(".disparo")
            f = espera_itens(pg, k + 1)
            if cid == "lambe":
                ver("lambe: comeca no negativo", pg.inner_text(".banho span") == "Negativo")
                pg.screenshot(path=SAIDA / "2-negativo.png")
                pg.wait_for_function("document.querySelector('.banho span').textContent==='Retrato'", timeout=8000)
                q = pg.evaluate("()=>{const a=document.querySelector('.banho img').getBoundingClientRect(),b=document.querySelector('.banho').getBoundingClientRect();return [a.top>=b.top-1,a.bottom<=b.bottom+1]}")
                pg.screenshot(path=SAIDA / "2-retrato.png")
                ver("lambe: retrato aparece inteiro", all(q), q)
                pg.wait_for_selector(".banho", state="detached", timeout=8000)
                pg.click(".disparo")
                pg.wait_for_selector(".banho"); pg.locator(".banho").dispatch_event("pointerdown")
                ver("lambe: toque pula a revelacao", pg.locator(".banho").count() == 0)
                extra = espera_itens(pg, k + 2)
                ver("lambe: segunda foto", len(extra) == k + 2)
                pg.evaluate("i=>fetch('/api/media/delete',{method:'POST',headers:{'X-WM':'1','Content-Type':'application/json'},body:JSON.stringify({ids:[i]})})", extra[0]["id"])
            ver(cid + ": foto guardada no formato certo", len(f) == k + 1 and f[0]["camera"] == cid and abs(f[0]["width"] / f[0]["height"] - esperado[cid]) < .02, str(f[:1]))
            pg.evaluate("i=>fetch('/media/'+i+'/file').then(r=>r.arrayBuffer()).then(b=>btoa(String.fromCharCode(...new Uint8Array(b).slice(0,4))))", f[0]["id"])
            (SAIDA / ("foto-%s.jpg" % cid)).write_bytes(pg.request.get(U + "/media/%s/file" % f[0]["id"]).body())
        pg.wait_for_timeout(700)
        ver("miniatura da ultima foto", pg.locator(".ultima.tem").count() == 1)

        # estudio 74: luz forte que anda deixa rastro; nas outras, nao
        cauda = pg.evaluate("""async()=>{const {Laboratorio}=await import('/js/filtros.js');const r={};for(const c of ['estudio','solara']){const cv=document.createElement('canvas'),L=new Laboratorio(cv),f=document.createElement('canvas');f.width=320;f.height=240;const x=f.getContext('2d');
          for(let i=0;i<12;i++){x.fillStyle='#181818';x.fillRect(0,0,320,240);x.fillStyle='#fff';x.beginPath();x.arc(60+i*15,120,13,0,7);x.fill();L.revelar(f,320,240,{camera:c,w:320,h:240,t:i/30,semente:.9,mix:1,grain:0,memoria:c==='estudio'});}
          const g=cv.getContext('webgl'),p=new Uint8Array(4);g.readPixels(165,120,1,1,g.RGBA,g.UNSIGNED_BYTE,p);r[c]=p[0]}return r}""")
        ver("estudio deixa rastro de cometa, solara nao", cauda["estudio"] > 120 and cauda["solara"] < 90, cauda)

        # as de fantasia
        fan = pg.evaluate("""async()=>{const {Laboratorio,folheto}=await import('/js/filtros.js');const {DEZESSEIS,paletasDe}=await import('/js/cameras.js');await document.fonts.load('20px Maquina');await document.fonts.load('20px Madeira');
          const cv=document.createElement('canvas'),L=new Laboratorio(cv),f=document.createElement('canvas');f.width=f.height=480;const x=f.getContext('2d'),r={};
          const px=(X,Y)=>{const g=cv.getContext('webgl'),p=new Uint8Array(4);g.readPixels(X,cv.height-1-Y,1,1,g.RGBA,g.UNSIGNED_BYTE,p);return p[0]};
          const luz=()=>{x.fillStyle='#101018';x.fillRect(0,0,480,480);x.fillStyle='#fff';x.beginPath();x.arc(240,240,7,0,7);x.fill()};
          const ast=(a)=>L.revelar(f,480,480,{camera:'astigmatica',w:480,h:480,t:1,semente:.9,mix:.6,grain:0,angle:a});
          luz();ast(0);r.raioH=[px(330,240),px(240,330),px(320,290)];ast(.5);r.raioV=[px(330,240),px(240,330)];
          x.fillStyle='#101018';x.fillRect(0,0,480,480);x.fillStyle='#fff';x.fillRect(0,0,480,200);ast(.5);r.ceu=px(240,270);
          const gr=x.createLinearGradient(0,0,480,480);gr.addColorStop(0,'#103060');gr.addColorStop(.5,'#e08040');gr.addColorStop(1,'#fff');x.fillStyle=gr;x.fillRect(0,0,480,480);
          L.revelar(f,480,480,{camera:'cartucho',w:512,h:512,t:1,semente:.9,mix:.5,grain:.5});const g=cv.getContext('webgl'),p=new Uint8Array(512*512*4);g.readPixels(0,0,512,512,g.RGBA,g.UNSIGNED_BYTE,p);const s=new Set();for(let i=0;i<p.length;i+=4)s.add('#'+[p[i],p[i+1],p[i+2]].map(v=>v.toString(16).padStart(2,'0')).join(''));r.cores=[...s].filter(c=>!DEZESSEIS.includes(c));r.quantas=s.size;
          const cor=(q)=>{L.revelar(f,480,480,{camera:'cordel',w:480,h:480,t:1,semente:.9,mix:.5,palette:q});const c=folheto(cv,'',paletasDe('cordel')[q].cores),d=c.getContext('2d').getImageData(5,5,1,1).data;return [d[0],d[1],d[2]].join()};r.papel=[cor(0),cor(1)];
          r.alt=[folheto(cv,'',paletasDe('cordel')[0].cores).height,folheto(cv,'a volta do gato valente',paletasDe('cordel')[0].cores).height];
          x.fillStyle='#fff';x.fillRect(0,0,480,480);L.revelar(f,480,480,{camera:'datilografa',w:480,h:480,t:1,semente:.9,mix:.6,grain:.4});const cl=px(243,243);x.fillStyle='#000';x.fillRect(0,0,480,480);L.revelar(f,480,480,{camera:'datilografa',w:480,h:480,t:1,semente:.9,mix:.6,grain:.4});const q=new Uint8Array(480*480*4);g.readPixels(0,0,480,480,g.RGBA,g.UNSIGNED_BYTE,q);let e=0;for(let i=0;i<q.length;i+=4)if(q[i]<120)e++;r.datilo=[cl,e/230400,L.letras];return r}""")
        ver("astigmatica: ponto de luz vira raio, e o angulo gira", fan["raioH"][0] > 60 and fan["raioH"][0] > fan["raioH"][2] + 30 and fan["raioV"][1] > fan["raioV"][0] + 15, fan)
        ver("astigmatica: ceu claro nao vira raio", fan["ceu"] < 40, fan["ceu"])
        ver("cartucho: so as 16 cores", fan["cores"] == [] and fan["quantas"] >= 4, (fan["cores"], fan["quantas"]))
        ver("cordel: cor do papel e titulo", fan["papel"][0] != fan["papel"][1] and fan["alt"][1] > fan["alt"][0] + 40, (fan["papel"], fan["alt"]))
        ver("datilografa: branco fica em branco, preto enche de letra, com a letra de maquina", fan["datilo"][0] > 220 and fan["datilo"][1] > .3 and fan["datilo"][2].endswith("true"), fan["datilo"])

        # terceira leva
        tl = pg.evaluate("""async()=>{const {Laboratorio,letreiro,lua,destino,cupom}=await import('/js/filtros.js');const {Camera}=await import('/js/camera.js');const {paletasDe}=await import('/js/cameras.js');
          const cv=document.createElement('canvas'),L=new Laboratorio(cv),f=document.createElement('canvas');f.width=480;f.height=480;const x=f.getContext('2d'),r={};
          const px=(X,Y)=>{const g=cv.getContext('webgl'),p=new Uint8Array(4);g.readPixels(X,cv.height-1-Y,1,1,g.RGBA,g.UNSIGNED_BYTE,p);return [p[0],p[1],p[2]]};const tudo=()=>{const g=cv.getContext('webgl'),p=new Uint8Array(cv.width*cv.height*4);g.readPixels(0,0,cv.width,cv.height,g.RGBA,g.UNSIGNED_BYTE,p);return p};
          const enche=(c)=>{x.fillStyle=c;x.fillRect(0,0,480,480)},rev=(o)=>L.revelar(f,480,480,{w:480,h:480,t:1,semente:.9,mix:.5,grain:0,...o});
          // lata: exposicao longa segura a cena antiga por um instante e depois chega na nova; sem memoria, vai direto
          enche('#fff');for(let i=0;i<40;i++)rev({camera:'lata',memoria:true,t:i/30});const cheia=px(240,240)[0];enche('#000');rev({camera:'lata',memoria:true,t:2});const logo=px(240,240)[0];for(let i=0;i<60;i++)rev({camera:'lata',memoria:true,t:3+i/30});const depois=px(240,240)[0];enche('#000');rev({camera:'lata'});r.lata=[cheia,logo,depois,px(240,240)[0]];
          // telona: luz isolada risca para os lados, nao para cima; ceu claro nao risca
          enche('#101018');x.fillStyle='#fff';x.beginPath();x.arc(240,240,8,0,7);x.fill();rev({camera:'telona',mix:.6});r.telona=[px(330,240),px(240,330),px(330,300)];enche('#101018');x.fillStyle='#fff';x.fillRect(0,0,480,200);rev({camera:'telona',mix:.6});r.telonaCeu=px(240,300);
          // cupom: so papel e tinta (com a tinta falhando em listras); branco sai branco
          enche('#fff');rev({camera:'cupom',w:576,h:576});let p=tudo();r.cupomBranco=p.reduce((s,v,i)=>s+(i%4===0&&v<200?1:0),0)/(p.length/4);enche('#000');rev({camera:'cupom',w:576,h:576});p=tudo();r.cupomPreto=p.reduce((s,v,i)=>s+(i%4===0&&v<120?1:0),0)/(p.length/4);
          // azulejo: grade de 6 pecas e cor da paleta
          enche('#000');rev({camera:'azulejo'});r.azulejo=[px(120,120),px(160,160)];rev({camera:'azulejo',palette:3});r.ocre=px(120,120);
          // itinerario: letra acende um LED inteiro; texto comprido corre
          const s=document.createElement('canvas');s.width=s.height=96;enche('#000');const tem=letreiro(s,'itinerario',{quando:new Date(),texto:'I',t:0});rev({camera:'itinerario',w:960,h:960,sobre:s,sobreV:1});const cel=[];const d=s.getContext('2d').getImageData(0,0,96,96).data;let on=0,ok=0;for(let j=78;j<96;j++)for(let i=0;i<96;i++){const a=d[(j*96+i)*4+3]>120,c=px(i*10+5,j*10+5);if(a)on++;if((c[0]>180)===a)ok++;}r.itin=[tem,on,ok,18*96];
          r.semTexto=letreiro(s,'itinerario',{quando:new Date(),texto:'  '});r.destino=[destino('Centro'),destino('Praça da Sé'),destino('Praia do Futuro via Varjota')].map(q=>[q.cel,q.corre]);const foto=t=>{letreiro(s,'itinerario',{quando:new Date(),texto:'Praia do Futuro via Varjota',t});return s.toDataURL()};r.corre=foto(1)!==foto(1.5)&&foto(1)===foto(1);
          // mateira: lua certa nos dias conhecidos (cheia 24/12/2026, nova 09/12/2026, crescente 17/12, minguante 30/12)
          r.lua=[Date.UTC(2026,11,24,1,28),Date.UTC(2026,11,9,0,52),Date.UTC(2026,11,17,5,42),Date.UTC(2026,11,30,18,59)].map(q=>lua(new Date(q)));
          // automato: a mira acha o que se mexe
          const m=Camera.prototype.medir.bind({}),q=(X,Y)=>{enche('#445');x.fillStyle='#eee';x.fillRect(X-40,Y-40,80,80)};q(140,330);const a=m(f,480,480,1,1,false,null);q(170,330);const b=m(f,480,480,1,1,false,a.l);q(170,330);const e=m(f,480,480,1,1,true,m(f,480,480,1,1,true,null).l);r.mira=[b.x,b.y,b.mexe,e.mexe];
          return r}""")
        ver("lata: quem se mexe vira fantasma, e a cena nova chega", tl["lata"][0] > 180 and tl["lata"][1] > 90 and tl["lata"][2] < 25 and tl["lata"][3] < 25, tl["lata"])
        ver("telona: luz vira risco azul so para os lados", tl["telona"][0][2] > tl["telona"][1][2] + 40 and tl["telona"][0][2] > tl["telona"][0][0] + 25 and tl["telona"][0][2] > tl["telona"][2][2] + 40, tl["telona"])
        ver("telona: ceu claro nao risca", tl["telonaCeu"][2] < 60, tl["telonaCeu"])
        ver("cupom: branco sai sem tinta e preto sai cheio", tl["cupomBranco"] < .01 and tl["cupomPreto"] > .85, (tl["cupomBranco"], tl["cupomPreto"]))
        ver("azulejo: pintura escura com rejunte claro, e a paleta muda", sum(tl["azulejo"][0]) + 120 < sum(tl["azulejo"][1]) and tl["azulejo"][0][2] > tl["azulejo"][0][0] + 40 and tl["ocre"][0] > tl["ocre"][2] + 30, (tl["azulejo"], tl["ocre"]))
        ver("itinerario: cada ponto da letra acende um LED certinho", tl["itin"][0] and tl["itin"][1] > 20 and tl["itin"][2] == tl["itin"][3], tl["itin"])
        ver("itinerario: curto parado, comprido correndo, vazio sem faixa", tl["destino"] == [[2, False], [1, False], [2, True]] and tl["corre"] and not tl["semTexto"], (tl["destino"], tl["corre"], tl["semTexto"]))
        ver("mateira: fase da lua certa", all(min(abs(a - b), 1 - abs(a - b)) < .04 for a, b in zip(tl["lua"], (.5, 0, .25, .75))), tl["lua"])
        ver("automato: a mira acha o que se mexe e fica parada sem movimento", abs(tl["mira"][0] - .32) < .12 and abs(tl["mira"][1] - .69) < .12 and tl["mira"][2] > .01 and tl["mira"][3] == 0, tl["mira"])
        try:                                     # o codigo de barras do cupom tem de ser lido por um leitor de verdade (pip install zxing-cpp pillow)
            import zxingcpp
            from PIL import Image
            lido = [q.text for q in zxingcpp.read_barcodes(Image.open(SAIDA / "foto-cupom.jpg"), formats=zxingcpp.BarcodeFormat.Code39)]
            ver("cupom: codigo de barras com dia e hora", lido == [time.strftime("%d%m%y", time.localtime()) + lido[0][6:]] and len(lido[0]) == 10 if lido else False, lido)
        except ImportError:
            print("  (sem zxing-cpp: codigo de barras nao conferido)")

        # EV: +2 clareia e -2 escurece em TODAS as cameras, sem estourar para o lado errado
        ev = pg.evaluate("""async(cams)=>{const {Laboratorio}=await import('/js/filtros.js');const f=document.createElement('canvas');f.width=320;f.height=240;const x=f.getContext('2d');
          for(let i=0;i<16;i++){const v=50+i*8;x.fillStyle=`rgb(${v+20},${v},${v-10})`;x.fillRect(i*20,0,20,240);}const cv=document.createElement('canvas'),L=new Laboratorio(cv),r={};
          for(const c of cams)r[c]=[-2,0,2].map(e=>{L.revelar(f,320,240,{camera:c,w:320,h:240,t:1,semente:.9,mix:['pixelito','cartucho','cordel','datilografa','cupom','azulejo','itinerario','automato','espiral','tintas','monoculo'].includes(c)?.5:1,grain:0,ev:e});const g=cv.getContext('webgl'),p=new Uint8Array(320*240*4);g.readPixels(0,0,320,240,g.RGBA,g.UNSIGNED_BYTE,p);let s=0;for(let i=0;i<p.length;i+=4)s+=p[i]+p[i+1]+p[i+2];return s/p.length*4/3|0});return r}""", CAMS)
        for cid in CAMS:
            a, m_, z = ev[cid]
            ver("EV clareia e escurece: " + cid, a < m_ - 12 and z > m_ + 12, ev[cid])
        LUZ = "()=>{const c=document.querySelector('.imagem'),g=c.getContext('webgl'),n=c.width*c.height*4,p=new Uint8Array(n);g.readPixels(0,0,c.width,c.height,g.RGBA,g.UNSIGNED_BYTE,p);let s=0;for(let i=0;i<n;i+=64)s+=p[i]+p[i+1]+p[i+2];return s/n*64/3}"
        ir(pg, "#/camera/solara"); camera_pronta(pg, "solara"); pg.wait_for_timeout(600)

        def media():      # o cenario de teste anda de lado: media de uma volta inteira
            v = []
            for _ in range(8):
                v.append(pg.evaluate(LUZ)); pg.wait_for_timeout(450)
            return sum(v) / len(v)
        base = media()
        pg.click(".camera .ev"); pg.wait_for_function("(()=>{const d=document.querySelector('.dial');return !d.hidden&&+d.style.opacity>.98})()")
        q = pg.locator(".dial").bounding_box(); y = q["y"] + q["height"] * .7

        def puxa(x0, x1, passos=10):
            c.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x0, "y": y}]})
            for i in range(1, passos + 1):
                c.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x0 + (x1 - x0) * i / passos, "y": y}]}); pg.wait_for_timeout(16)
            pg.wait_for_timeout(200)
            c.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); pg.wait_for_timeout(1500)
        EV = "()=>+document.querySelector('.dial').getAttribute('aria-valuenow')"
        puxa(206, 206 - 5 - 96)
        ver("arrastar a regua 96 px = +2 EV", pg.evaluate(EV) == 2 and "+2" in pg.inner_text(".camera .ev"), pg.evaluate(EV))
        claro = media()
        ver("visor clareou", claro > base + 15, (base, claro))
        pg.screenshot(path=SAIDA / "24-ev.png")
        ver("regua nao cobre os botoes", vaza(pg) == [], vaza(pg))
        # o cenario anda: le o visor no mesmo instante do disparo (depois ja e outra cena)
        n0 = len(itens(pg)); visor = pg.evaluate("()=>{const v=(%s)();document.querySelector('.disparo').click();return v}" % LUZ); f = espera_itens(pg, n0 + 1)
        claro = pg.evaluate("async i=>{const b=await createImageBitmap(await(await fetch('/media/'+i+'/mini')).blob()),c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');x.drawImage(b,0,0,32,32);const p=x.getImageData(0,0,32,32).data;let s=0;for(let i=0;i<p.length;i+=4)s+=p[i]+p[i+1]+p[i+2];return s/3072}", f[0]["id"])
        ver("a foto sai com a luz do visor", abs(claro - visor) < 6, (claro, visor))
        pg.evaluate("i=>fetch('/api/media/delete',{method:'POST',headers:{'X-WM':'1','Content-Type':'application/json'},body:JSON.stringify({ids:[i]})})", f[0]["id"])
        puxa(120, 380); puxa(120, 380)
        ver("nao passa de -3", pg.evaluate(EV) == -3, pg.evaluate(EV))
        pg.click(".dial .valor"); pg.wait_for_timeout(1500)
        ver("tocar no numero volta a zero", pg.evaluate(EV) == 0 and pg.inner_text(".camera .ev").strip() == "EV", pg.inner_text(".camera .ev"))
        pg.locator(".dial").focus(); pg.keyboard.press("ArrowRight"); pg.wait_for_timeout(1200)
        ver("teclado anda 1/3", abs(pg.evaluate(EV) - .3) < .01, pg.evaluate(EV))
        ir(pg, "#/camera/nocta"); camera_pronta(pg, "nocta")
        ver("camera nova abre em zero e sem regua", pg.evaluate(EV) == 0 and not pg.locator(".dial").is_visible())

        # ajustes ao vivo e guardados na conta
        ir(pg, "#/camera/instanta"); camera_pronta(pg, "instanta")
        pg.click(".regular"); pg.wait_for_timeout(600)
        pg.fill(".folha .campo input", "praia com a vó")
        pg.locator(".folha input[type=range]").first.fill("40")
        pg.wait_for_timeout(300)
        pg.screenshot(path=SAIDA / "20-ajustes-camera.png")
        pg.wait_for_timeout(600)
        pr = pg.evaluate("fetch('/api/state').then(r=>r.json()).then(r=>r.user.prefs.cameras.instanta)")
        ver("ajustes guardados na conta", pr["caption"] == "praia com a vó" and pr["mix"] == .4, str(pr))
        pg.click(".fechar"); pg.wait_for_selector("dialog", state="detached", timeout=6000)
        ver("folha fecha", True)

        # revelacoes de fantasia: o folheto sai da prensa (com titulo), a folha e batida linha por linha
        apaga = "i=>fetch('/api/media/delete',{method:'POST',headers:{'X-WM':'1','Content-Type':'application/json'},body:JSON.stringify({ids:[i]})})"
        CABE = "async()=>{const i=document.querySelector('.banho img'),m=i.getAnimations()[0];m.pause();m.currentTime=i.closest('.imprime')?2000:900;await i.decode();const a=i.getBoundingClientRect(),b=document.querySelector('.banho').getBoundingClientRect();return [a.top>=b.top-1&&a.bottom<=b.bottom+1&&a.left>=b.left-1&&a.right<=b.right+1,a.width/a.height,i.naturalWidth/i.naturalHeight]}"
        for cid, tipo in (("cordel", "prensa"), ("datilografa", "digita"), ("cupom", "imprime"), ("radio", "recebe"), ("azulejo", "monta"), ("espiral", "gira")):
            ir(pg, "#/camera/" + cid); camera_pronta(pg, cid)
            if cid == "cordel":
                pg.click(".regular"); pg.wait_for_timeout(600); pg.fill(".folha .campo input", "A chegada do gato valente no sertão")
                pg.wait_for_timeout(600); pg.screenshot(path=SAIDA / "25-ajustes-cordel.png"); pg.click(".fechar"); pg.wait_for_selector("dialog", state="detached", timeout=6000)
            n0 = len(itens(pg)); pg.click(".disparo"); pg.wait_for_selector(".banho." + tipo, timeout=15000)
            q = pg.evaluate(CABE)      # congela a revelacao no meio, mede e fotografa, depois deixa seguir
            pg.screenshot(path=SAIDA / ("25-%s.png" % tipo))
            pg.evaluate("document.querySelector('.banho img').getAnimations()[0].play()")
            ver(cid + ": a foto aparece inteira na revelacao", q[0] and abs(q[1] - q[2]) < .01, q)
            pg.wait_for_selector(".banho", state="detached", timeout=9000); f = espera_itens(pg, n0 + 1)
            ver(cid + ": revela e guarda", len(f) == n0 + 1 and f[0]["camera"] == cid, f[:1])
            if cid == "cordel":
                ver("cordel: o titulo entra na foto guardada", f[0]["width"] / f[0]["height"] < esperado["cordel"] - .03, (f[0]["width"], f[0]["height"]))
                (SAIDA / "foto-cordel-titulo.jpg").write_bytes(pg.request.get(U + "/media/%s/file" % f[0]["id"]).body())
            pg.evaluate(apaga, f[0]["id"])
        # o chiado da Radioamadora para quando a pessoa pula
        ir(pg, "#/camera/radio"); camera_pronta(pg, "radio"); n0 = len(itens(pg)); pg.click(".disparo"); pg.wait_for_selector(".banho.recebe")
        pg.evaluate("()=>{window.__par=0;const s=AudioBufferSourceNode.prototype.stop;AudioBufferSourceNode.prototype.stop=function(...a){window.__par++;return s.apply(this,a)}}"); pg.locator(".banho").dispatch_event("pointerdown"); pg.wait_for_timeout(200)
        ver("radio: pular cala o chiado", pg.evaluate("window.__par") == 1 and pg.locator(".banho").count() == 0, pg.evaluate("window.__par")); pg.evaluate(apaga, espera_itens(pg, n0 + 1)[0]["id"])
        ir(pg, "#/camera/astigmatica"); camera_pronta(pg, "astigmatica"); pg.click(".regular"); pg.wait_for_timeout(600)
        pg.locator(".folha input[type=range]").nth(1).fill("50"); pg.wait_for_timeout(900)
        pr = pg.evaluate("fetch('/api/state').then(r=>r.json()).then(r=>r.user.prefs.cameras.astigmatica)")
        ver("astigmatica: girar os raios fica guardado, em graus", pr["angle"] == .5 and "90°" in pg.inner_text(".folha"), (pr, pg.inner_text(".folha")))
        pg.screenshot(path=SAIDA / "25-ajustes-astigmatica.png"); pg.click(".fechar"); pg.wait_for_selector("dialog", state="detached", timeout=6000)

        leva4(pg, c)

        # ir direto de uma camera para outra encerra a revelacao da anterior
        ir(pg, "#/camera/lambe"); camera_pronta(pg, "lambe"); antes = len(itens(pg)); pg.click(".disparo"); pg.wait_for_selector(".banho")
        ir(pg, "#/camera/nocta"); camera_pronta(pg, "nocta")
        ver("trocar de camera encerra a revelacao", pg.locator(".banho").count() == 0)
        extra = espera_itens(pg, antes + 1)
        ver("e a foto nao se perde", len(extra) == antes + 1 and extra[0]["camera"] == "lambe")
        pg.evaluate("i=>fetch('/api/media/delete',{method:'POST',headers:{'X-WM':'1','Content-Type':'application/json'},body:JSON.stringify({ids:[i]})})", extra[0]["id"])

        # tela cheia, temporizador, camera da frente
        ir(pg, "#/camera/solara"); camera_pronta(pg, "solara")
        pg.click(".cheia"); pg.wait_for_timeout(2500)
        ver("tela cheia ocupa a largura", pg.evaluate("document.querySelector('.visor').getBoundingClientRect().width") == 412 and vaza(pg) == [], vaza(pg))
        pg.screenshot(path=SAIDA / "21-tela-cheia.png")
        pg.click(".cheia"); pg.click(".virar"); pg.wait_for_timeout(1500)
        ver("camera da frente mostra o flash de tela", pg.locator(".flash").is_visible() and vaza(pg) == [], vaza(pg))
        pg.click(".virar"); pg.wait_for_timeout(1500)
        pg.click(".timer"); pg.click(".disparo"); pg.wait_for_timeout(700)
        ver("contagem na tela", pg.inner_text(".conta") == "3")
        espera_itens(pg, N + 1)
        ver("temporizador tira a foto", len(itens(pg)) == N + 1)
        pg.click(".timer"); pg.click(".timer")

        # video com som, em pedacos
        for q, cid in enumerate(("fitacam", "fitinha")):
            ir(pg, "#/camera/" + cid); camera_pronta(pg, cid)
            pg.click(".modo [data-m=video]"); pg.click(".disparo")
            pg.wait_for_selector(".gravando", timeout=8000); pg.wait_for_timeout(7000)
            pg.screenshot(path=SAIDA / ("22-gravando-%s.png" % cid))
            pg.click(".disparo")
            vd = espera_itens(pg, q + 1, "?kind=video")[0]
            r = pg.request.get(U + "/media/%s/file?baixar=1" % vd["id"])
            nome = "%s.%s" % (cid, vd["ext"]); arq = SAIDA / nome
            arq.write_bytes(r.body())
            inf = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,codec_name,width,height:format=duration", "-of", "json", str(arq)], capture_output=True, text=True).stdout
            inf = json.loads(inf)
            tipos = sorted(s["codec_type"] for s in inf["streams"])
            ver(cid + ": video com imagem e som", tipos == ["audio", "video"], str(inf))
            ver(cid + ": duracao certa", 5.5 < float(inf["format"]["duration"]) < 12 and vd["camera"] == cid, inf["format"]["duration"])
            print("  video:", nome, vd["width"], "x", vd["height"], [s["codec_name"] for s in inf["streams"]], round(vd["size"] / 1024), "KB")
        pg.click(".modo [data-m=foto]")

        # sair no meio da gravacao nao perde o video
        pg.click(".modo [data-m=video]"); pg.click(".disparo"); pg.wait_for_selector(".gravando"); pg.wait_for_timeout(2500)
        ir(pg, "#/mesa")
        ver("sair da camera salva o video", len(espera_itens(pg, 3, "?kind=video")) == 3)
        T = N + 6      # todas + temporizador + 3 videos + foto na fila + video da queda
        pg.wait_for_timeout(800)

        # servidor cai: a foto espera e vai sozinha
        ir(pg, "#/camera/nocta"); camera_pronta(pg, "nocta"); pg.click(".modo [data-m=foto]")
        antes = len(itens(pg))
        sv.kill(); sv.wait()
        pg.click(".disparo"); pg.wait_for_function("document.querySelector('#envios').textContent.includes('1 foto esperando')", timeout=15000)
        ver("sem servidor, a foto espera na fila", True)
        pg.screenshot(path=SAIDA / "23-sem-conexao.png")
        sv = sobe()
        f = espera_itens(pg, antes + 1)
        ver("voltou: a foto foi sozinha", len(f) == antes + 1, len(f))

        # servidor cai no meio do video
        pg.click(".modo [data-m=video]"); pg.click(".disparo"); pg.wait_for_selector(".gravando"); pg.wait_for_timeout(4000)
        sv.kill(); sv.wait(); pg.wait_for_timeout(4000); sv = sobe()
        pg.click(".disparo")
        f = espera_itens(pg, 4, "?kind=video", 60)
        ver("queda no meio do video: chega inteiro", len(f) == 4 and f[0]["duration"] > 6, str(f[:1]))
        pg.wait_for_timeout(1500)
        pg.click(".modo [data-m=foto]")

        # galeria
        ir(pg, "#/fotos"); pg.wait_for_selector(".item"); pg.wait_for_timeout(1500)
        n = pg.locator(".item").count()
        ver("galeria mostra tudo", n == len(itens(pg)) == T, n)
        pg.screenshot(path=SAIDA / "30-fotos.png")
        pg.click(".chips [data-v=nocta]"); pg.wait_for_timeout(500)
        ver("filtro por camera", pg.locator(".item").count() == 3, pg.locator(".item").count())   # 2 fotos e 1 video
        pg.click(".chips [data-v='']"); pg.wait_for_timeout(500)
        pg.locator(".item").nth(3).click(); pg.wait_for_selector("#visor:not([hidden]) .quadro img"); pg.wait_for_timeout(900)
        pg.screenshot(path=SAIDA / "31-visor.png")
        a = pg.url
        arrasta(330, 60, 400, 6, 12); pg.wait_for_timeout(900)
        ver("arrastar de lado troca a foto", pg.url != a and "/fotos/" in pg.url)
        pg.click("#visor .apaga"); pg.wait_for_timeout(700)
        ver("apagar mostra Desfazer", len(itens(pg)) == T - 1 and "Desfazer" in pg.inner_text("#avisos"))
        pg.click("#avisos button"); pg.wait_for_timeout(700)
        ver("desfazer devolve", len(itens(pg)) == T)
        arrasta(206, 206, 300, 1, 5)
        c.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": 206, "y": 300}]})
        for i in range(8):
            c.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": 206, "y": 300 + i * 35}]}); pg.wait_for_timeout(12)
        pg.wait_for_timeout(300)
        ver("no visor, puxar a foto ainda esconde os botoes", pg.evaluate("()=>+getComputedStyle(document.querySelector('#visor header')).opacity") == 0)
        c.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); pg.wait_for_timeout(700)
        ver("arrastar para baixo fecha", pg.url.endswith("#/fotos"), pg.url)
        pg.click(".escolher"); pg.locator(".item").nth(0).click(); pg.locator(".item").nth(1).click(); pg.wait_for_timeout(300)
        pg.screenshot(path=SAIDA / "32-selecionar.png")
        ver("conta as selecionadas", pg.inner_text(".acoes span") == "2 selecionadas")
        ver("nada baixou sozinho ate aqui", baixou == [], baixou)
        pg.click(".acoes .baixa"); pg.wait_for_timeout(2500)
        ver("baixa so as selecionadas", len(baixou) == 2 and len(set(baixou)) == 2 and "Baixando 2" in pg.inner_text("#avisos"), baixou)
        pg.screenshot(path=SAIDA / "32-baixando.png")
        pg.click(".escolher"); pg.locator(".item").nth(0).click(); pg.locator(".item").nth(1).click(); pg.wait_for_timeout(300)
        pg.click(".acoes .apaga"); pg.wait_for_timeout(600)
        ver("apaga as duas", len(itens(pg)) == T - 2)

        # contas
        ir(pg, "#/contas"); pg.wait_for_selector(".pessoa"); pg.click(".nova"); pg.wait_for_timeout(600)
        pg.fill(".folha [name=username]", "ana"); pg.click(".sorteia"); senha = pg.input_value(".folha [name=password]")
        pg.screenshot(path=SAIDA / "33-nova-conta.png")
        pg.click(".folha .forte"); pg.wait_for_timeout(900)
        ver("ADM cria conta com senha sorteada", len(senha) == 10 and pg.locator(".pessoa").count() == 2 and senha in pg.inner_text("#avisos"))
        pg.screenshot(path=SAIDA / "34-contas.png")
        an = pagina(b, 360, 640); an.goto(U); an.wait_for_selector("form")
        an.fill("#username", "ana"); an.fill("#password", "errada1"); an.click(".forte"); an.wait_for_function("document.querySelector('.erro').textContent.includes('incorretos')")
        an.fill("#password", senha); an.click(".forte"); an.wait_for_selector(".ficha h2")
        ver("ana entra e nao ve fotos do Igor", itens(an) == [])
        ir(an, "#/ajustes"); an.wait_for_selector(".temas"); ver("ana nao ve Contas", an.locator("a[href='#/contas']").count() == 0)
        for cid in CAMS:
            ir(an, "#/camera/" + cid); camera_pronta(an, cid); an.wait_for_timeout(200); ver("360x640 " + cid, vaza(an) == [], vaza(an))
        an.click(".virar"); an.wait_for_timeout(1200); ver("360x640 com flash", vaza(an) == [], vaza(an))
        pg.locator(".pessoa").nth(1).click(); pg.wait_for_timeout(600); pg.screenshot(path=SAIDA / "35-editar-conta.png")
        pg.locator(".folha [name=ativa]").click(); pg.wait_for_timeout(500)
        ir(an, "#/fotos"); an.wait_for_selector("#entrar form", timeout=8000)
        ver("desativada: volta para a entrada", True)
        pg.click(".folha .apagar"); pg.wait_for_selector(".folha .perigo[disabled]"); pg.wait_for_timeout(500); pg.screenshot(path=SAIDA / "36-apagar.png")
        pg.locator(".folha form input").fill("ana"); pg.click(".folha .perigo"); pg.wait_for_timeout(900)
        ver("apaga a conta digitando o nome", pg.locator(".pessoa").count() == 1)

        # temas, deitado, computador
        for tema in ("branco", "preto", "macadamia"):
            ir(pg, "#/ajustes"); pg.wait_for_selector(".temas"); pg.click("[data-t=%s]" % tema); pg.wait_for_timeout(600)
            pg.screenshot(path=SAIDA / ("40-ajustes-%s.png" % tema)); ir(pg, "#/mesa"); pg.wait_for_timeout(700); pg.screenshot(path=SAIDA / ("41-mesa-%s.png" % tema))
        ver("tema fica na conta", pg.evaluate("fetch('/api/state').then(r=>r.json()).then(r=>r.user.prefs.theme)") == "macadamia")
        est = pg.context.storage_state()
        andares(b, est); favoritas(b, est); segurar(b, est)
        for nome, w, h, t in (("bem-estreito", 320, 620, True), ("deitado", 820, 375, True), ("deitado-pequeno", 640, 340, True), ("pc", 1366, 768, False), ("tablet", 834, 1112, True)):
            q = pagina(b, w, h, t, storage_state=est); q.goto(U); q.wait_for_selector(".ficha h2"); q.wait_for_timeout(700); q.screenshot(path=SAIDA / ("50-%s-mesa.png" % nome))
            for cid in CAMS:
                ir(q, "#/camera/" + cid); camera_pronta(q, cid); q.wait_for_timeout(300); ver(nome + " " + cid, vaza(q) == [], vaza(q))
                if cid in ("solara", "fitacam", "festa", "estudio", "lambe", "cassete", "cartucho", "astigmatica", "cordel", "datilografa") or cid in CAMS[19:]:
                    q.screenshot(path=SAIDA / ("51-%s-%s.png" % (nome, cid)))
            q.context.close()

        # EV pelo proprio aparelho: um que obedece e um que aceita e nao faz nada. Nos dois o visor tem de ficar claro
        for obedece in (True, False):
            q = b.new_context(viewport={"width": 412, "height": 820}, storage_state=est, has_touch=True, is_mobile=True).new_page()
            q.on("pageerror", lambda e: erros.append(str(e)))
            q.add_init_script("""window.__hw=0;window.__ped=[];navigator.mediaDevices.getUserMedia=async()=>{const c=document.createElement('canvas');c.width=640;c.height=480;const x=c.getContext('2d');
              setInterval(()=>{const g=%s?2**(window.__hw/2.2):1;for(let i=0;i<8;i++){const v=Math.min(255,(60+i*12)*g);x.fillStyle=`rgb(${v},${v},${v})`;x.fillRect(i*80,0,80,480)}},33);
              const s=c.captureStream(30),t=s.getVideoTracks()[0];t.getCapabilities=()=>({torch:true,exposureCompensation:{min:-2,max:2,step:1/6}});t.applyConstraints=async o=>{const a=o.advanced[0];window.__ped.push(a);if('exposureCompensation'in a)window.__hw=a.exposureCompensation;else window.__hw=0};return s}""" % ("true" if obedece else "false"))
            q.goto(U + "/#/camera/nocta"); camera_pronta(q, "nocta"); q.wait_for_timeout(700)
            ver("flash do aparelho aparece e cabe junto do EV", q.locator(".flash").is_visible() and vaza(q) == [], vaza(q))
            l0 = q.evaluate(LUZ); q.click(".camera .ev"); q.wait_for_timeout(700); q.locator(".dial").focus()
            for _ in range(6):
                q.keyboard.press("ArrowRight")
            q.wait_for_timeout(300); l1 = q.evaluate(LUZ); q.wait_for_timeout(2600); l2 = q.evaluate(LUZ)
            pedido = max(a.get("exposureCompensation", 0) for a in q.evaluate("window.__ped"))
            ver("aparelho %s: pediu +2, clareou na hora e continuou claro" % ("obedece" if obedece else "ignora"), pedido == 2 and l1 > l0 + 15 and abs(l2 - l1) < 16 and q.evaluate("window.__hw") == (2 if obedece else 0), (pedido, l0, l1, l2, q.evaluate("window.__hw")))
            if obedece:
                q.click(".flash"); q.click(".disparo"); q.wait_for_timeout(1500)
                ver("acender o flash nao apaga o EV do aparelho", any(a.get("torch") and a.get("exposureCompensation") == 2 for a in q.evaluate("window.__ped")) and q.evaluate("window.__hw") == 2, q.evaluate("window.__ped"))
            q.context.close()

        # camera bloqueada: explica e deixa usar foto do aparelho
        q = b.new_context(viewport={"width": 412, "height": 820}, storage_state=est, has_touch=True, is_mobile=True).new_page()
        q.add_init_script("navigator.mediaDevices.getUserMedia=()=>Promise.reject(new DOMException('x','NotAllowedError'))")
        q.goto(U + "/#/camera/festa"); q.wait_for_selector(".recado.on"); q.wait_for_timeout(1500)
        q.screenshot(path=SAIDA / "60-bloqueada.png")
        ver("camera bloqueada explica", "Libere a permissão" in q.inner_text(".recado"))
        espera_itens(q, 1); n = len(itens(q)); q.set_input_files("#camera input[type=file]", str(SAIDA / "foto-solara.jpg"))
        ver("revela foto do celular", len(espera_itens(q, n + 1)) == n + 1)
        b.close()
    log = (D / "sv.log").read_text()
    ver("servidor sem erro interno", "Traceback" not in log, log[-800:])
    ver("pagina sem erro de JS", not erros, str(erros[:5]))
finally:
    sv.kill()
print("%d OK / %d FALHA   telas em %s" % (OK, FALHA, SAIDA))
sys.exit(1 if FALHA else 0)
