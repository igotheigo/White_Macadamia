# shellcheck shell=bash
# White Macadamia - instalacao na VM. Roda dentro do bloco colavel (bash <<'INSTALAR').
REV=9def60be8b3dd63637a1f76a58952ea7d89a94c9
REPO=igotheigo/White_Macadamia
IP=${WM_IP:-100.80.17.50}
BASE=${WM_BASE:-/root/white-macadamia}
PORTAS=${WM_PORTAS:-"8098 8108 8118 8128"}
SEGURAS=${WM_SEGURAS:-"11443 12443 13443 14443"}
NOME=white-macadamia

STAMP=$(date +%Y%m%d-%H%M%S)
echo "== White Macadamia: instalacao =="
for C in docker curl tailscale tar sha256sum; do
  if command -v "$C" >/dev/null 2>&1; then :; else echo "ERRO: $C nao encontrado nesta maquina. Nada foi alterado."; exit 1; fi
done
if docker compose version >/dev/null 2>&1 < /dev/null; then DC="docker compose"
elif command -v docker-compose >/dev/null 2>&1; then DC="docker-compose"
else echo "ERRO: docker compose nao encontrado. Nada foi alterado."; exit 1; fi
if tailscale serve --help 2>&1 < /dev/null | grep -q -- '--bg'; then :; else
  echo "ERRO: este Tailscale e antigo (sem 'tailscale serve --bg'). Atualize o Tailscale e rode de novo. Nada foi alterado."; exit 1; fi
TS=$(tailscale status --json 2>/dev/null < /dev/null | awk '/"Self"/{s=1} s && /"DNSName"/{print; exit}' | sed -e 's/.*"DNSName": *"//' -e 's/[".,]*$//')
if echo "$TS" | grep -Eq '^[a-z0-9-]+\.[a-z0-9-]+\.ts\.net$'; then :; else
  echo "ERRO: nao achei o nome desta maquina no Tailscale (MagicDNS ligado?). Veio: '$TS'. Nada foi alterado."; exit 1; fi
LIVRE=$(df -Pk "$(dirname "$BASE")" 2>/dev/null | awk 'NR==2{print int($4/1048576)}')
if [ "${LIVRE:-0}" -ge 4 ]; then :; else echo "ERRO: so ha ${LIVRE:-0} GB livres no disco (preciso de 4). Nada foi alterado."; exit 1; fi

ocupada() { ss -ltnH 2>/dev/null | awk '{print $4}' | grep -Eq "[:.]$1\$"; }
RUNNING=$(docker ps -q -f "name=^$NOME\$" < /dev/null)
PORT=""
if [ -f "$BASE/app/docker-compose.yml" ]; then PORT=$(sed -n "s/^ *- \"$IP:\([0-9]*\):8090\".*/\1/p" "$BASE/app/docker-compose.yml" | head -1); fi
if [ -z "$PORT" ]; then
  for P in $PORTAS; do if ocupada "$P"; then continue; fi; PORT=$P; break; done
  if [ -z "$PORT" ]; then echo "ERRO: as portas $PORTAS estao todas em uso. Nada foi alterado."; exit 1; fi
elif [ -z "$RUNNING" ] && ocupada "$PORT"; then
  echo "ERRO: a porta $PORT, do White Macadamia, esta em uso por outro servico. Nada foi alterado."; exit 1
fi
TMP=$(mktemp -d)
if [ -d "$TMP" ]; then :; else echo "ERRO: nao consegui criar a pasta temporaria. Nada foi alterado."; exit 1; fi
trap 'rm -rf "$TMP"' EXIT

echo "-- 1/4 baixando o codigo (versao ${REV:0:7}) do GitHub"
if curl -fsSL --max-time 180 -o "$TMP/src.tgz" "https://codeload.github.com/$REPO/tar.gz/$REV" < /dev/null; then :; else
  echo "ERRO: nao consegui baixar do GitHub. Nada foi alterado."; exit 1; fi
