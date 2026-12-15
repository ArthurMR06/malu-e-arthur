# Our Pink World

Projeto de jogo 2D para navegador, organizado em `frontend/` e `backend/`.

## Executar localmente

1. Abra um terminal dentro de `frontend/`.
2. Execute `python -m http.server 8000`.
3. Abra `http://localhost:8000/` no navegador.

## Publicar no GitHub Pages

O repositório usa GitHub Actions para publicar somente a pasta `frontend/`.
Em **Settings → Pages**, mantenha **Source: GitHub Actions**.

## Fase 3 — Dias difíceis (cutscene em vídeo)

A Fase 3 foi simplificada: toda a antiga mecânica de exploração, vendinha, bebida, movimentação e sprites de cenas foi removida. A fase agora reproduz exclusivamente o vídeo fornecido para a cutscene.

- Vídeo: `frontend/assets/videos/fase3-cutscene.mp4`.
- Capa exibida enquanto o vídeo carrega: `frontend/assets/videos/fase3-poster.jpg`.
- Formato: MP4 com vídeo H.264 e áudio AAC, com reprodução inline em celulares.
- A reprodução começa ao selecionar a Fase 3. Se o navegador bloquear autoplay com áudio, aparece o botão **Assistir cutscene**.
- Durante a reprodução, **Voltar às fases** interrompe o vídeo e retorna à seleção.
- Ao terminar, a fase é marcada como concluída e aparecem as opções **Voltar às fases** e **Voltar à fase 3** para assistir novamente.

Não há controles de movimento, missão, loja, diálogos ou minigames na Fase 3.


## Fase 4 — O encontro no circo

A quarta fase acontece em um parque de diversões noturno em tons de rosa e roxo. O show do palhaço fica no centro e cinco barracas oferecem minigames. Para receber a pelúcia especial de palhaço, a jogadora precisa vencer **dois jogos em barracas diferentes**.

### Minigames

- **Jogo da memória:** dez cartas, formando cinco pares: palhaço, malabarista, elefante, leão e bola colorida.
- **Boca do palhaço:** dez tentativas para acertar três bolinhas; o marcador percorre a barra e a zona verde indica o momento correto.
- **Termo:** palavra de cinco letras, seis tentativas. Verde indica letra na posição correta; amarelo indica letra presente em outra posição; cinza indica letra ausente. Letras repetidas são avaliadas individualmente e acentos são normalizados. A palavra temática desta fase é `PALCO`.
- **Jogo da velha:** a jogadora usa X e enfrenta o palhaço, que usa O.
- **Jogo da força:** o marcador percorre uma barra; acertar o centro verde concede 999+ pontos e ativa a animação do sino.

Cada barraca pode contar apenas uma vitória para o requisito do prêmio. É possível tentar novamente, mas a vitória adicional na mesma barraca não aumenta o contador de jogos diferentes.

### Assets da Fase 4

- `frontend/assets/cenarios/circo-noite.png`: cenário principal do circo, incluindo o palco central e as barracas.
- `frontend/assets/minigames/`: cartas ilustradas do jogo da memória, alvo da boca do palhaço, arte da máquina de força e imagem da pelúcia.
- `frontend/assets/personagens/malu-adulta.png` e `arthur-adulto.png`: personagens adultos exibidos no cenário.

O Termo desta fase é uma versão temática com a palavra fixa `PALCO`, usando seis tentativas e as mesmas cores de indicação descritas acima.


## Fase 5 — Finalmente!

A quinta fase combina exploração e visual novel. Malu anda pela casa usando WASD/setas ou os controles de toque. Primeiro, ela abre a geladeira e pega um copo; depois recolhe a garrafa de vinho na bancada. Quando os dois itens estão no inventário, o copo com vinho é montado automaticamente e pode ser entregue a Arthur, iniciando a conversa.

Na conversa, há três rodadas de escolhas. Cada rodada oferece uma resposta correta (a fala definida para Malu), uma resposta neutra e uma resposta incorreta. Respostas corretas aumentam o termômetro de corações, neutras não alteram a afinidade e incorretas diminuem os corações. O final feliz e a cena do beijo só são liberados quando as três respostas corretas forem escolhidas; qualquer combinação diferente termina em falha, com opção de jogar a fase novamente.

### Controles da Fase 5
- **Movimentação:** WASD ou setas; no celular, use o direcional na tela.
- **Interação:** E, Enter, Espaço ou botão INTERAGIR.
- **Salvar:** botão ♡ Salvar; o progresso fica no armazenamento local do navegador.
- **Replay:** disponível na tela final pelo botão “Voltar à fase 5”.

### Recursos visuais da Fase 5
- `frontend/assets/cenarios/casa-fase5.png`: cenário de exploração da casa.
- `frontend/assets/personagens/arthur-sentado-vinho.png`: retrato de Arthur sentado com a taça, em enquadramento de primeira pessoa; Malu não aparece como retrato durante a conversa.
- `frontend/assets/personagens/malu-arthur-beijo-final.png`: ilustração do final feliz.


## Atualização da Fase 5
- Colisões revisadas para limitar a área caminhável ao interior da casa e reduzir bloqueios excessivos nos móveis.
- Adicionadas interações opcionais com estante, sofá, mesa de centro, luminária, mesa de jantar, planta e fotografia.
- A porta central agora é interativa: escolher sair encerra a fase como derrota, com opção de replay.
- As respostas de Arthur mudam de acordo com a escolha feita em cada rodada.
- Todas as alternativas exibem o mesmo coração, sem indicação visual da resposta correta.
- Novo retrato de Arthur sentado segurando uma taça de vinho; o nome do falante aparece na aba da caixa de diálogo.
- O salvamento individual da Fase 5 foi versionado para reiniciar posições antigas incompatíveis com os novos limites da casa.


## Revisão de colisões e visual novel da Fase 5
- A área caminhável agora respeita os quatro limites da casa: paredes superior, laterais e inferior. A porta inferior é alcançada para interação, mas não pode ser atravessada andando.
- As hitboxes usam a área dos pés de Malu e incluem TV/rack, estantes, sofá, mesa de centro, aparadores, bancada, geladeira, mesa e cadeiras de jantar, vasos, puff e móveis inferiores.
- Os pontos de interação da mesa e das flores foram reposicionados para locais acessíveis sem atravessar móveis.
- A conversa agora usa enquadramento em primeira pessoa: somente Arthur aparece sentado com a taça; a aba da caixa de diálogo identifica MALU ou ARTHUR conforme o falante.
- O termômetro de amor fica fixo no canto superior direito e seu preenchimento vertical anima conforme os corações aumentam ou diminuem.
- A luminária é alternável: interagir apaga ou acende a sala e o estado é mantido no salvamento local.
- O salvamento local da Fase 5 foi atualizado para a versão 3, pois as posições antigas podem ficar dentro das novas áreas de colisão.
