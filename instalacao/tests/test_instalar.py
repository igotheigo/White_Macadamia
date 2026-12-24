"""Testa o instalador (cenarios, colagem no terminal e, com --mutar, estragos de proposito). Uso: python test_instalar.py [--mutar]"""
import os
import pty
import re
import select
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import falsos  # noqa: E402

INST = Path(__file__).resolve().parent.parent
BLOCO = (INST / "macadamia-bloco.txt").read_text()
REV = re.search(r"^REV=(\w+)$", BLOCO, re.M)[1]
RAIZ = Path(tempfile.mkdtemp())
TGZ = RAIZ / "ok.tgz"
subprocess.run(["git", "-C", str(INST.parent), "archive", "--format=tar.gz", "--prefix=White_Macadamia-%s/" % REV, "-o", str(TGZ), REV], check=True)
OUTRO = "https://vm1.taila.ts.net:8443 (tailnet only)\n|-- / proxy http://100.80.17.50:8222\nhttps://vm1.taila.ts.net:10443 (tailnet only)\n|-- / proxy http://100.80.17.50:8097\n"


class Vm:
    n = 0

    def __init__(self, serve=OUTRO, sem=()):
        Vm.n += 1
        self.d = RAIZ / ("vm%d" % Vm.n)
        falsos.instala(self.d / "bin", sem)
        self.est = self.d / "est"
        self.est.mkdir()
        (self.est / "serve").write_text(serve)
        (self.est / "chamadas").write_text("")
        (self.d / "tmp").mkdir()
        self.base = self.d / "root" / "white-macadamia"
        self.base.parent.mkdir()

    def env(self, **k):
        return dict({"PATH": "%s:%s" % (self.d / "bin", self.d / "bin2"), "HOME": str(self.d), "TMPDIR": str(self.d / "tmp"), "F_EST": str(self.est), "F_TGZ": str(TGZ), "WM_BASE": str(self.base), "TERM": "dumb", "LC_ALL": "C.UTF-8"}, **k)

    def roda(self, bloco=None, **k):
        r = subprocess.run(["bash", "--norc", "--noprofile"], input=bloco or BLOCO_ATUAL, env=self.env(**k), capture_output=True, text=True, timeout=60)
        self.saida = r.stdout + r.stderr
        return self.saida

    def serve(self):
        return (self.est / "serve").read_text()

    def chamou(self, t):
        return t in (self.est / "chamadas").read_text()

    def sobras(self):
        return [p.name for p in (self.d / "tmp").iterdir()]

    def intacta(self):
        return not self.base.exists() and self.serve() == OUTRO and not (self.est / "rodando").exists()


BLOCO_ATUAL = BLOCO


