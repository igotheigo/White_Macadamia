"""Testes do servidor (sem rede, sem navegador). Uso: python testes/test_servidor.py"""
import io
import shutil
import subprocess
import sys
import tempfile
import time
import types
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "servidor"))
from PIL import Image  # noqa: E402

import app as A  # noqa: E402

OK = FALHA = 0
H = {"X-WM": "1"}


def ver(nome, cond, extra=""):
    global OK, FALHA
    if cond:
        OK += 1
    else:
        FALHA += 1
        print("FALHA:", nome, extra)


def jpg(w=300, h=400, cor=(200, 120, 40)):
    b = io.BytesIO()
    Image.new("RGB", (w, h), cor).save(b, "JPEG")
    return b.getvalue()


tmp = Path(tempfile.mkdtemp())
ap = A.create_app({"DATA": str(tmp), "SYNC": True, "FOLGA": 0})


def cli():
    return ap.test_client()


def j(c, m, url, **k):
    h = dict(H, **k.pop("headers", {}))
    return getattr(c, m)(url, headers=h, **k)


adm = cli()
r = adm.get("/api/state").json
ver("primeiro acesso pede configuracao", r["setup_needed"] and r["user"] is None)
ver("sem o cabecalho X-WM recusa", adm.post("/api/setup", json={"username": "igor", "password": "segredo1"}).status_code == 403)
ver("senha curta recusada", j(adm, "post", "/api/setup", json={"username": "igor", "password": "123"}).status_code == 400)
ver("nome ruim recusado", j(adm, "post", "/api/setup", json={"username": "a b", "password": "segredo1"}).status_code == 400)
r = j(adm, "post", "/api/setup", json={"username": "Igor", "password": "segredo1"})
ver("cria o ADM", r.status_code == 200 and r.json["user"]["is_admin"] and r.json["user"]["username"] == "igor")
ver("segundo setup recusado", j(cli(), "post", "/api/setup", json={"username": "x123", "password": "segredo1"}).status_code == 403)

r = j(adm, "post", "/api/admin/users", json={"username": "ana", "password": "senhaana", "quota_gb": 1})
ana_id = r.json["id"]
ver("ADM cria conta", r.status_code == 201 and r.json["quota"] == A.GB and not r.json["is_admin"])
ver("nome repetido", j(adm, "post", "/api/admin/users", json={"username": "ANA", "password": "senhaana"}).status_code == 409)
ver("limite invalido", j(adm, "post", "/api/admin/users", json={"username": "bia", "password": "senhabia", "quota_gb": -1}).status_code == 400)
ana = cli()
ver("sem entrar nao lista", ana.get("/api/media").status_code == 401)
ver("senha errada", j(ana, "post", "/api/login", json={"username": "ana", "password": "x"}).status_code == 401)
ver("ana entra", j(ana, "post", "/api/login", json={"username": "ana", "password": "senhaana"}).status_code == 200)
for m, u in (("get", "/api/admin/users"), ("post", "/api/admin/users"), ("patch", "/api/admin/users/1"), ("delete", "/api/admin/users/1")):
    ver("ana nao usa rota do ADM " + m, j(ana, m, u, json={}).status_code == 403)

