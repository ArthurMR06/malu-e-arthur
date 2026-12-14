# Our Pink World ♡

Jogo de romance em pixel art feito como presente para Malu. O jogo roda no navegador do computador e do celular; o frontend é publicado pelo GitHub Pages e a pasta `backend/` fica reservada para uma futura API.

## Estrutura do projeto

```text
our-pink-world/
├── frontend/
│   ├── index.html
│   ├── personagens-preview.html
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   ├── main.js
│   │   ├── sprites.js
│   │   ├── phase1.js
│   │   └── phase2.js
│   └── assets/
│       ├── cenarios/
│       ├── personagens/
│       │   ├── malu-crianca.png
│       │   ├── arthur-crianca.png
│       │   ├── malu-adulta.png
│       │   └── arthur-adulto.png
│       └── quebra-cabeca/
│           └── naruto-sasuke.webp
├── backend/                  # reservado para futura API
├── .github/workflows/
│   └── deploy-pages.yml      # publica somente frontend/
└── README.md
```

## O que está implementado

### Menu e seleção de fases

- Tela inicial rosa com os botões Iniciar, Salvar e Créditos especiais.
- Seleção das cinco fases.
- Fases 1 e 2 jogáveis; as fases 3, 4 e 5 ainda são provisórias.
- As fases concluídas ficam marcadas como **Concluída · jogar novamente**.
- Ao selecionar uma fase já concluída, uma nova partida dela começa do início.

### Regra de retorno e replay

- Durante a Fase 1 e a Fase 2, o botão **← Voltar às fases** permanece acessível no cabeçalho, inclusive durante introduções, quizzes, quebra-cabeças e cutscenes.
- Na tela final da Fase 1 existe **↶ Voltar à fase 1** para reiniciar a aventura.
- Na vitória da Fase 2 existe **↶ Voltar à fase 2** para jogar o quiz novamente.
- Também é possível retornar à seleção de fases e selecionar uma fase concluída para reiniciá-la.
- A tecla `Esc` faz o retorno nas fases que já estão implementadas.
- As fases 3 a 5 ainda não são jogáveis; quando forem desenvolvidas, deverão seguir o mesmo padrão de retorno e replay.

### Fase 1 — O garoto esquisito

- Casa de madeira vista de cima, dividida em sala, cozinha, quarto e ateliê, com decoração em tons de rosa.
- Malu criança é a personagem controlada. Arthur criança observa de longe e foge quando Malu se aproxima.
- Cada aproximação dispara uma perseguição e deixa um dos seis objetos colecionáveis no caminho.
- Depois de recolher os seis objetos, abre um quebra-cabeça 3 x 2 com a imagem fornecida pelo usuário.
- Móveis desenhados em pixel art, com sombras e contornos; personagens e objetos usam ordenação por profundidade.
- Hitboxes de móveis reduzidas e próximas às bases.
- Ao completar o quebra-cabeça, acontece uma cutscene com o diálogo:
  1. **Arthur:** Tu nunca viu naruto não?
  2. **Malu:** HAHAHA é sério?
  3. **Arthur:** É queria falar com você mas tava com vergonha
  4. **Malu:** Tudo bem, meu nome é Malu, prazer!
  5. **Arthur:** Quer ver anime comigo?
  6. **Malu:** Quero, esquisito!
- O final mostra: **Parabéns, vocês agora são amigos!**

### Fase 2 — Amigos

- Festa em ambiente interno, com paleta majoritariamente rosa, piso quadriculado, luzes, bandeirinhas, balões, caixas de som e mesa de DJ.
- Convidados desenhados em pixel art dançam com pequenas animações contínuas.
- Malu adulta e Arthur adulto aparecem sentados no chão, conversando sobre um tapete no centro da festa.
- O quiz tem quatro perguntas de múltipla escolha:
  1. **Quem descobriu nosso primeiro beijo?** — Tia Shirley.
  2. **Qual é a nossa cor favorita?** — Verde.
  3. **Quantas vezes eu te pedi em namoro?** — Quatro vezes.
  4. **Quem é a pessoa que mais te ama no mundo?** — todas as alternativas são variações de “Eu” e todas são aceitas.
- Respostas erradas permitem tentar novamente; elas não avançam a pergunta.
- Na pergunta **“Quer namorar comigo?”**, a jogadora deve escolher **Não** quatro vezes. A cada escolha Arthur reage; depois do quarto “Não”, o botão **Sim! 💚** fica disponível.
- Ao escolher Sim, aparece a vitória: **Parabéns, vocês agora são melhores amigos!**
- A tela de vitória oferece retorno à seleção de fases e o botão **↶ Voltar à fase 2** para jogar novamente.

## Controles

### Celular