def cenarios():
    r = []

    def ver(nome, cond, extra=""):
        r.append((nome, bool(cond), extra))
    v = Vm()
    s = v.roda()
    ver("1a vez: pronto com https", "PRONTO: White Macadamia no ar em https://vm1.taila.ts.net:11443" in s and "PRIMEIRO acesso" in s, s)
    ver("arquivos gravados", (v.base / "app/app.py").exists() and (v.base / "app/static/js/camera.js").exists() and (v.base / "data").is_dir())
    cp = (v.base / "app/docker-compose.yml").read_text() if (v.base / "app/docker-compose.yml").exists() else ""
    ver("porta so no Tailscale e dados fora da imagem", '"100.80.17.50:8098:8090"' in cp and "%s/data:/data" % v.base in cp and "network_mode: bridge" in cp, cp)
    ver("outros enderecos https intactos", v.serve().startswith(OUTRO) and "mudou" not in s, v.serve())
    ver("copia do serve anterior", any("tailscale-serve.bak" in p.name for p in v.base.glob("*.txt")))
    ver("limpa o temporario", v.sobras() == [], v.sobras())
    ver("docker nunca le o bloco", not (v.est / "stdin_aberto").exists())
    (v.base / "data/macadamia.db").write_text("contas")
    (v.est / "chamadas").write_text("")
    s = v.roda()
    ver("2a vez: nada a fazer", "Nada a fazer" in s and not v.chamou(" up ") and not v.chamou("--bg --https") and "Para desfazer" not in s, s)
    # atualizar
    (v.base / "app/app.py").write_text("# VERSAO_ANTIGA\n")
    s = v.roda(F_PORTAS="8108")
    ver("atualiza, mesma porta, fotos intactas", "PRONTO" in s and "VERSAO_ANTIGA" not in (v.base / "app/app.py").read_text() and (v.base / "data/macadamia.db").read_text() == "contas" and v.serve().count("11443") == 1, s)
    ver("guarda a versao anterior e ensina a voltar", len(list(v.base.glob("app.bak-*"))) == 1 and "mv %s" % next(v.base.glob("app.bak-*"), "x") in s and "apaga tambem" not in s, s)
    for f in ("F_UPFALHA", "F_MUDO"):
        for p in v.base.glob("app.bak-*"):
            shutil.rmtree(p)
        (v.base / "app/app.py").write_text("# VERSAO_ANTIGA\n")
        s = v.roda(**{f: "1"})
        ver("atualizacao falha (%s): volta a anterior" % f, "ERRO" in s and "PRONTO" not in s and (v.base / "app/app.py").exists() and "VERSAO_ANTIGA" in (v.base / "app/app.py").read_text() and (v.base / "data/macadamia.db").exists()
            and (v.est / "rodando").exists() and not list(v.base.glob("app.bak-*")), s)
    # desfazer de verdade
    v = Vm()
    s = v.roda()
    cmds = "\n".join(x.strip() for x in s.split("Para desfazer:")[-1].splitlines() if x.startswith("  ") and "(isso" not in x).replace("cd /root;", "cd /;")
    subprocess.run(["bash", "-c", cmds], env=v.env(), stdin=subprocess.DEVNULL, capture_output=True)
    ver("comandos de desfazer deixam tudo como antes", v.intacta(), cmds + v.serve())
    # falhas antes de mexer
    for nome, k, sem, msg in (("sem internet", {"F_SEMREDE": "1"}, (), "nao consegui baixar"), ("sem compose", {"F_SEMCOMPOSE": "1"}, (), "docker compose nao encontrado"), ("sem docker", {}, ("docker",), "docker nao encontrado"),
                              ("sem tailscale", {}, ("tailscale",), "tailscale nao encontrado"), ("tailscale antigo", {"F_TSVELHO": "1"}, (), "Tailscale e antigo"), ("sem nome no tailscale", {"F_SEMNOME": "1"}, (), "nao achei o nome"),
                              ("disco cheio", {"F_LIVRE": "3000000"}, (), "livres no disco"), ("portas todas em uso", {"F_PORTAS": "8098 8108 8118 8128"}, (), "todas em uso")):
        v = Vm(sem=sem)
        s = v.roda(**k)
        ver(nome + ": para sem mexer", "ERRO" in s and msg in s and "Nada foi alterado" in s and "PRONTO" not in s and v.intacta() and v.sobras() == [], s)
    for nome, muda in (("arquivo trocado", lambda d: (d / "servidor/app.py").write_text("x=1\n")), ("arquivo a mais", lambda d: (d / "servidor/static/extra.js").write_text("x")), ("arquivo faltando", lambda d: (d / "servidor/static/sw.js").unlink())):
        t = Path(tempfile.mkdtemp(dir=RAIZ))
        subprocess.run(["tar", "xzf", str(TGZ), "-C", str(t)], check=True)
        muda(next(t.iterdir()))
        subprocess.run(["tar", "czf", str(t / "r.tgz"), "-C", str(t), next(p.name for p in t.iterdir() if p.is_dir())], check=True)
        v = Vm()
        s = v.roda(F_TGZ=str(t / "r.tgz"))
        ver(nome + ": recusa", "ERRO" in s and "Nada foi alterado" in s and v.intacta(), s)
    # portas
    v = Vm()
    s = v.roda(F_PORTAS="8098 11443 80981")
    ver("porta em uso: usa a proxima", "PRONTO" in s and ":12443" in s and "8108:8090" in (v.base / "app/docker-compose.yml").read_text(), s)
    v = Vm()
    s = v.roda(F_PORTAS="80980 18098")
    ver("porta parecida nao conta como ocupada", "PRONTO" in s and "8098:8090" in (v.base / "app/docker-compose.yml").read_text(), s)
    v = Vm(serve=OUTRO + "https://vm1.taila.ts.net:11443 (tailnet only)\n|-- / proxy http://100.80.17.50:80981\n")
    s = v.roda()
    ver("https ja usado por outro servico: usa a proxima", "PRONTO" in s and ":12443" in s and "11443 (tailnet" in v.serve(), s)
    # falhas depois de comecar (1a instalacao): nada fica
    for f in ("F_UPFALHA", "F_MUDO"):
        v = Vm()
        s = v.roda(**{f: "1"})
        ver("1a instalacao falha (%s): nada fica" % f, "ERRO" in s and "Deixei a VM como estava" in s and v.intacta() and v.sobras() == [], s)
    # https
    for f in ("F_SEMCERT", "F_RECUSA"):
        v = Vm()
        s = v.roda(**{f: "1"})
        ver("https falha (%s): servico fica, serve volta, explica" % f, "ATENCAO" in s and "PRONTO" not in s and "HTTPS Certificates" in s and v.serve() == OUTRO and (v.est / "rodando").exists() and "serve --https=" not in s, s)
        (v.est / "chamadas").write_text("")
        s = v.roda()
        ver("colar de novo liga so o https (%s)" % f, "PRONTO" in s and not v.chamou(" up ") and "11443" in v.serve(), s)
    v = Vm()
    v.roda()
    s = v.roda(F_SEMCERT="1")
    ver("https existente fora do ar: avisa e nao remove", "ATENCAO" in s and "nao respondeu" in s and "11443" in v.serve(), s)
    v = Vm()
    s = v.roda(F_ESTRAGA="1")
    ver("avisa se outro endereco sumiu", "ja existia no 'tailscale serve' mudou" in s, s)
    v = Vm(serve="")
    s = v.roda()
    ver("primeiro https da VM", "PRONTO" in s and "mudou" not in s, s)
    return r