# fotos
t = (time.time() - 100) * 1000
r = j(ana, "post", "/api/photos?camera=solara&key=k1&taken_at=%d" % t, data=jpg())
f1 = r.json["id"]
ver("foto salva", r.status_code == 201 and (r.json["width"], r.json["height"]) == (300, 400) and abs(r.json["taken_at"] * 1000 - t) < 2)
r = j(ana, "post", "/api/photos?camera=solara&key=k1", data=jpg())
ver("mesmo envio nao duplica", r.json["id"] == f1 and len(ana.get("/api/media").json["items"]) == 1)
ver("camera invalida", j(ana, "post", "/api/photos?camera=xis", data=jpg()).status_code == 400)
ver("arquivo que nao e foto", j(ana, "post", "/api/photos?camera=solara", data=b"<svg onload=alert(1)>").status_code == 400)
b = io.BytesIO()
Image.new("RGB", (9, 9)).save(b, "PNG")
ver("so aceita JPEG", j(ana, "post", "/api/photos?camera=solara", data=b.getvalue()).status_code == 400)
r = ana.get("/media/%s/file?baixar=1" % f1)
ver("baixa com nome bonito", "attachment" in r.headers["Content-Disposition"] and "Solara-35_20" in r.headers["Content-Disposition"], r.headers.get("Content-Disposition"))
im = Image.open(io.BytesIO(r.data))
im.load()
ver("EXIF com data e camera", im.getexif().get(0x0110) == "Solara 35" and im.getexif().get_ifd(0x8769).get(0x9003, "").startswith("20"))
ver("miniatura", ana.get("/media/%s/mini" % f1).status_code == 200)
# privacidade
ver("ADM nao abre foto da ana", adm.get("/media/%s/file" % f1).status_code == 404 and adm.get("/media/%s/mini" % f1).status_code == 404 and adm.get("/api/media/" + f1).status_code == 404)
ver("ADM nao lista fotos da ana", adm.get("/api/media").json["items"] == [])
ver("ADM nao apaga foto da ana", j(adm, "post", "/api/media/delete", json={"ids": [f1]}).json["changed"] == 0)
ver("ADM ve so o uso", [x for x in adm.get("/api/admin/users").json["users"] if x["username"] == "ana"][0]["photos"] == 1)
ver("sem conta nao abre foto", cli().get("/media/%s/file" % f1).status_code == 401)
# apagar e desfazer
j(ana, "post", "/api/media/delete", json={"ids": [f1]})
ver("apagada some e libera espaco", ana.get("/api/media").json["items"] == [] and ana.get("/api/state").json["user"]["used"] == 0)
j(ana, "post", "/api/media/restore", json={"ids": [f1]})
ver("desfazer devolve", len(ana.get("/api/media").json["items"]) == 1)
j(ana, "post", "/api/media/delete", json={"ids": [f1]})
ap.arrumar()
ver("arrumar nao apaga antes de 1 dia", (tmp / "midia" / str(ana_id) / (f1 + ".jpg")).exists())
A.LIXEIRA_S = -1
ap.arrumar()
A.LIXEIRA_S = 86400
ver("arrumar apaga de vez", not list((tmp / "midia" / str(ana_id)).glob(f1 + "*")) and j(ana, "post", "/api/media/restore", json={"ids": [f1]}).json["changed"] == 0)
# paginas
for i in range(63):
    j(ana, "post", "/api/photos?camera=%s&taken_at=%d" % ("nocta" if i % 2 else "festa", 1.7e12 + (i // 2) * 1000), data=jpg(20, 20))
p1 = ana.get("/api/media").json
p2 = ana.get("/api/media?before=" + p1["next"]).json
todos = [x["id"] for x in p1["items"] + p2["items"]]
ver("paginacao sem pular nem repetir", len(p1["items"]) == 60 and len(todos) == 63 == len(set(todos)) and p2["next"] is None)
ver("filtro por camera", len(ana.get("/api/media?camera=nocta").json["items"]) == 31)

# video em pedacos
ff = A.ffmpeg_exe()
for ext, cod in (("mp4", ["-c:v", "libx264", "-movflags", "frag_keyframe+empty_moov", "-c:a", "aac"]), ("webm", ["-c:v", "libvpx", "-c:a", "libopus"])):
    v = tmp / ("t." + ext)
    subprocess.run([ff, "-v", "error", "-y", "-f", "lavfi", "-i", "testsrc=s=240x320:r=30:d=3", "-f", "lavfi", "-i", "sine=d=3", "-pix_fmt", "yuv420p", "-shortest", *cod, str(v)], check=True)
    raw = v.read_bytes()
    n = max(1, len(raw) // 4)
    ped = [raw[i:i + n] for i in range(0, len(raw), n)]
    vid = j(ana, "post", "/api/videos", json={"camera": "fitacam", "mime": "video/%s;codecs=x" % ext}).json["id"]
    ver("video em gravacao nao aparece", vid not in [x["id"] for x in ana.get("/api/media?kind=video").json["items"]])
    ver("pedaco fora de ordem", j(ana, "put", "/api/videos/%s/chunks/1" % vid, data=ped[1]).status_code == 409)
    for i, p in enumerate(ped):
        ver("pedaco %d" % i, j(ana, "put", "/api/videos/%s/chunks/%d" % (vid, i), data=p).json["next"] == i + 1)
    ver("pedaco repetido nao entra 2x", j(ana, "put", "/api/videos/%s/chunks/0" % vid, data=ped[0]).json["next"] == len(ped))
    ver("outra pessoa nao envia pedaco", j(adm, "put", "/api/videos/%s/chunks/%d" % (vid, len(ped)), data=b"x").status_code == 404)
    ver("fim com pedaco faltando", j(ana, "post", "/api/videos/%s/finish" % vid, json={"chunks": 99}).status_code == 409)
    r = j(ana, "post", "/api/videos/%s/finish" % vid, json={"chunks": len(ped), "duration": 3}).json
    ver("video %s pronto" % ext, r["state"] == "pronto" and 2.8 < r["duration"] < 3.3 and (r["width"], r["height"]) == (240, 320), str(r))
    ver("video toca por partes (Range)", ana.get("/media/%s/file" % vid, headers={"Range": "bytes=0-99"}).status_code == 206)
    ver("miniatura do video", ana.get("/media/%s/mini" % vid).status_code == 200)
    ver("sem sobras", len(list((tmp / "midia" / str(ana_id)).glob(vid + "*"))) == 2)
    if ext == "mp4":   # celular caiu no meio: salva o que chegou
        vid = j(ana, "post", "/api/videos", json={"camera": "fitacam", "mime": "video/mp4"}).json["id"]
        for i, p in enumerate(ped[:3]):
            j(ana, "put", "/api/videos/%s/chunks/%d" % (vid, i), data=p)
        ap.arrumar()
        ver("gravando ha pouco: nao mexe", ana.get("/api/media/" + vid).json["state"] == "gravando")
        A.ABANDONADO_S = -1
        ap.arrumar()
        A.ABANDONADO_S = 900
        r = ana.get("/api/media/" + vid).json
        ver("video pela metade e salvo", r["state"] == "pronto" and r["size"] > 0, str(r))
v = tmp / "h.mkv"    # alguns Chrome gravam H.264 + Opus num webm: tem de virar mp4
subprocess.run([ff, "-v", "error", "-y", "-f", "lavfi", "-i", "testsrc=s=240x320:r=30:d=3", "-f", "lavfi", "-i", "sine=d=3", "-pix_fmt", "yuv420p", "-c:v", "libx264", "-c:a", "libopus", str(v)], check=True)
vid = j(ana, "post", "/api/videos", json={"camera": "bobina", "mime": "video/webm"}).json["id"]
j(ana, "put", "/api/videos/%s/chunks/0" % vid, data=v.read_bytes())
r = j(ana, "post", "/api/videos/%s/finish" % vid, json={"chunks": 1}).json
f = ana.get("/media/%s/file" % vid)
ver("H.264 em webm vira mp4", r["ext"] == "mp4" and r["state"] == "pronto" and 2.8 < r["duration"] < 3.3 and f.mimetype == "video/mp4" and f.data[4:8] == b"ftyp", str(r))
vid = j(ana, "post", "/api/videos", json={"camera": "bobina", "mime": "video/webm"}).json["id"]
j(ana, "put", "/api/videos/%s/chunks/0" % vid, data=b"lixo" * 500)
r = j(ana, "post", "/api/videos/%s/finish" % vid, json={"chunks": 1}).json
ver("video estragado nao derruba nada e fica guardado", r["state"] == "pronto" and r["size"] == 2000 and ana.get("/api/media").status_code == 200, str(r))
ver("formato de video estranho", j(ana, "post", "/api/videos", json={"camera": "fitacam", "mime": "text/html"}).status_code == 400)

# limite de espaco
j(adm, "patch", "/api/admin/users/%d" % ana_id, json={"quota_gb": 0.0001})
ver("limite cheio recusa foto", j(ana, "post", "/api/photos?camera=solara", data=jpg(2000, 2000)).status_code == 413)
j(adm, "patch", "/api/admin/users/%d" % ana_id, json={"quota_gb": 0})
ver("0 = sem limite", j(ana, "post", "/api/photos?camera=solara", data=jpg(2000, 2000)).status_code == 201)
ap.config["FOLGA"] = 10 ** 18
ver("disco quase cheio recusa", j(ana, "post", "/api/photos?camera=solara", data=jpg()).status_code == 413)
ap.config["FOLGA"] = 0

# preferencias
r = j(ana, "patch", "/api/me/prefs", json={"theme": "preto", "save_phone": True, "cameras": {"instanta": {"mix": 3, "angle": .5, "grain": .25, "date": 1, "caption": "x" * 99, "lixo": 1}}}).json
ver("preferencias limpas", r["theme"] == "preto" and "save_phone" not in r and r["cameras"]["instanta"] == {"mix": 1, "angle": .5, "grain": .25, "date": True, "caption": "x" * 40}, str(r))
ver("tema invalido", j(ana, "patch", "/api/me/prefs", json={"theme": "roxo"}).status_code == 400)
r = j(ana, "patch", "/api/me/prefs", json={"favorites": ["telona", "nocta", "telona"]}).json
ver("favoritas: guarda a ordem, sem repetir, e nao mexe no resto", r["favorites"] == ["telona", "nocta"] and r["theme"] == "preto" and "instanta" in r["cameras"], str(r))
for ruim in ("nocta", ["nocta", "kodak"], [["nocta"]], [1], {"nocta": 1}, None):
    ver("favoritas invalidas: %r" % (ruim,), j(ana, "patch", "/api/me/prefs", json={"favorites": ruim}).status_code == 400)
ver("favoritas: recusa nao estraga as que estavam, e sao de cada conta", ana.get("/api/state").json["user"]["prefs"]["favorites"] == ["telona", "nocta"] and "favorites" not in adm.get("/api/state").json["user"]["prefs"])
ver("favoritas: da para tirar todas", j(ana, "patch", "/api/me/prefs", json={"favorites": []}).json["favorites"] == [])

# senhas e contas
ana2 = cli()
j(ana2, "post", "/api/login", json={"username": "ana", "password": "senhaana"})
ver("senha atual errada", j(ana, "post", "/api/me/password", json={"old": "x", "new": "novasenha"}).status_code == 400)
ver("troca a propria senha", j(ana, "post", "/api/me/password", json={"old": "senhaana", "new": "novasenha"}).status_code == 200)
ver("quem trocou continua dentro, outro aparelho sai", ana.get("/api/media").status_code == 200 and ana2.get("/api/media").status_code == 401)
j(adm, "patch", "/api/admin/users/%d" % ana_id, json={"password": "doadmin1"})
ver("ADM troca senha e derruba", ana.get("/api/media").status_code == 401 and j(ana, "post", "/api/login", json={"username": "ana", "password": "doadmin1"}).status_code == 200)
j(adm, "patch", "/api/admin/users/%d" % ana_id, json={"active": False})
ver("desativada sai e nao entra", ana.get("/api/media").status_code == 401 and j(ana, "post", "/api/login", json={"username": "ana", "password": "doadmin1"}).status_code == 403)
ver("ADM nao se desativa nem se apaga", j(adm, "patch", "/api/admin/users/1", json={"active": False}).status_code == 400 and j(adm, "patch", "/api/admin/users/1", json={"is_admin": False}).status_code == 400
    and j(adm, "delete", "/api/admin/users/1", json={"confirm": "igor"}).status_code == 400)
ver("apagar conta pede o nome", j(adm, "delete", "/api/admin/users/%d" % ana_id, json={"confirm": "x"}).status_code == 400)
ver("apaga conta e arquivos", j(adm, "delete", "/api/admin/users/%d" % ana_id, json={"confirm": "ana"}).status_code == 200 and not (tmp / "midia" / str(ana_id)).exists())
z = cli()
cods = [j(z, "post", "/api/login", json={"username": "igor", "password": "nao"}).status_code for _ in range(7)]
ver("6 erros e bloqueia", cods == [401] * 6 + [429], str(cods))
A.os.environ["WM_DATA"] = str(tmp)
out, sys.stdout = sys.stdout, io.StringIO()
rc = A.nova_senha("igor")
txt, sys.stdout = sys.stdout.getvalue(), out
w = cli()
w.environ_base["REMOTE_ADDR"] = "10.0.0.9"
ver("--nova-senha funciona", rc == 0 and j(w, "post", "/api/login", json={"username": "igor", "password": txt.split(": ")[1].strip()}).status_code == 200)
ver("caminho com .. nao escapa", cli().get("/../app.py").status_code == 404 and cli().get("/%2e%2e/app.py").status_code == 404)
ver("healthz", cli().get("/healthz").json["app"] == "white-macadamia")
shutil.rmtree(tmp)
print("%d OK / %d FALHA" % (OK, FALHA))
sys.exit(1 if FALHA else 0)