- Fase 1: use as setas na parte inferior para movimentar Malu, segure **Correr** para andar mais rápido e toque em **Interagir** perto dos brilhos.
- Quebra-cabeça: toque em uma peça e depois no espaço onde ela encaixa.
- Fase 2: toque nas alternativas do quiz; o cenário da festa continua animado enquanto vocês conversam.
- Use **← Voltar às fases** no topo para sair de uma fase sem apagar o progresso.

### Computador

- Fase 1: setas ou `W A S D` movimentam; `Shift` corre; `E`, `Enter` ou `Espaço` interagem; `Esc` volta à seleção de fases.
- Fase 2: clique nas alternativas; `Esc` volta à seleção de fases.

## Salvamento

O progresso é salvo no `localStorage` do navegador. Ele fica no mesmo navegador e aparelho; não sincroniza automaticamente entre computador e celular. A Fase 2 guarda a pergunta atual, a quantidade de respostas “Não” e a conclusão. O botão Salvar grava o estado atual.

## Como testar no computador

Como o projeto utiliza módulos JavaScript (`type="module"`), não abra `index.html` com duplo clique (`file://`). Use um servidor local:

1. Abra um terminal dentro de `frontend/`.
2. Execute:

   ```bash
   python -m http.server 8000
   ```

3. Acesse `http://localhost:8000/` no navegador.

Se não tiver Python, também é possível usar uma extensão de servidor local no editor de código. Para testar no celular, publique no GitHub Pages e abra o endereço do site.

## Como publicar no GitHub Pages

O workflow `.github/workflows/deploy-pages.yml` envia somente a pasta `frontend/` ao GitHub Pages. O backend permanece no repositório e não é publicado como site.

1. Extraia o ZIP do projeto.
2. Envie o conteúdo extraído para a raiz do repositório `our-pink-world`, preservando `frontend/`, `backend/` e `.github/`.
3. Faça commit diretamente na branch `main`.
4. No GitHub, abra **Settings → Pages**.
5. Em **Build and deployment → Source**, selecione **GitHub Actions**.
6. Abra **Actions** e aguarde a execução de **Publicar frontend no GitHub Pages** terminar com sucesso.
7. O jogo ficará disponível em `https://SEU-USUARIO.github.io/our-pink-world/`.

Não escolha `Deploy from a branch` para tentar selecionar `/frontend`: o workflow já publica essa pasta.

## Conferir os sprites

Depois de publicar, a prévia dos quatro personagens fica em:

`https://SEU-USUARIO.github.io/our-pink-world/personagens-preview.html`

O módulo `frontend/js/sprites.js` oferece `loadCharacterSprite()` e `drawCharacterFrame()` para carregar e desenhar os sprites.

## Backend futuro

A pasta `backend/` ainda não contém um servidor. O GitHub Pages publica arquivos estáticos e não executa Python, Flask ou Node.js. Quando o jogo precisar de contas ou salvamento online entre aparelhos, a API será hospedada separadamente e o frontend fará chamadas HTTP para ela.


## Atualização da Fase 2 — resposta final e sprite do casal

- As opções **Não** e **Sim!** da pergunta `Quer namorar comigo?` ficam disponíveis ao mesmo tempo.
- Escolher **Sim!** exibe `Não foi assim que aconteceu, não é a hora ainda` e mantém a pergunta na tela.
- Escolher **Não** quatro vezes leva à pergunta `Mas você pode ser minha melhor amiga, né?`; a opção `Sim!` conclui a fase.
- A vitória oferece `Jogar a fase 2 novamente`, reiniciando a fase.
- O casal sentado utiliza `frontend/assets/personagens/duo-criancas-sentados.png`, sprite transparente de Malu e Arthur crianças.
- O progresso da Fase 2 passou para a chave local `ourPinkWorld.phase2.v2`; isso reinicia apenas o progresso antigo da Fase 2 para evitar conflito com a nova sequência.


## Fase 3 — Dias difíceis

A terceira fase é uma cutscene silenciosa, sem diálogos ou narração. Ela apresenta:

1. Malu adulta discutindo ao mesmo tempo que Arthur adulto, cada um com uma silhueta de sombra (masculina e feminina).
2. Os dois caminhando até um banco de praça durante uma noite chuvosa.
3. Malu deitada no colo de Arthur enquanto os dois choram em silêncio.
4. O beijo dos dois.
5. A imagem escurecendo gradualmente até preto.

Os recursos visuais exclusivos da fase ficam em `frontend/assets/personagens/fase3-*`. A cutscene é controlada por `frontend/js/phase3.js` e integrada pelo menu em `frontend/js/main.js`. O botão `Voltar às fases` permanece disponível; ao concluir a cena, `Voltar à fase 3` permite reproduzi-la desde o começo.

Para testar localmente, execute `python -m http.server 8000` dentro de `frontend/` e abra `http://localhost:8000/`.
