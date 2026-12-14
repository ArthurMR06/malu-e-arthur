# Our Pink World

Projeto de jogo 2D para navegador, organizado em `frontend/` e `backend/`.

## Executar localmente

1. Abra um terminal dentro de `frontend/`.
2. Execute `python -m http.server 8000`.
3. Abra `http://localhost:8000/` no navegador.

## Publicar no GitHub Pages

O repositório usa GitHub Actions para publicar somente a pasta `frontend/`.
Em **Settings → Pages**, mantenha **Source: GitHub Actions**.

## Fase 3 — Dias difíceis

A Fase 3 agora possui uma abertura simultânea em tela dividida, com Malu e Arthur em casas diferentes, seguida de uma pequena missão interativa:

1. Malu sai para encontrar Arthur na praça.
2. No caminho, aproxima-se da vendinha e interage.
3. Compra uma bebida e toma quatro shots na própria vendinha.
4. Depois das quatro doses, segue até Arthur e interage perto do banco.
5. A aproximação ao banco é animada; a cena passa para Malu chorando no colo de Arthur, depois os dois se beijam e a tela escurece.

### Controles

- Computador: setas ou WASD para andar, Shift para correr e E/Espaço para interagir.
- Celular: setas na tela para andar, botão Correr e botão Interagir.
- O botão **Voltar às fases** permanece disponível durante toda a fase.
- **Salvar** registra o progresso local no navegador.
- Na tela final, **Voltar à fase 3** reinicia a fase desde a abertura.

O progresso da Fase 3 é salvo localmente no navegador/aparelho. Não há sincronização entre dispositivos nem backend ativo nesta versão.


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

