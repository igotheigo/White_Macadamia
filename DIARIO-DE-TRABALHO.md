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

Também pedido: a foto vai para o celular (baixa sozinha; dá para desligar nos Ajustes) e tudo que é visual segue o `APPLE.md`.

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
