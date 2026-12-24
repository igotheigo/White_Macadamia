# Onde fica cada coisa

**servidor/app.py** - tudo do servidor (Flask + SQLite): contas, ADM, fotos, vídeo em pedaços, limite de espaço, lixeira de 24 h, `--nova-senha`.
Dados em `/data`: `macadamia.db`, `secret.key`, `midia/<id da conta>/<id>.jpg|mp4|webm` e `<id>.mini.jpg`.

**servidor/static/js/**
- `app.js` - liga as telas (rotas `#/mesa`, `#/camera/ID`, `#/fotos`, `#/fotos/ID`, `#/ajustes`, `#/contas`) e o véu preto entre mesa e câmera
- `nucleo.js` - pedidos ao servidor, molas, avisos, folhas (painéis), ícones, temas
- `cameras.js` - as 8 câmeras: ficha, desenho da frente (mesa) e do corpo (visão da câmera), paletas
- `filtros.js` - um programa WebGL por câmera, data/REC por cima, papel da Instanta
- `mesa.js` - a mesa que desliza
- `camera.js` - visor, botões, foto, vídeo, temporizador, flash, zoom, tela cheia, ajustes da câmera
- `envio.js` - fila de fotos no aparelho, vídeo em pedaços, cópia para o celular
- `galeria.js` - grade e visor de foto
- `ajustes.js` - entrar, ajustes, contas

**servidor/static/css/** - `base.css` (temas, vidro, botões), `mesa.css`, `camera.css`, `telas.css`

**instalacao/** - `instalar.sh` (o que roda na VM), `make_block.py` (gera `macadamia-bloco.txt` e confere as regras), `fixar_versao.py` (fixa commit e sha256), `tests/`

Publicar versão: commit do código, `python instalacao/fixar_versao.py`, `python instalacao/make_block.py`, testes do instalador, commit e push.
