# White Macadamia - regras (leia antes de mexer)

1. **Tudo que for visual segue o `APPLE.md`** (vidro só no que flutua, molas interrompíveis, resposta no toque, letra do sistema, reduzir movimento/transparência). Releia antes de mudar tela, botão, animação ou tema.
2. **Desenho das câmeras:** o padrão de arte está no começo de `servidor/static/js/cameras.js` (formas chapadas, sem contorno, 3 tons, mesma lente, luz de cima). Câmera nova segue o mesmo padrão. Nomes e desenhos próprios, nunca marca ou modelo real.
3. **O que se vê é o que sai:** visor, foto e vídeo usam o mesmo filtro (`filtros.js`). Medidas em fração da imagem, nunca em pixel de tela.
4. **Privacidade:** o ADM nunca vê foto dos outros. Não criar rota que permita isso. Só vai para o servidor a foto pronta; a original sem filtro não é guardada.
5. **Nada se perde:** foto fica na fila do aparelho até o servidor confirmar; vídeo vai em pedaços enquanto grava.
6. O repositório é **público**: nada de senha, chave, foto pessoal ou banco.
7. Responder ao Igor em português. Na VM: UM bloco colável, testado, com desfazer (skill `bloco-colavel-vm`). Serviço só pelo Tailscale (100.80.17.50).
8. Antes de publicar: `python testes/test_servidor.py`, `python testes/test_tela.py`, `python instalacao/tests/test_instalar.py`. Atualize `DIARIO-DE-TRABALHO.md`.
9. Arquivo novo em `static/`: incluir na lista `ARQ` do `sw.js`.
