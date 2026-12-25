# Diário de trabalho - White Macadamia

Quem retomar: leia `CLAUDE.md`, `ESTRUTURA.md` e este diário.

## Decisões do Igor (24/12/2026)
1. Oito câmeras; a do PICO-8 ficou de lado. No lugar dela entrou a Bobina 8 (Super 8), escolha do Claude.
2. Nomes inspirados nas câmeras originais; cada câmera com estilo próprio, em SVG minimalista, no mesmo padrão de arte.
3. Câmeras em cima de uma mesa que desliza de lado. Ao tocar, a tela escurece e volta a iluminar já na visão da câmera.
4. A imagem aparece dentro do desenho da câmera (há botão de tela cheia).
5. Visual pronto, com poucos ajustes opcionais.
6. Sem modo "rolo" de filme.
7. Vídeo em todas as câmeras, com som, sem limite de tempo.
8. A foto original, sem filtro, não é guardada.
9. PhotoPrism fica de lado por enquanto. Galeria própria e privada.
10. ADM cria, desativa e apaga contas, troca senhas e limita espaço, sem ver as fotos.
11. As outras pessoas já têm Tailscale.
12. Temas Macadâmia (principal), Branco e Preto.

Também pedido: tudo que é visual segue o `APPLE.md`. A foto ia sozinha para o celular até a versão 4; desde a 5 só baixa pela galeria (pedido dele).

## Escolhas do Claude (fáceis de mudar)
- Conta nova nasce com limite de 10 GB; a do ADM, sem limite. O serviço para de aceitar envio quando sobram 2 GB no disco da VM.
- Apagada fica 24 h recuperável (Desfazer) e depois some.
- Vídeo a 6 Mbps: perto de 45 MB por minuto.
- Câmera da frente: foto e vídeo saem espelhados, iguais ao visor.
- Vídeo da Instanta sai quadrado, sem a moldura de papel (só a foto tem moldura).

## Registro
### 24/12/2026 - versão 1
- Servidor, 8 câmeras, 8 filtros, mesa, galeria, ajustes, contas, app instalável, funcionamento sem conexão (fila), instalador.
- Achados nos testes: o navegador engole o primeiro "click" logo depois de um arrasto (a mesa agora abre a câmera ao levantar o dedo); alguns Chrome gravam H.264 dentro de webm (o servidor vira mp4 sem recomprimir a imagem).
- NÃO verificado em aparelho real: câmera e microfone do Moto G56, Hermit, flash do aparelho, fluidez dos filtros no celular, download automático.
- PRÓXIMO: Igor instalar na VM e testar no Chrome e no Hermit. Depois: cartão no Homer, PhotoPrism (se quiser).

### 24/12/2026 - versão 2: mais sete câmeras
- Pesquisa de 15 ideias (`white-macadamia/IDEIAS-DE-CAMERAS.md`, no projeto do Claude). Igor escolheu: Lambe-lambe, Lunar, Ferrótipo, Fécula, Disquete, Cassete e Estúdio 74. Ficaram de fora por enquanto: Noz, Cabine, Linha de chegada, Sequência, Quatro olhos, Panorâmica, Infravermelha e 9 em 1.
- Entram depois das oito primeiras, na mesma mesa: 15 no total.
- Efeitos próprios: revelação do negativo (3 s, o toque pula, a foto já está sendo enviada), dedicatória no Lambe-lambe, rastro de cometa no Estúdio (a foto herda o rastro do visor), 15 quadros por segundo no Cassete, luz e som de disquete, rolos da fita girando e "NO AR" aceso na gravação.
- O vídeo do Lambe-lambe sai sem a margem de papel, como o da Instanta.
- Corrigido: ir direto de uma câmera para outra deixava a revelação da anterior aberta.
- A versão 1 não chegou a ser instalada; o bloco novo já instala tudo.

### 24/12/2026 - versão 3: controle de EV em todas as câmeras
- Pedido do Igor: controlador de iluminação (EV) em todas. Botão "EV" ao lado da tela cheia; abre uma régua de -3 a +3 dentro do visor, em passos de 1/3. Arrasta, solta e encaixa; tocar no número volta a zero. Funciona também gravando.
- A luz entra ANTES do filtro (como mais ou menos luz no filme), então cada câmera reage do jeito dela. Visor, foto e vídeo iguais.
- Se o aparelho souber compensar a exposição, ao soltar a régua a câmera de verdade assume (recupera céu estourado) e o filtro devolve a parte dele em ~0,3 s. Se o aparelho aceitar o pedido e não mudar nada, o serviço percebe e volta para o filtro. Gravando, só o filtro mexe.
- O EV volta a zero ao abrir uma câmera, para ninguém fotografar escuro sem querer no dia seguinte.
- Pedidos ao aparelho (luz do flash e EV) agora vão juntos: um pedido novo apagava o anterior.
- NÃO verificado em celular real: a parte do EV feita pelo próprio aparelho (testada com câmera simulada que obedece e que ignora).

