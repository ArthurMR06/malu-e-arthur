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
