# Our Pink World ♡

Jogo de romance em pixel art para Arthur e Malu, com foco em celulares. O frontend roda no navegador e é publicado pelo GitHub Pages; a pasta `backend/` fica reservada para uma futura API.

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
│   │   └── phase1.js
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

## O que já está implementado

- Tela inicial rosa com os botões Iniciar, Salvar e Créditos especiais.
- Seleção das cinco fases; a Fase 1 está jogável. As fases 2 a 5 ainda são provisórias.
- Fase 1: casa de madeira vista de cima, dividida em sala, cozinha, quarto e ateliê, com decoração em tons de rosa.
- Malu criança é a personagem controlada. Arthur criança observa de longe e foge quando Malu se aproxima.
- Cada aproximação dispara uma perseguição e deixa um dos seis objetos colecionáveis no caminho.
- Depois de recolher os seis objetos, abre um quebra-cabeça 3 x 2 com a imagem fornecida pelo usuário.
- Os móveis têm detalhes em pixel art, sombras e contornos; os personagens e os objetos usam ordenação por profundidade para que um móvel possa aparecer na frente do personagem quando ele passa atrás dele.
- As hitboxes dos móveis foram reduzidas para áreas pequenas junto às bases, e a área de colisão do personagem também foi ajustada para permitir circular mais perto dos objetos.
- O botão **← Fases** permanece acessível durante a introdução, a exploração, o quebra-cabeça e a cutscene; voltar não apaga as peças recolhidas. A tecla **Esc** faz a mesma coisa no computador.
- Ao concluir o quebra-cabeça, acontece uma cutscene com animações de fala, alegria e risada da Malu. A conversa termina com os dois se tornando amigos, sem antecipar a fase de melhores amigos.
- Controles por teclado e por botões de toque, com botão para correr e interagir.
- Salvamento local do progresso no navegador/aparelho. Esta revisão usa uma nova versão da chave de salvamento da Fase 1 para evitar que posições/progresso antigos prejudiquem os novos colisores e a cutscene; ao abrir a atualização pela primeira vez, a Fase 1 começa novamente.

### Diálogo após o quebra-cabeça

1. **Arthur:** Tu nunca viu naruto não?
2. **Malu:** HAHAHA é sério?
3. **Arthur:** É queria falar com você mas tava com vergonha
4. **Malu:** Tudo bem, meu nome é Malu, prazer!
5. **Arthur:** Quer ver anime comigo?
6. **Malu:** Quero, esquisito!

Depois da última fala, a tela mostra: **Parabéns, vocês agora são amigos!**

## Controles da Fase 1

### Celular

- Use as setas na parte inferior para movimentar Malu.
- Segure **Correr** para andar mais rápido.
- Aproxime-se dos brilhos deixados por Arthur e toque em **Interagir** para recolher os objetos.
- No quebra-cabeça, toque em uma peça e depois no espaço onde ela encaixa.

### Computador

- Setas ou **W A S D**: movimentar.
- **Shift**: correr.
- **E**, **Enter** ou **Espaço**: interagir/recolher.
- **Esc**: voltar à seleção de fases, inclusive durante a introdução, o quebra-cabeça ou a cutscene.
- **← Fases**: botão no topo da tela para voltar à seleção de fases sem perder o progresso.

## Como testar no computador

Como o jogo usa módulos JavaScript (`type="module"`), não abra o `index.html` com duplo clique (`file://`). Use um servidor local.

1. Abra um terminal dentro da pasta `frontend/`.
2. Execute:

   ```bash
   python -m http.server 8000
   ```

3. No navegador, acesse `http://localhost:8000/`.

Se o computador não tiver Python, também é possível usar a extensão **Live Server** do Visual Studio Code. No celular, o jeito mais simples de testar é publicar pelo GitHub Pages e abrir o endereço gerado.

## Como publicar no GitHub Pages

O workflow `.github/workflows/deploy-pages.yml` envia somente a pasta `frontend/` ao GitHub Pages. O backend permanece no repositório e não é publicado como site.

1. Extraia todos os arquivos do ZIP do projeto.
2. Envie o conteúdo extraído para a raiz do repositório `our-pink-world`, preservando as pastas `frontend/`, `backend/` e `.github/`.
3. Faça commit e envie as alterações para a branch `main`.
4. No GitHub, abra **Settings → Pages**.
5. Em **Build and deployment → Source**, selecione **GitHub Actions**.
6. Abra a aba **Actions** e verifique a execução de **Publicar frontend no GitHub Pages**.
7. Quando a execução terminar com sucesso, o site aparecerá em `https://SEU-USUARIO.github.io/our-pink-world/`.

Não selecione `Deploy from a branch` para tentar escolher `/frontend`: o workflow já publica a pasta correta.

## Conferir os sprites

Depois de publicar, a prévia dos quatro personagens ficará em:

`https://SEU-USUARIO.github.io/our-pink-world/personagens-preview.html`

As folhas individuais medem 432 x 960 pixels e possuem grade de 3 colunas x 4 linhas; cada quadro mede 144 x 240 pixels. As linhas representam frente, perfil esquerdo, perfil direito e costas.

O módulo `frontend/js/sprites.js` oferece `loadCharacterSprite()` e `drawCharacterFrame()` para carregar e desenhar os sprites em Canvas.

## Salvamento e backend

O salvamento atual usa `localStorage`. Ele guarda o progresso apenas no navegador e aparelho em que a pessoa está jogando; não sincroniza automaticamente entre celulares. A pasta `backend/` ainda não contém servidor. O GitHub Pages publica somente arquivos estáticos e não executa Python, Flask ou Node.js. Quando o jogo precisar de contas ou salvamento online, a API será hospedada separadamente e o frontend fará chamadas HTTP para ela.
