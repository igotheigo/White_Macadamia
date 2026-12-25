"""White Macadamia - servidor.

As fotos e os videos sao feitos no NAVEGADOR (filtro ao vivo, no aparelho). O servidor cuida de contas,
galeria privada de cada pessoa, limite de espaco e do video que chega em pedacos enquanto e gravado.
O administrador cria contas e ve quanto cada uma ocupa, mas NUNCA ve as fotos dos outros: nao existe rota para isso.
"""
import io
import json
import os
import re
import secrets
import shutil
import sqlite3
import subprocess
import sys
import threading
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

from flask import Flask, abort, g, jsonify, request, send_file, send_from_directory, session
from PIL import Image, ImageOps
from werkzeug.exceptions import HTTPException
from werkzeug.security import check_password_hash, generate_password_hash

HERE = Path(__file__).resolve().parent
USER_RE = re.compile(r"^[a-z0-9_.-]{3,32}$")
ID_RE = re.compile(r"^[0-9a-f]{20}$")
CAMERAS = {"solara": "Solara-35", "nocta": "Nocta-M", "festa": "Festa-27", "instanta": "Instanta-70",
           "ciberlux": "Ciberlux-3.2", "fitacam": "Fitacam-88", "bobina": "Bobina-8", "pixelito": "Pixelito-4",
           "lambe": "Lambe-lambe-21", "lunar": "Lunar-69", "ferrotipo": "Ferrotipo-56", "fecula": "Fecula-07", "disquete": "Disquete-97",
           "cassete": "Cassete-87", "estudio": "Estudio-74", "cartucho": "Cartucho-16", "astigmatica": "Astigmatica", "cordel": "Cordel", "datilografa": "Datilografa",
           "cupom": "Cupom", "lata": "Lata", "flip": "Flip-2005", "radio": "Radioamadora", "duas": "Duas-Cores-22", "mateira": "Mateira", "telona": "Telona",
           "azulejo": "Azulejo", "itinerario": "Itinerario", "automato": "Automato",
           "espiral": "Espiral", "redonda": "Instanta-Redonda", "tintas": "Duas-Tintas", "destaca": "Destacavel-63", "miuda": "Miuda-98", "trocada": "Trocada-94", "fitinha": "Fitinha-2001", "monoculo": "Monoculo"}
THEMES = ("macadamia", "branco", "preto")
GB = 1024 ** 3
MAX_FOTO = 40 * 1024 * 1024
MAX_PEDACO = 48 * 1024 * 1024
FOLGA_DISCO = 2 * GB          # nunca enche o disco da VM: para de aceitar antes disso
LIXEIRA_S = 24 * 3600         # apagada: da para desfazer; some de vez depois disso
ABANDONADO_S = 15 * 60        # video sem pedaco novo por esse tempo: o celular caiu; salva o que chegou
SCHEMA = """
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, pw_hash TEXT NOT NULL,
  is_admin INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1,
  quota INTEGER NOT NULL DEFAULT 0,          -- limite de espaco em bytes (0 = sem limite)
  epoch INTEGER NOT NULL DEFAULT 1,          -- sobe quando a senha muda: derruba os aparelhos que estavam dentro
  prefs TEXT NOT NULL DEFAULT '{}', created_at REAL NOT NULL, last_seen REAL NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS media(
  id TEXT PRIMARY KEY, user_id INTEGER NOT NULL, kind TEXT NOT NULL, camera TEXT NOT NULL,
  ext TEXT NOT NULL, mime TEXT NOT NULL, state TEXT NOT NULL,      -- gravando, preparando, pronto, falhou
  size INTEGER NOT NULL DEFAULT 0, width INTEGER NOT NULL DEFAULT 0, height INTEGER NOT NULL DEFAULT 0,
  duration REAL NOT NULL DEFAULT 0, chunks INTEGER NOT NULL DEFAULT 0,
  taken_at REAL NOT NULL, touched_at REAL NOT NULL, deleted_at REAL NOT NULL DEFAULT 0, client_key TEXT NOT NULL DEFAULT '');
CREATE INDEX IF NOT EXISTS media_dono ON media(user_id, deleted_at, taken_at);
"""


def fuso(name):
    try:
        from zoneinfo import ZoneInfo
        return ZoneInfo(name)
    except Exception:
        return timezone(timedelta(hours=-3))