def cola(v, texto, colado, cr):
    pid, fd = pty.fork()
    if pid == 0:
        os.chdir(v.d)
        os.execve("/bin/bash", ["bash", "--norc", "--noprofile", "-i"], v.env(PS1="$ "))
    t = texto.replace("\n", "\r") if cr else texto
    b = (("\x1b[200~" + t.rstrip("\r\n") + "\x1b[201~\r") if colado else t).encode()
    time.sleep(0.4)
    out, i, fim = b"", 0, time.time() + 60
    while time.time() < fim:
        rl, wl, _ = select.select([fd], [fd] if i < len(b) else [], [], 0.3)
        if rl:
            try:
                out += os.read(fd, 65536)
            except OSError:
                break
        if wl:
            i += os.write(fd, b[i:i + 512])
        if i >= len(b) and not rl and (b"\nPara desfazer:" in out.replace(b"\r", b"") and b"(isso apaga" in out.split(b"Para desfazer:")[-1]):
            break
    os.write(fd, b"\recho VIVA$((40+2))\r")
    time.sleep(0.5)
    while select.select([fd], [], [], 0.3)[0]:
        try:
            out += os.read(fd, 65536)
        except OSError:
            break
    os.close(fd)
    os.waitpid(pid, 0)
    return out.decode(errors="replace")