mkdir -p "$TMP/src"
tar -xzf "$TMP/src.tgz" -C "$TMP/src" --strip-components=2 --wildcards '*/servidor/*' 2>/dev/null
cat > "$TMP/manifest" <<'MANIFESTO'
08c0972008e9483a11f34cb9a1d5fb1b343cc1ff15505e235b24f73316c16070  Dockerfile
d2a0fcf0bed260f11988ddf06b39a5cf3126e6ebcbf05d9e40afdc1c361beec6  app.py
5d400c666db1c5b674fc20634bd6470daf032bac6481adbf8734c494ef92abf7  requirements.txt
139601798df02932eb6a9ef501db2fb070bf18d5edaf9f92911d5f7fd2892ea6  static/css/base.css
8f495e6f6114f284eda892bf151a182d2bd60005d89d375fdadf0080970ac474  static/css/camera.css
d362fe84595faf0a5d8fb781988cd3cc1334b0e1ca63dd7a1e34e0bffea1ba3e  static/css/mesa.css
f451f71e56161913ca3f68c13f4b5bba8b11df18e19f14db762ccaf9bf614f9d  static/css/telas.css
163a2b400e16916ad3196296c946c526d0efce6baf22a2164269ffc62fb9f671  static/fontes/caveat-LICENSE.txt
d51e2283010e661d9f3dafdc9ff4b82b2ebcb2f7aa43ca48a105f5f68d46cc32  static/fontes/caveat.woff2
6cb8a5e3f60a5b23d1e5fff9b6fa860f0e5d4055a67bb262497c1e8d8fc13b05  static/fontes/madeira-LICENSE.txt
48a110c7fda81f9921a6437e1a813dcea56df5a9f52f778c7b2f2151e36e4f2c  static/fontes/madeira.woff2
537aa64935057b48bf55502bb5662230aa2914fc8fd1d5955a786a3bb2056894  static/fontes/maquina-LICENSE.txt
770493d84cbb753cd0573d0f014550583138f40469d137e310d239593a1949d8  static/fontes/maquina.woff2
b4062430deffbe0c9bf2a212160cc99e05e3ae0c3617d39a2432a1e5e77ef927  static/icones/apple-180.png
98cf3a0b2b3f2b049ae75aee5146a037c5383394d78242904a0a7aa7661477ff  static/icones/icone-192.png
d416ff722a02fbdc041fff19b86da6aac1ac786ac41285e4ee8bd689a79231d8  static/icones/icone-512.png
bf8d4312e7f42cb6ac743f3e40fd7d46e9451b9143ba8337222e307e13ef6a8b  static/icones/icone-mascara-512.png
a4412b96078965f3b1144e9a673210a1cb67903ce0366ebe69956e426911ac86  static/icones/icone.svg
bdac4a45e6125092134d59956634459d8656601b400736bc04b1627405cba45a  static/index.html
ed92d131dbedc79458ba5a7b08a36d255b8866b6c85889553f5fe26cdaddff69  static/js/ajustes.js
b38034120b5ee38df33a8e31ed73e3cb45e68d6e02291e08d5df24e7a0db8eba  static/js/app.js
f1ac4bed4c5c34bb932a205c96e80da684709233de0059b2e6fdfef295e2bb03  static/js/camera.js
681863fd4e74e4a4a8522fa04bc93f1f47e09dd75bc1dd9738c4921925e6ae66  static/js/cameras.js
de1a1f37d92d06d48b7063cc5ad1e6e88e7607f55bcfbfef26d54dd41331d74f  static/js/envio.js
1d23d2147bb15123cf1c47c3e75d9be3be75b724e54deb57281788aae5cf3049  static/js/filtros.js
740d5fe7ac85e2173a8408b6de3b12de5491221f2625ffbbb465d8e06e5c1100  static/js/galeria.js
4f13bc5d95c8baf09eeffdde4e1757589d4990a70c8965a95e572424910f51ab  static/js/mesa.js
2e4421959abc058b023faa024836224bf0dbab13dbdd1fccdd6e5be0d466a76d  static/js/nucleo.js
506e161714837171074a7f3b35dee7ead0782f61797ccfc34006de9fe9c2797a  static/js/pontos.js
3fd7e0c9089906207eb0338b05e002353da22fb4c897747885161cedc5dacfdc  static/manifest.webmanifest
76f145c188620aba2d5cb76ff3d62302e8746b5d92b5be2b949fb78c43e35aa7  static/sw.js
MANIFESTO
if (cd "$TMP/src" && sha256sum --quiet -c "$TMP/manifest" > "$TMP/chk" 2>&1); then :; else
  echo "ERRO: arquivos baixados nao conferem:"; head -5 "$TMP/chk"; echo "Nada foi alterado."; exit 1; fi