def ffmpeg_exe():
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return None


def com_exif(jpeg, camera, when, tz):
    """Poe data e nome da camera no JPEG sem recomprimir (a galeria do celular ordena por essa data)."""
    ex = Image.Exif()
    d = datetime.fromtimestamp(when, tz).strftime("%Y:%m:%d %H:%M:%S")
    ex[0x010F], ex[0x0110], ex[0x0131], ex[0x0132] = "White Macadamia", CAMERAS[camera].replace("-", " "), "White Macadamia", d
    ifd = ex.get_ifd(0x8769)
    ifd[0x9003] = ifd[0x9004] = d
    raw = ex.tobytes()
    if not raw.startswith(b"Exif\0\0"):
        raw = b"Exif\0\0" + raw
    return jpeg[:2] + b"\xff\xe1" + (len(raw) + 2).to_bytes(2, "big") + raw + jpeg[2:]


def create_app(config=None):
    app = Flask(__name__, static_folder=None)
    app.config.update(DATA=os.environ.get("WM_DATA", "/data"), TZ=os.environ.get("WM_TZ", "America/Fortaleza"),
                      TAREFAS=os.environ.get("WM_TAREFAS", "0") == "1", SYNC=False, FOLGA=FOLGA_DISCO)
    app.config.update(config or {})
    data = Path(app.config["DATA"])
    midia = data / "midia"
    midia.mkdir(parents=True, exist_ok=True)
    tz = fuso(app.config["TZ"])
    key = data / "secret.key"
    if not key.exists():
        key.write_text(secrets.token_hex(32))
        os.chmod(key, 0o600)
    app.secret_key = key.read_text().strip()
    app.config.update(SESSION_COOKIE_NAME="wm", SESSION_COOKIE_HTTPONLY=True, SESSION_COOKIE_SAMESITE="Lax",
                      PERMANENT_SESSION_LIFETIME=90 * 86400, MAX_CONTENT_LENGTH=MAX_PEDACO + 65536)
    fails, glock, travas = {}, threading.Lock(), {}
    falso = generate_password_hash(secrets.token_hex(8))

    # ---------------- banco ----------------
    def abrir():
        c = sqlite3.connect(str(data / "macadamia.db"), timeout=20)
        c.row_factory = sqlite3.Row
        return c

    def db():
        if "db" not in g:
            g.db = abrir()
        return g.db

    @app.teardown_appcontext
    def fechar(_e):
        d = g.pop("db", None)
        if d is not None:
            d.close()

    c0 = abrir()
    c0.executescript(SCHEMA)
    c0.execute("PRAGMA journal_mode=WAL")
    c0.commit()
    c0.close()

    def setting(k, default=""):
        r = db().execute("SELECT value FROM settings WHERE key=?", (k,)).fetchone()
        return r["value"] if r else default

    # ---------------- comum ----------------
    @app.errorhandler(HTTPException)
    def erro(e):
        return jsonify({"error": e.description, "code": e.code}), e.code

    @app.errorhandler(Exception)
    def erro_interno(e):
        app.logger.exception("erro interno")
        return jsonify({"error": "O servidor teve um problema. Tente de novo.", "code": 500}), 500

    @app.before_request
    def csrf():
        if request.method not in ("GET", "HEAD", "OPTIONS") and request.headers.get("X-WM") != "1":
            abort(403, "Pedido recusado.")

    @app.after_request
    def cabecalhos(r):
        r.headers.setdefault("X-Content-Type-Options", "nosniff")
        r.headers.setdefault("Referrer-Policy", "same-origin")
        r.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
        if request.path.startswith("/api/"):
            r.headers["Cache-Control"] = "no-store"
        return r

    def corpo():
        j = request.get_json(silent=True)
        if not isinstance(j, dict):
            abort(400, "Pedido inválido.")
        return j

    def trava(k):
        with glock:
            return travas.setdefault(k, threading.Lock())

    # ---------------- contas ----------------
    def atual():
        if "eu" in g:
            return g.eu
        g.eu = None
        uid = session.get("uid")
        if uid:
            u = db().execute("SELECT * FROM users WHERE id=?", (uid,)).fetchone()
            if u and u["active"] and u["epoch"] == session.get("ep"):
                g.eu = u
                if time.time() - u["last_seen"] > 600:
                    db().execute("UPDATE users SET last_seen=? WHERE id=?", (time.time(), uid))
                    db().commit()
            else:
                session.clear()
        return g.eu

    def preciso():
        u = atual()
        if u is None:
            abort(401, "Entre na sua conta.")
        return u

    def preciso_adm():
        u = preciso()
        if not u["is_admin"]:
            abort(403, "Só o administrador pode fazer isso.")
        return u

    def nome_ok(n):
        n = n.strip().lower() if isinstance(n, str) else ""
        if not USER_RE.match(n):
            abort(400, "Usuário: de 3 a 32 letras sem acento, números, ponto, hífen ou sublinhado.")
        return n

    def senha_ok(p):
        if not isinstance(p, str) or len(p) < 6:
            abort(400, "A senha precisa ter pelo menos 6 caracteres.")
        if len(p) > 200:
            abort(400, "Senha longa demais.")
        return p

    def limite_ok(v):
        """Limite em GB vindo da tela (0 = sem limite)."""
        if isinstance(v, bool) or not isinstance(v, (int, float)) or not 0 <= v <= 100000:
            abort(400, "Limite de espaço inválido.")
        return int(v * GB)

    def criar(nome, senha, adm=False, quota=0):
        nome, senha = nome_ok(nome), senha_ok(senha)
        try:
            cur = db().execute("INSERT INTO users(username,pw_hash,is_admin,quota,created_at) VALUES(?,?,?,?,?)",
                               (nome, generate_password_hash(senha), int(adm), quota, time.time()))
        except sqlite3.IntegrityError:
            abort(409, "Esse usuário já existe.")
        db().commit()
        return cur.lastrowid

    def entrar(uid):
        ep = db().execute("SELECT epoch FROM users WHERE id=?", (uid,)).fetchone()["epoch"]
        session.clear()
        session.update(uid=uid, ep=ep)
        session.permanent = True
        g.pop("eu", None)

    def usado(uid):
        return db().execute("SELECT COALESCE(SUM(size),0) s FROM media WHERE user_id=? AND deleted_at=0", (uid,)).fetchone()["s"]

    def publico(u):
        return {"id": u["id"], "username": u["username"], "is_admin": bool(u["is_admin"]), "active": bool(u["active"]),
                "quota": u["quota"], "used": usado(u["id"]), "prefs": json.loads(u["prefs"] or "{}")}

    def tem_conta():
        return db().execute("SELECT 1 FROM users LIMIT 1").fetchone() is not None

    @app.get("/healthz")
    def healthz():
        db().execute("SELECT 1")
        return jsonify({"ok": True, "app": "white-macadamia"})

    @app.get("/api/state")
    def state():
        u = atual()
        return jsonify({"setup_needed": not tem_conta(), "user": publico(u) if u else None})

    @app.post("/api/setup")
    def setup():
        with trava("setup"):
            if tem_conta():
                abort(403, "O White Macadamia já foi configurado.")
            j = corpo()
            entrar(criar(j.get("username"), j.get("password"), adm=True))
        return jsonify({"user": publico(preciso())})

    @app.post("/api/login")
    def login():
        j = corpo()
        nome = str(j.get("username") or "").strip().lower()
        ip = (request.headers.get("X-Forwarded-For") or request.remote_addr or "?").split(",")[-1].strip()
        k, agora = (ip, nome), time.time()
        with glock:
            for velho in [x for x, (_, ate) in fails.items() if ate < agora]:
                del fails[velho]
            if fails.get(k, (0, 0))[0] >= 6:
                abort(429, "Muitas tentativas. Espere 5 minutos.")
        u = db().execute("SELECT * FROM users WHERE username=?", (nome,)).fetchone()
        certo = check_password_hash(u["pw_hash"] if u else falso, str(j.get("password") or ""))
        if not (u and certo):
            with glock:
                fails[k] = (fails.get(k, (0, 0))[0] + 1, agora + 300)
            abort(401, "Usuário ou senha incorretos.")
        if not u["active"]:
            abort(403, "Conta desativada. Fale com o administrador.")
        with glock:
            fails.pop(k, None)
        entrar(u["id"])
        return jsonify({"user": publico(preciso())})

    @app.post("/api/logout")
    def logout():
        session.clear()
        return jsonify({"ok": True})

    @app.post("/api/me/password")
    def minha_senha():
        u, j = preciso(), corpo()
        if not check_password_hash(u["pw_hash"], str(j.get("old") or "")):
            abort(400, "A senha atual não confere.")
        db().execute("UPDATE users SET pw_hash=?, epoch=epoch+1 WHERE id=?", (generate_password_hash(senha_ok(j.get("new"))), u["id"]))
        db().commit()
        entrar(u["id"])
        return jsonify({"ok": True})

    @app.patch("/api/me/prefs")
    def prefs():
        u, j = preciso(), corpo()
        p = json.loads(u["prefs"] or "{}")
        if "theme" in j:
            if j["theme"] not in THEMES:
                abort(400, "Tema inválido.")
            p["theme"] = j["theme"]
        for k in ("reduce_motion", "reduce_transparency", "shutter_sound"):
            if k in j:
                p[k] = bool(j[k])
        if "favorites" in j:                        # cameras favoritas, na ordem em que a pessoa marcou
            f = j["favorites"]
            if not isinstance(f, list) or any(not isinstance(c, str) or c not in CAMERAS for c in f):
                abort(400, "Câmera inválida.")
            p["favorites"] = list(dict.fromkeys(f))
        if isinstance(j.get("cameras"), dict):      # ajustes por camera: intensidade, granulado, data, paleta, legenda
            cams = p.setdefault("cameras", {})
            for cid, v in j["cameras"].items():
                if cid not in CAMERAS or not isinstance(v, dict):
                    abort(400, "Câmera inválida.")
                limpo = {}
                for campo in ("mix", "grain", "angle"):
                    if isinstance(v.get(campo), (int, float)) and not isinstance(v[campo], bool):
                        limpo[campo] = round(min(1, max(0, float(v[campo]))), 3)
                if "date" in v:
                    limpo["date"] = bool(v["date"])
                if v.get("palette") in (0, 1, 2, 3) and not isinstance(v["palette"], bool):
                    limpo["palette"] = v["palette"]
                if isinstance(v.get("caption"), str):
                    limpo["caption"] = v["caption"][:40]
                cams[cid] = limpo
        db().execute("UPDATE users SET prefs=? WHERE id=?", (json.dumps(p), u["id"]))
        db().commit()
        return jsonify(p)

    # ---------------- administrador ----------------
    def linha_adm(u):
        n = db().execute("SELECT SUM(kind='foto') f, SUM(kind='video') v FROM media WHERE user_id=? AND deleted_at=0", (u["id"],)).fetchone()
        return {"id": u["id"], "username": u["username"], "is_admin": bool(u["is_admin"]), "active": bool(u["active"]),
                "quota": u["quota"], "used": usado(u["id"]), "photos": n["f"] or 0, "videos": n["v"] or 0,
                "created_at": u["created_at"], "last_seen": u["last_seen"]}

    def alvo(uid):
        u = db().execute("SELECT * FROM users WHERE id=?", (uid,)).fetchone()
        if u is None:
            abort(404, "Conta não encontrada.")
        return u

    @app.get("/api/admin/users")
    def adm_lista():
        preciso_adm()
        d = shutil.disk_usage(data)
        return jsonify({"users": [linha_adm(u) for u in db().execute("SELECT * FROM users ORDER BY is_admin DESC, username")],
                        "disk": {"free": max(0, d.free - app.config["FOLGA"]), "total": d.total}})

    @app.post("/api/admin/users")
    def adm_cria():
        preciso_adm()
        j = corpo()
        uid = criar(j.get("username"), j.get("password"), adm=j.get("is_admin") is True, quota=limite_ok(j.get("quota_gb", 10)))
        return jsonify(linha_adm(alvo(uid))), 201

    @app.patch("/api/admin/users/<int:uid>")
    def adm_muda(uid):
        eu, u, j = preciso_adm(), alvo(uid), corpo()
        if uid == eu["id"] and (j.get("active") is False or j.get("is_admin") is False):
            abort(400, "Você não pode desativar nem tirar o ADM da sua própria conta.")
        if "password" in j:
            db().execute("UPDATE users SET pw_hash=?, epoch=epoch+1 WHERE id=?", (generate_password_hash(senha_ok(j["password"])), uid))
        if "active" in j:
            db().execute("UPDATE users SET active=? WHERE id=?", (int(j["active"] is True), uid))
        if "is_admin" in j:
            db().execute("UPDATE users SET is_admin=? WHERE id=?", (int(j["is_admin"] is True), uid))
        if "quota_gb" in j:
            db().execute("UPDATE users SET quota=? WHERE id=?", (limite_ok(j["quota_gb"]), uid))
        db().commit()
        if uid == eu["id"] and "password" in j:
            entrar(uid)
        return jsonify(linha_adm(alvo(uid)))

    @app.delete("/api/admin/users/<int:uid>")
    def adm_apaga(uid):
        eu, u = preciso_adm(), alvo(uid)
        if uid == eu["id"]:
            abort(400, "Você não pode apagar a sua própria conta.")
        if corpo().get("confirm") != u["username"]:
            abort(400, "Digite o nome do usuário para confirmar.")
        db().execute("DELETE FROM media WHERE user_id=?", (uid,))
        db().execute("DELETE FROM users WHERE id=?", (uid,))
        db().commit()
        shutil.rmtree(midia / str(uid), ignore_errors=True)
        return jsonify({"ok": True})

    # ---------------- fotos e videos ----------------
    def pasta(uid):
        p = midia / str(uid)
        p.mkdir(parents=True, exist_ok=True)
        return p

    def arq(m):
        return midia / str(m["user_id"]) / ("%s.%s" % (m["id"], m["ext"]))

    def mini(m):
        return midia / str(m["user_id"]) / ("%s.mini.jpg" % m["id"])

    def bruto(m):
        return midia / str(m["user_id"]) / ("%s.bruto" % m["id"])

    def meu(mid, estados=("pronto",)):
        u = preciso()
        m = db().execute("SELECT * FROM media WHERE id=? AND user_id=?", (mid, u["id"])).fetchone() if ID_RE.match(mid) else None
        if m is None or (estados and m["state"] not in estados):
            abort(404, "Não encontrei essa foto.")
        return m

    def cabe(u, extra):
        if u["quota"] and usado(u["id"]) + extra > u["quota"]:
            abort(413, "Seu espaço acabou. Apague algumas fotos ou fale com o administrador.")
        if shutil.disk_usage(data).free - extra < app.config["FOLGA"]:
            abort(413, "O servidor está quase sem espaço. Fale com o administrador.")

    def camera_ok(c):
        if c not in CAMERAS:
            abort(400, "Câmera inválida.")
        return c

    def quando(v):
        """Hora da foto vinda do aparelho (ms). Relogio absurdo = hora do servidor."""
        agora = time.time()
        try:
            t = float(v) / 1000
        except (TypeError, ValueError):
            return agora
        return t if 946684800 < t < agora + 86400 else agora

    def item(m):
        return {"id": m["id"], "kind": m["kind"], "camera": m["camera"], "state": m["state"], "size": m["size"], "width": m["width"],
                "height": m["height"], "duration": m["duration"], "taken_at": m["taken_at"], "ext": m["ext"]}

    def repetido(u, chave):
        """Mesmo envio de novo (a resposta se perdeu no caminho): devolve o que ja existe, nao duplica."""
        if not chave:
            return None
        return db().execute("SELECT * FROM media WHERE user_id=? AND client_key=?", (u["id"], chave)).fetchone()

    def grava_mini(img, destino):
        img = ImageOps.exif_transpose(img).convert("RGB")
        img.thumbnail((640, 640), Image.LANCZOS)
        tmp = destino.with_suffix(".tmp")
        img.save(tmp, "JPEG", quality=82)
        os.replace(tmp, destino)

    @app.post("/api/photos")
    def foto_nova():
        u = preciso()
        cam, t = camera_ok(request.args.get("camera")), quando(request.args.get("taken_at"))
        chave = (request.args.get("key") or "")[:64]
        with trava(("u", u["id"])):
            ja = repetido(u, chave)
            if ja:
                return jsonify(item(ja))
            bruta = request.get_data(cache=False)
            if len(bruta) > MAX_FOTO:
                abort(413, "Foto grande demais.")
            cabe(u, len(bruta))
            try:
                img = Image.open(io.BytesIO(bruta), formats=["JPEG"])
                if img.width * img.height > 60_000_000:
                    raise ValueError("grande")
                img.load()
            except Exception:
                abort(400, "Esse arquivo não é uma foto válida.")
            m = {"id": secrets.token_hex(10), "user_id": u["id"], "ext": "jpg"}
            pasta(u["id"])
            final = com_exif(bruta, cam, t, tz)
            grava_mini(img, mini(m))
            arq(m).write_bytes(final)
            db().execute("INSERT INTO media(id,user_id,kind,camera,ext,mime,state,size,width,height,taken_at,touched_at,client_key)"
                         " VALUES(?,?,'foto',?,'jpg','image/jpeg','pronto',?,?,?,?,?,?)",
                         (m["id"], u["id"], cam, len(final), img.width, img.height, t, time.time(), chave))
            db().commit()
        return jsonify(item(meu(m["id"]))), 201

    @app.post("/api/videos")
    def video_novo():
        u, j = preciso(), corpo()
        cam = camera_ok(j.get("camera"))
        mime = str(j.get("mime") or "").split(";")[0]
        if mime not in ("video/mp4", "video/webm"):
            abort(400, "Formato de vídeo não aceito.")
        cabe(u, 1024 * 1024)
        mid, agora = secrets.token_hex(10), time.time()
        ext = mime.split("/")[1]
        pasta(u["id"])
        bruto({"id": mid, "user_id": u["id"]}).write_bytes(b"")
        db().execute("INSERT INTO media(id,user_id,kind,camera,ext,mime,state,width,height,taken_at,touched_at) VALUES(?,?,'video',?,?,?,'gravando',?,?,?,?)",
                     (mid, u["id"], cam, ext, mime, int(j.get("width") or 0), int(j.get("height") or 0), quando(j.get("taken_at")), agora))
        db().commit()
        return jsonify({"id": mid}), 201

    @app.put("/api/videos/<mid>/chunks/<int:n>")
    def video_pedaco(mid, n):
        u = preciso()
        with trava(mid):
            m = meu(mid, ("gravando",))
            if n < m["chunks"]:
                return jsonify({"next": m["chunks"]})       # ja tinha chegado: a resposta e que se perdeu
            if n > m["chunks"]:
                return jsonify({"error": "Faltou um pedaço.", "code": 409, "next": m["chunks"]}), 409
            b = request.get_data(cache=False)
            cabe(u, len(b))
            with open(bruto(m), "r+b") as f:
                f.truncate(m["size"])                        # resto de um pedaco que falhou no meio
                f.seek(m["size"])
                f.write(b)
            db().execute("UPDATE media SET size=size+?, chunks=chunks+1, touched_at=? WHERE id=?", (len(b), time.time(), mid))
            db().commit()
        return jsonify({"next": n + 1})

    @app.post("/api/videos/<mid>/finish")
    def video_fim(mid):
        u, j = preciso(), corpo()
        with trava(mid):
            m = meu(mid, ("gravando", "preparando", "pronto"))
            if m["state"] == "gravando":
                if j.get("chunks") is not None and j["chunks"] != m["chunks"]:
                    return jsonify({"error": "Faltou um pedaço.", "code": 409, "next": m["chunks"]}), 409
                dur = j.get("duration")
                dur = float(dur) if isinstance(dur, (int, float)) and 0 <= dur < 1e6 else 0
                db().execute("UPDATE media SET state='preparando', duration=?, touched_at=? WHERE id=?", (dur, time.time(), mid))
                db().commit()
                if app.config["SYNC"]:
                    preparar(mid)
                else:
                    threading.Thread(target=preparar, args=(mid,), daemon=True).start()
        return jsonify(item(meu(mid, None)))

    def preparar(mid):
        """Reempacota o video sem recomprimir (duracao certa, abre rapido na galeria) e tira a miniatura."""
        c = abrir()
        try:
            m = c.execute("SELECT * FROM media WHERE id=?", (mid,)).fetchone()
            if m is None or m["state"] != "preparando":
                return
            orig, exe, m = bruto(m), ffmpeg_exe(), dict(m)
            dur, estado = m["duration"], "falhou"
            if orig.exists() and orig.stat().st_size > 0:
                ok, som = False, ["-c", "copy"]
                if exe and m["ext"] == "webm":              # H.264 dentro de webm (alguns Chrome): vira mp4, que toda galeria abre
                    info = subprocess.run([exe, "-hide_banner", "-i", str(orig)], capture_output=True, text=True, errors="replace").stderr
                    if re.search(r"Video: h264", info):
                        m["ext"], m["mime"], som = "mp4", "video/mp4", ["-c:v", "copy", "-c:a", "aac", "-b:a", "160k"]
                dest = arq(m)
                tmp = dest.with_name(m["id"] + ".tmp." + m["ext"])
                if exe:
                    cmd = [exe, "-v", "error", "-y", "-fflags", "+genpts", "-i", str(orig), "-map", "0", *som]
                    cmd += (["-movflags", "+faststart"] if m["ext"] == "mp4" else []) + [str(tmp)]
                    try:
                        ok = subprocess.run(cmd, capture_output=True, timeout=1800).returncode == 0 and tmp.stat().st_size > 0
                    except (OSError, subprocess.SubprocessError):
                        ok = False
                if ok:
                    os.replace(tmp, dest)
                    orig.unlink()
                else:
                    tmp.unlink(missing_ok=True)
                    m["ext"] = m["mime"].split("/")[1] if som == ["-c", "copy"] else "webm"
                    m["mime"] = "video/" + m["ext"]
                    dest = arq(m)
                    os.replace(orig, dest)                  # sem reempacotar ainda toca: melhor que perder o video
                estado = "pronto"
                if exe:
                    info = subprocess.run([exe, "-hide_banner", "-i", str(dest)], capture_output=True, text=True, errors="replace").stderr
                    d = re.search(r"Duration: (\d+):(\d+):([\d.]+)", info)
                    if d:
                        dur = int(d[1]) * 3600 + int(d[2]) * 60 + float(d[3])
                    quadro = dest.with_name(m["id"] + ".quadro.jpg")
                    for ss in ("0.4", "0"):
                        subprocess.run([exe, "-v", "error", "-y", "-ss", ss, "-i", str(dest), "-frames:v", "1", str(quadro)], capture_output=True, timeout=120)
                        if quadro.exists() and quadro.stat().st_size:
                            break
                    if quadro.exists():
                        with Image.open(quadro) as q:
                            c.execute("UPDATE media SET width=?, height=? WHERE id=?", (q.width, q.height, mid))
                            grava_mini(q, mini(m))
                        quadro.unlink()
            tam = arq(m).stat().st_size if arq(m).exists() else 0
            c.execute("UPDATE media SET state=?, size=?, duration=?, ext=?, mime=? WHERE id=?", (estado, tam, dur, m["ext"], m["mime"], mid))
            c.commit()
        except Exception:
            app.logger.exception("video %s", mid)
            c.execute("UPDATE media SET state=CASE WHEN ? THEN 'pronto' ELSE 'falhou' END, ext=?, mime=? WHERE id=?", (int(arq(m).exists()), m["ext"], m["mime"], mid))
            c.commit()
        finally:
            c.close()

    @app.get("/api/media")
    def lista():
        u = preciso()
        q, a = "user_id=? AND deleted_at=0 AND state IN ('pronto','preparando')", [u["id"]]
        cam, tipo, antes = request.args.get("camera"), request.args.get("kind"), request.args.get("before")
        if cam:
            q, a = q + " AND camera=?", a + [camera_ok(cam)]
        if tipo in ("foto", "video"):
            q, a = q + " AND kind=?", a + [tipo]
        if antes:
            try:
                t, i = antes.split("_")
                t = float(t)
            except ValueError:
                abort(400, "Página inválida.")
            q, a = q + " AND (taken_at < ? OR (taken_at = ? AND id < ?))", a + [t, t, i]
        r = db().execute("SELECT * FROM media WHERE %s ORDER BY taken_at DESC, id DESC LIMIT 61" % q, a).fetchall()
        mais = len(r) > 60
        r = r[:60]
        return jsonify({"items": [item(m) for m in r], "next": "%r_%s" % (r[-1]["taken_at"], r[-1]["id"]) if mais else None})

    @app.get("/api/media/<mid>")
    def um(mid):
        return jsonify(item(meu(mid, None)))

    @app.get("/media/<mid>/mini")
    def ver_mini(mid):
        m = meu(mid)
        if not mini(m).exists():
            abort(404, "Sem miniatura.")
        r = send_file(mini(m), mimetype="image/jpeg", conditional=True)
        r.headers["Cache-Control"] = "private, max-age=604800"
        return r

    @app.get("/media/<mid>/file")
    def ver_arquivo(mid):
        m = meu(mid)
        nome = "%s_%s.%s" % (CAMERAS[m["camera"]], datetime.fromtimestamp(m["taken_at"], tz).strftime("%Y-%m-%d_%H-%M-%S"), m["ext"])
        r = send_file(arq(m), mimetype=m["mime"], conditional=True, as_attachment=request.args.get("baixar") == "1", download_name=nome)
        r.headers["Cache-Control"] = "private, max-age=604800"
        return r

    def ids():
        l = corpo().get("ids")
        if not isinstance(l, list) or not 0 < len(l) <= 500 or not all(isinstance(i, str) and ID_RE.match(i) for i in l):
            abort(400, "Lista inválida.")
        return l

    def marca(quando_):
        u, l = preciso(), ids()
        n = db().execute("UPDATE media SET deleted_at=? WHERE user_id=? AND id IN (%s)" % ",".join("?" * len(l)), [quando_, u["id"], *l]).rowcount
        db().commit()
        return jsonify({"changed": n, "used": usado(u["id"])})

    @app.post("/api/media/delete")
    def apaga():
        return marca(time.time())

    @app.post("/api/media/restore")
    def restaura():
        return marca(0)

    # ---------------- arrumacao ----------------
    def arrumar():
        """Some de vez com o que foi apagado ha mais de um dia e salva videos que ficaram pela metade."""
        c, agora = abrir(), time.time()
        try:
            for m in c.execute("SELECT * FROM media WHERE deleted_at>0 AND deleted_at<?", (agora - LIXEIRA_S,)).fetchall():
                for p in (arq(m), mini(m), bruto(m)):
                    p.unlink(missing_ok=True)
                c.execute("DELETE FROM media WHERE id=?", (m["id"],))
            presos = c.execute("SELECT id, state FROM media WHERE (state='gravando' AND touched_at<?) OR (state='preparando' AND touched_at<?)",
                               (agora - ABANDONADO_S, agora - 3600)).fetchall()
            for m in presos:
                c.execute("UPDATE media SET state='preparando', touched_at=? WHERE id=?", (agora, m["id"]))
            c.execute("DELETE FROM media WHERE state='falhou'")
            c.commit()
        finally:
            c.close()
        for m in presos:
            preparar(m["id"])

    app.arrumar = arrumar
    if app.config["TAREFAS"]:
        def ciclo():
            c = abrir()                                     # o servico reiniciou no meio de um preparo: refaz
            c.execute("UPDATE media SET touched_at=0 WHERE state='preparando'")
            c.commit()
            c.close()
            while True:
                try:
                    arrumar()
                except Exception:
                    app.logger.exception("arrumar")
                time.sleep(600)
        threading.Thread(target=ciclo, daemon=True).start()

    # ---------------- pagina ----------------
    static = HERE / "static"

    @app.get("/")
    def pagina():
        r = send_from_directory(static, "index.html")
        r.headers["Cache-Control"] = "no-cache"
        return r

    @app.get("/<path:p>")
    def estatico(p):
        r = send_from_directory(static, p)
        r.headers["Cache-Control"] = "no-cache"
        return r

    return app


def nova_senha(nome):
    """docker exec white-macadamia python app.py --nova-senha USUARIO : sorteia uma senha nova e mostra na tela."""
    c = sqlite3.connect(str(Path(os.environ.get("WM_DATA", "/data")) / "macadamia.db"), timeout=20)
    s = "".join(secrets.choice("abcdefghjkmnpqrstuvwxyz23456789") for _ in range(10))
    n = c.execute("UPDATE users SET pw_hash=?, epoch=epoch+1, active=1 WHERE username=?", (generate_password_hash(s), nome.strip().lower())).rowcount
    c.commit()
    print("Senha nova de %s: %s" % (nome, s) if n else "Usuario nao encontrado: %s" % nome)
    return 0 if n else 1


_app = None


def get_app():
    global _app
    if _app is None:
        _app = create_app()
    return _app


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--nova-senha":
        sys.exit(nova_senha(sys.argv[2]))
    get_app().run(host="0.0.0.0", port=int(os.environ.get("PORT", "8090")), threaded=True)