### 24/12/2026 - versão 4: quatro câmeras de fantasia
- Pedido do Igor: ideias fantasiosas. Das 15 mostradas (`white-macadamia/IDEIAS-FANTASIOSAS.md`, no projeto do Claude) ele aprovou 1, 2, 3 e 8: Cartucho 16, Astigmática (nome dele), Cordel e Datilógrafa. São 19 no total.
- Cartucho 16: 128x128, 16 cores próprias (não são as do PICO-8), ajuste de contraste e pontilhado.
- Astigmática: só ponto de luz com entorno escuro vira estrela, para o céu claro de dia não virar neblina. Ajustes: tamanho e giro dos raios (0 a 180 graus).
- Cordel: quatro papéis (areia, rosa, verde, azul), peso da tinta e título do folheto. O título e a moldura entram só na foto; o vídeo sai sem.
- Datilógrafa: 12 quadros por segundo; a densidade de cada letra é medida na hora, com a letra de máquina que vem junto.
- Revelações novas: prensa (Cordel) e folha batida linha por linha (Datilógrafa). O toque pula.
- Corrigido: na revelação, foto mais alta que o visor aparecia cortada embaixo (a guardada sempre esteve inteira).
- O teste "a foto sai com a luz do visor" comparava momentos diferentes de um cenário que anda e falhava às vezes. Agora lê o visor no instante do disparo, com margem menor (6 em vez de 14).
- NÃO verificado em celular real: nada das versões 1 a 4 rodou ainda na VM nem no Moto G56. Atenção à fluidez da Astigmática (é a mais pesada) e testar com lâmpadas à noite.

### 24/12/2026 - versão 5: dois acertos depois do primeiro uso no celular
- O Igor instalou e usou no celular. Relatou: (1) os ícones do topo piscam ao arrastar a mesa; (2) o Chrome mostra um aviso enorme de download a cada foto.
- (1) Causa: a regra `.puxando header{opacity:0}`, do visor de fotos (puxar a foto para fechar), valia para o app inteiro e apagava o topo da mesa enquanto o dedo arrastava. Agora só vale em `.visor-foto`. Medido em quadros do navegador: sumia em 276 de 558, agora em 0. Lição: estado como `puxando` sempre com a tela na frente do seletor.
- (2) A página não tem como esconder o aviso do Chrome. Decisão do Igor: nada baixa sozinho; baixa só pela galeria (Selecionar, ou a foto aberta). A chave "Salvar também neste aparelho" saiu dos Ajustes e a preferência `save_phone` saiu do servidor.
- Continua valendo: se a foto não couber no servidor (limite cheio), ela é salva no celular para não se perder.
- Alternativa guardada: gravar direto numa pasta do celular (`showDirectoryPicker`, Chrome 132+ no Android). Não usei porque há relatos de a permissão voltar a ser pedida, e não dá para testar aqui.

### 24/12/2026 - versão 6: mais dez câmeras (29 no total)
- O Igor pediu ideias novas, sem voltar às que deixou passar. De 18 (`white-macadamia/IDEIAS-LEVA-3.md`, no projeto do Claude) escolheu 1, 3, 4, 6, 7, 8, 9, 13, 15 e 16. **As que ele não escolheu estão descartadas: não oferecer de novo.**
- Cupom: código de barras Code 39 com ddmmaahhmm, conferido com leitor de verdade no teste. Texto do rodapé é da pessoa.
- Lata: exposição longa pela memória do quadro anterior; "Tempo do furo aberto" regula. Soma um chuvisco de meio nível para o fantasma sumir por completo.
- Radioamadora: na revelação, o som é a própria foto (1500 Hz no preto, 2300 Hz no branco, apito de 1200 Hz por linha). Pular cala o som.
- Mateira: sem temperatura, porque o celular não mede. Lua desenhada como se vê no Brasil (crescente em C).
- Telona: 2,39:1. Em pé fica uma tirinha; a claquete avisa para virar o celular. De dia o risco enfraquece de propósito.
- Itinerário: texto curto fica parado, comprido corre. A foto pega o texto no ponto em que está.
- Autômato: luz e movimento são medidos de verdade em 32 x 24; o humor é sorteado. Não reconhece nada.
- Peso medido aqui (sem placa de vídeo, só para comparar): Astigmática 153, Telona 142, as outras nove entre 31 e 57 (Solara 34).
- Lição repetida: nome de classe curto colide entre telas (`linha` e `parada` já existiam em `telas.css`). Conferir com grep antes de criar.
- NÃO verificado em celular real: as dez novas. Atenção à fluidez da Telona, ao som da Radioamadora e à mira do Autômato.