N=$(find "$TMP/src" -type f | wc -l); M=$(grep -c . "$TMP/manifest")
if [ "$N" -eq "$M" ]; then :; else echo "ERRO: esperava $M arquivos, vieram $N. Nada foi alterado."; exit 1; fi
echo "   $N arquivos conferidos (sha256)"
cat > "$TMP/src/docker-compose.yml" <<COMPOSE
# White Macadamia - gerado pelo instalador. Porta so no IP do Tailscale.
services:
  $NOME:
    build: .
    image: $NOME:local
    container_name: $NOME
    restart: unless-stopped
    network_mode: bridge   # usa a rede padrao: a VM nao tem mais faixas livres para redes novas
    ports:
      - "$IP:$PORT:8090"
    volumes:
      - $BASE/data:/data   # contas, fotos e videos
COMPOSE
health() { curl -fsS --max-time 4 "http://$IP:$PORT/healthz" 2>/dev/null < /dev/null | grep -q white-macadamia; }

NOVO=0; FRESH=0; BK=""
if [ -n "$RUNNING" ] && diff -rq "$TMP/src" "$BASE/app" > /dev/null 2>&1 && health; then
  echo "-- 2/4 e 3/4: o servico ja esta nesta versao e respondendo"
else
  NOVO=1
  echo "-- 2/4 gravando em $BASE"
  if [ -d "$BASE" ]; then :; else FRESH=1; fi
  desfazer() {
    echo "Desfazendo..."
    if [ -d "$BASE/app" ]; then (cd "$BASE/app" && $DC -p whitemacadamia down < /dev/null > /dev/null 2>&1); fi
    rm -rf "$BASE/app"
    if [ -n "$BK" ]; then mv "$BK" "$BASE/app"; fi
    if [ "$FRESH" = 1 ]; then rm -rf "$BASE"; echo "Deixei a VM como estava (nada do White Macadamia ficou)."
    else
      if [ -n "$BK" ] && [ -n "$RUNNING" ]; then (cd "$BASE/app" && $DC -p whitemacadamia up -d --build < /dev/null > /dev/null 2>&1); fi
      echo "Deixei a versao anterior como estava. As fotos e contas nao foram tocadas."
    fi
  }
  if [ -d "$BASE/app" ]; then BK="$BASE/app.bak-$STAMP"; mv "$BASE/app" "$BK"; fi
  mkdir -p "$BASE/data"
  if cp -r "$TMP/src" "$BASE/app" && diff -rq "$TMP/src" "$BASE/app" > /dev/null 2>&1; then :; else
    echo "ERRO: falha ao gravar arquivos."; desfazer; exit 1; fi
  echo "-- 3/4 montando e subindo o container (a primeira vez demora alguns minutos)"
  if (cd "$BASE/app" && $DC -p whitemacadamia up -d --build < /dev/null > "$TMP/up.log" 2>&1); then :; else
    echo "ERRO: o docker compose falhou:"; tail -8 "$TMP/up.log"; desfazer; exit 1; fi
  OK=0
  for i in $(seq 1 45); do if health; then OK=1; break; fi; sleep 2; done
  if [ "$OK" = 1 ]; then :; else
    echo "ERRO: o servico nao respondeu em http://$IP:$PORT"; docker logs --tail 8 $NOME < /dev/null 2>&1; desfazer; exit 1; fi
fi

