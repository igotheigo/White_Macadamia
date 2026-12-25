# Onde fica cada coisa

**servidor/app.py** - tudo do servidor (Flask + SQLite): contas, ADM, fotos, vídeo em pedaços, limite de espaço, lixeira de 24 h, `--nova-senha`.
Dados em `/data`: `macadamia.db`, `secret.key`, `midia/<id da conta>/<id>.jpg|mp4|webm` e `<id>.mini.jpg`.

**servidor/static/js/**
- `app.js` - liga as telas (rotas `#/mesa`, `#/camera/ID`, `#/fotos`, `#/fotos/ID`, `#/ajustes`, `#/contas`) e o véu preto entre mesa e câmera
- `nucleo.js` - pedidos ao servidor, preferências (`guardarPrefs` junta, manda e guarda o que não chegou), molas, avisos, folhas (painéis), ícones, temas
- `cameras.js` - as 37 câmeras: ficha, desenho da frente (mesa) e do corpo (visão da câmera), paletas
- `filtros.js` - um programa WebGL por câmera, data/REC/cruzes por cima, papel da Instanta e do Lambe-lambe, folheto do Cordel (`folheto`), estrelas da Astigmática (`LUZES`, `RAIO`, `estrelas`), folha de letras da Datilógrafa (`folhaDeLetras`), papel do Cupom (`cupom`), papéis das instantâneas (`papel`, com cor e janela redonda; `moldurinha`, da Miúda), fase da lua (`lua`), risco da Telona (mesmo motor das estrelas, um eixo só), memória do quadro anterior (rastro do Estúdio)
- `pontos.js` - letra de pontinhos 5 x 7 (letreiro do Itinerário, cabeçalho da Radioamadora, desenhos em SVG)
- `mesa.js` - os dois andares que deslizam juntos (0 = prateleira, fantasia; 1 = mesa, reais; quem é de fantasia está em `FANTASIA`, no `cameras.js`) e as favoritas. `lista[andar]` = números de `CAMERAS` da esquerda para a direita, `lugar` = o inverso, `x` = coluna comum, `off[andar]` = adiantamento de cada andar, `volta` = dá a volta (desliga em Favoritas), `foco` = andar de que a ficha fala, `arrumar` refaz a ordem, `medir` calcula as alturas e entrega ao CSS em variáveis
- `camera.js` - EV (`montarDial`, `evAparelho`), revelações (`mostrar`: negativo, prensa, digita, imprime, recebe, monta, gira; `descolar`: o papel da Destacável, puxado com o dedo), som da Radioamadora (`chiado`), mira do Autômato (`medir`, `mirar`), som do disquete, visor, botões, foto, vídeo, temporizador, flash, zoom, tela cheia, ajustes da câmera
- `envio.js` - fila de fotos no aparelho, vídeo em pedaços, baixar pela galeria
- `galeria.js` - grade (segurar para selecionar: `segurar`) e visor de foto
- `ajustes.js` - entrar, ajustes, contas

**servidor/static/css/** - `base.css` (temas, vidro, botões), `mesa.css`, `camera.css`, `telas.css`

**instalacao/** - `instalar.sh` (o que roda na VM), `make_block.py` (gera `macadamia-bloco.txt` e confere as regras), `fixar_versao.py` (fixa commit e sha256), `tests/`

Câmera nova: desenho da frente, corpo e ficha em `cameras.js`, filtro em `filtros.js`, id e nome de arquivo em `CAMERAS` do `app.py`, e a lista `CAMS` do `test_tela.py`. Opções da ficha: `quadros` (quadros por segundo), `memoria` (usa o quadro anterior), `revela` (`negativo`, `prensa`, `digita`, `imprime`, `recebe`, `monta`, `gira` ou `descola`), `placa` (tamanho do letreiro de pontinhos), `mira` (procura o que se mexe), `pixel` (tamanho fixo de foto e vídeo), `rotulos` (nome dos ajustes), `paletas`. Filtro que desenha em pontos inteiros entra também em `INTEIROS`.

Publicar versão: commit do código, `python instalacao/fixar_versao.py`, `python instalacao/make_block.py`, testes do instalador, commit e push.