### 24/12/2026 - versão 7: favoritas
- Pedido do Igor: um botão de favoritas, porque com 29 câmeras achar uma deslizando demora.
- Coração ao lado do nome, na ficha da mesa. As marcadas vão para o começo, na ordem em que foram marcadas. Quem está no centro continua no centro: só as vizinhas trocam.
- Seletor "Todas / Favoritas" em cima (escolha do Claude): só aparece quando existe alguma favorita. Tirar uma dentro de "Favoritas" mostra Desfazer.
- As favoritas ficam na conta (valem em qualquer aparelho); o seletor fica no aparelho.
- Preferências: o que foi mudado sem conexão agora é guardado e mandado quando a conexão volta, e o que ainda não chegou ao servidor não é desfeito ao abrir os ajustes. Vale enquanto o app está aberto.
- `WM_SO=favoritas python testes/test_tela.py` prova só esta parte, em um minuto.
- Corrigido: no teclado, com a mesa andando rápido, o foco ficava numa câmera fora do centro (e Enter abriria a errada).
- NÃO verificado em celular real: a vibração curta ao marcar.

### 24/12/2026 - versão 8: segurar na foto para selecionar
- Pedido do Igor: por costume de outros apps ele segurava na foto e nada acontecia. Agora segurar (0,4 s) começa a seleção com ela marcada; depois é só tocar nas outras. O botão "Selecionar" continua.
- Sem soltar, arrastar marca as do caminho; na borda a grade rola sozinha. Começar numa já marcada desmarca o caminho.
- Quem entrou segurando sai da seleção ao desmarcar a última; pelo botão, continua nela.
- A grade não é mais redesenhada ao entrar e sair da seleção (só muda a marca).
- `WM_SO=segurar python testes/test_tela.py` prova só esta parte.
- NÃO verificado em celular real: a vibração e o menu "salvar imagem" do Chrome (no teste ele é imitado, o navegador de teste não abre sozinho).

### 25/12/2026 - versão 9: mais oito câmeras (37 no total)
- O Igor pediu mais câmeras reais (podiam ser variantes), algumas fantasiosas e uma da foto em espiral, ideia dele. De 22 (`white-macadamia/IDEIAS-LEVA-4.md`, no projeto do Claude) escolheu 1, 2, 3, 5, 6, 8, 10 e 11. **As outras estão descartadas: não oferecer de novo.**
- Espiral: a foto é lida no meio da linha, por isso a borda sai lisa. O teste confere que é uma linha só, ligada do centro à borda. O corpo é um caracol.
- Instanta Redonda e Duas Tintas: irmãs da Instanta, mesmo papel com outra cor. A Miúda tem papel próprio, com estampa; a legenda vai numa etiqueta lisa.
- Destacável: a dobra anda metade do dedo, porque o papel dobra ao meio. Puxar pouco volta; bastante termina; tocar descola; sem mexer, descola sozinha em 3,6 s. A foto já está sendo enviada.
- A borda da Destacável e o canto da Redonda têm final próprio (`FINS`), para não sumirem quando a intensidade baixa.
- Fitinha: a bateria do letreiro é a do aparelho, quando o navegador conta. O letreiro pode ser desligado nos ajustes.
- Monóculo: a parede do tubo brilha com a luz da própria foto.
- Os pontinhos embaixo da mesa agora diminuem conforme o número de câmeras (`--n`).
- `WM_SO=leva4 python testes/test_tela.py` prova só esta parte.
- NÃO verificado em celular real: as oito novas. Atenção à nitidez da Espiral no visor e ao puxar da Destacável.

### 25/12/2026 - versão 10: prateleira
- Pedido do Igor: com 37 câmeras, dividir em reais e fantasia usando uma prateleira, com prateleira e mesa andando juntas. Dos três rascunhos ele escolheu o A, com dois andares: **fantasia (9) na prateleira em cima, reais (28) na mesa embaixo**. O Cupom conta como fantasia.
- Os dois andares dão a volta (depois da última vem a primeira). É o que evita a prateleira vazia: ela tem 9 e a mesa 28.
- Um toque em qualquer câmera, de qualquer andar, abre ela. A ficha e o coração falam do andar em uso: o último puxado, ou o da etiqueta tocada. A etiqueta com o nome fica na borda da prateleira; a da mesa só aparece quando a ficha está falando da prateleira.
- Favoritas ficam no começo do andar delas. No seletor Favoritas os andares param na última, e o andar sem nenhuma avisa "Nenhuma favorita aqui".
- Tocar com a mesa correndo só para ela, não abre câmera.
- No celular deitado não há espaço para os rótulos "Fantasia" e "Reais"; ficam só em pé, no tablet e no PC.
- Defeitos achados pelos testes antes de publicar: o foco do teclado se perdia com a mesa correndo muito, e tirar uma favorita dentro de Favoritas fazia a ficha pular para o outro andar.
- `WM_SO=mesa python testes/test_tela.py` prova só esta parte (substitui `WM_SO=favoritas`).