echo "-- 4/4 endereco https pelo Tailscale (a camera do navegador so abre em https)"
tailscale serve status > "$TMP/antes.txt" 2>&1 < /dev/null
ok_https() { curl -fsS --max-time 15 --resolve "$TS:$1:$IP" "https://$TS:$1/healthz" 2>/dev/null < /dev/null | grep -q white-macadamia; }
S=""; HOK=0; LIGOU=0; MOTIVO=""
JA=$(awk -v alvo="http://$IP:$PORT" '/^https:\/\//{u=$1} $NF==alvo{print u; exit}' "$TMP/antes.txt")
if [ -n "$JA" ]; then
  S=$(echo "$JA" | sed -n 's#^https://[^:/]*:\([0-9]*\).*#\1#p'); if [ -z "$S" ]; then S=443; fi
  for i in 1 2 3 4 5 6; do if ok_https "$S"; then HOK=1; break; fi; sleep 5; done
  if [ "$HOK" = 1 ]; then :; else MOTIVO="ja existe https://$TS:$S para este servico, mas ele nao respondeu"; fi
else
  for P in $SEGURAS; do
    if ocupada "$P"; then continue; fi
    if grep -q "ts\.net:$P\b" "$TMP/antes.txt"; then continue; fi
    S=$P; break
  done
  if [ -z "$S" ]; then MOTIVO="as portas $SEGURAS estao todas em uso"
  else
    cp "$TMP/antes.txt" "$BASE/tailscale-serve.bak-$STAMP.txt"
    if timeout 40 tailscale serve --bg --https="$S" "http://$IP:$PORT" < /dev/null > "$TMP/serve.log" 2>&1; then
      LIGOU=1
      for i in $(seq 1 12); do if ok_https "$S"; then HOK=1; break; fi; sleep 5; done
      if [ "$HOK" = 1 ]; then :; else MOTIVO="https://$TS:$S nao respondeu"; fi
    else MOTIVO="o Tailscale recusou: $(head -4 "$TMP/serve.log" | tr '\n' ' ')"; fi
    if [ "$HOK" = 1 ]; then :; else tailscale serve --https="$S" off < /dev/null > /dev/null 2>&1; LIGOU=0; fi
    tailscale serve status > "$TMP/depois.txt" 2>&1 < /dev/null
    if grep -q '^https://' "$TMP/antes.txt"; then
      FORA=$(diff "$TMP/antes.txt" "$TMP/depois.txt" | grep '^<' | grep -v '^< *$' | head -3)
      if [ -n "$FORA" ]; then echo "ATENCAO: algo que ja existia no 'tailscale serve' mudou:"; echo "$FORA"; fi
    fi
  fi
fi

echo
if [ "$HOK" = 1 ]; then
  if [ "$NOVO" = 0 ] && [ "$LIGOU" = 0 ]; then echo "Nada a fazer: o White Macadamia ja esta nesta versao em https://$TS:$S"; exit 0; fi
  echo "PRONTO: White Macadamia no ar em https://$TS:$S"
  echo "Conferido: codigo do GitHub (sha256), servico respondendo e https com o certificado do Tailscale."
  if [ "$FRESH" = 1 ]; then echo "Abra esse endereco: o PRIMEIRO acesso cria a sua conta de administrador."; fi
else
  echo "ATENCAO: o servico subiu em http://$IP:$PORT, mas o https nao: $MOTIVO."
  echo "Sem https a camera nao abre. Confira em login.tailscale.com, em DNS, se 'HTTPS Certificates' esta ligado e cole este bloco de novo."
fi
echo
echo "Para desfazer:"
if [ "$LIGOU" = 1 ]; then echo "  tailscale serve --https=$S off"; fi
if [ "$FRESH" = 1 ]; then
  echo "  cd $BASE/app && $DC -p whitemacadamia down --rmi local; cd /root; rm -rf $BASE"
  echo "  (isso apaga tambem as contas, fotos e videos do White Macadamia)"
elif [ -n "$BK" ]; then
  echo "  cd $BASE/app && $DC -p whitemacadamia down; cd $BASE && rm -rf app && mv $BK app && cd app && $DC -p whitemacadamia up -d --build"
fi