def mutacoes():
    M = [("sha256sum --quiet -c", "true --quiet -c"), ('[ "$N" -eq "$M" ]', "true"), ("| grep -q white-macadamia; }\n\nNOVO", "; true; }\n\nNOVO"), ('rm -rf "$BASE"; echo "Deixei', 'echo "Deixei'), ('mv "$BK" "$BASE/app"; fi', ":; fi"),
         ('- "$IP:$PORT:8090"', '- "$PORT:8090"'), ("network_mode: bridge", "privileged: false"), ("$BASE/data:/data", "/tmp/data:/data"), ('grep -Eq "[:.]$1\\$"', 'grep -Eq "[:.]$1"'), ('if ocupada "$P"; then continue; fi; PORT=$P', "PORT=$P"),
         ('if grep -q "ts\\.net:$P\\b" "$TMP/antes.txt"; then continue; fi', ":"), ('else tailscale serve --https="$S" off < /dev/null > /dev/null 2>&1; LIGOU=0; fi', "else :; fi"), ("trap 'rm -rf \"$TMP\"' EXIT", ":"), ("-ge 4 ]", "-ge 0 ]"),
         ('&& [ -n "$RUNNING" ]; then (cd', '&& [ -z "$RUNNING" ]; then (cd'), ("$NF==alvo", "index($NF,alvo)==9"), ("exit 0; fi\n  echo \"PRONTO", ":; fi\n  echo \"PRONTO"), ('if [ -z "$PORT" ]; then\n', "if true; then PORT=\"\"\n"),
         ('cp "$TMP/antes.txt" "$BASE/', 'cp "$TMP/antes.txt" "/dev/null" #"$BASE/'), ("up -d --build < /dev/null > \"$TMP/up.log\"", "up -d --build > \"$TMP/up.log\""), ("if [ \"$OK\" = 1 ]; then :; else\n", "if true; then :; else\n"), ("grep -q -- '--bg'", "grep -q ."),
         ('echo "  tailscale serve --https=$S off"', ":"), ("down --rmi local; cd /root; rm -rf $BASE", "down --rmi local"), ("s#^https://[^:/]*:\\([0-9]*\\).*#\\1#p", "s#^x##p"), ("if grep -q '^https://' \"$TMP/antes.txt\"; then", "if false; then")]
    global BLOCO_ATUAL
    pegas = 0
    for a, b in M:
        if a not in BLOCO:
            print("MUTACAO SEM ALVO:", a)
            continue
        BLOCO_ATUAL = BLOCO.replace(a, b, 1)
        if subprocess.run(["bash", "-n"], input=BLOCO_ATUAL, text=True, capture_output=True).stderr:
            print("MUTACAO COM ERRO DE SINTAXE:", a)
            continue
        try:
            ruins = [n for n, ok, _ in cenarios() if not ok]
        except (OSError, subprocess.SubprocessError) as e:      # o cenario nem conseguiu seguir
            ruins = [str(e)]
        pegas += bool(ruins)
        if not ruins:
            print("ESCAPOU:", a)
    BLOCO_ATUAL = BLOCO
    print("mutacoes pegas: %d/%d" % (pegas, len(M)))
    return pegas == len(M)


try:
    res = cenarios()
    for colado in (False, True):
        for cr in (False, True):
            v = Vm()
            s = cola(v, BLOCO, colado, cr)
            res.append(("colar no terminal (colado=%s cr=%s)" % (colado, cr), "PRONTO: White Macadamia no ar" in s and "VIVA42" in s and (v.base / "app/app.py").exists() and "command not found" not in s and not (v.est / "stdin_aberto").exists(), s[-1500:]))
    for n, ok, x in res:
        if not ok:
            print("FALHA:", n, "\n", x[-1200:])
    ruim = sum(not ok for _, ok, _ in res)
    print("%d OK / %d FALHA" % (len(res) - ruim, ruim))
    bom = not ruim and ("--mutar" not in sys.argv or mutacoes())
finally:
    shutil.rmtree(RAIZ, ignore_errors=True)
sys.exit(0 if bom else 1)
