# Our Pink World ♡

Jogo de romance em pixel art para Arthur e Malu. O projeto está separado em frontend e backend para facilitar o desenvolvimento das próximas fases.

## Estrutura atual

```text
our-pink-world/
├── frontend/                 # Parte visual que roda no navegador
│   ├── index.html
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   └── main.js
│   └── assets/
│       └── cenarios/
│           └── coracao.svg
├── backend/                  # Reservado para a futura API (ainda não implementada)
│   └── README.md
└── .github/
    └── workflows/
        └── deploy-pages.yml  # Publica somente a pasta frontend no GitHub Pages
```

## Alterações nesta versão

- Removidos os laços desenhados por CSS/HTML. Os enfeites em emoji, como 🎀, foram mantidos.
- Removido o botão **Sair**.
- Menu inicial com três opções: **Iniciar o jogo**, **Salvar** e **Créditos especiais**.
- Mantidas a seleção com coração, a transição para a escolha das fases, a cartinha provisória e o salvamento local.
- Separadas as pastas `frontend/` e `backend/`.

## Como testar no computador

O jeito mais simples é abrir `frontend/index.html` no navegador. Também é possível iniciar um servidor local:

```bash
cd frontend
python -m http.server 8000
```

Depois, abra `http://localhost:8000` no navegador.

## Como publicar no GitHub Pages

O fluxo pronto em `.github/workflows/deploy-pages.yml` envia **somente a pasta `frontend/`** ao GitHub Pages. Assim, o backend fica no repositório, mas não é publicado como parte do site.

1. Crie um repositório chamado `our-pink-world` no GitHub.
2. Envie todos os arquivos e pastas deste projeto para a raiz do repositório. É importante enviar também a pasta oculta `.github/` e o arquivo `deploy-pages.yml` que está dentro dela.
3. No repositório, abra **Settings → Pages**.
4. Em **Build and deployment → Source**, selecione **GitHub Actions**.
5. Abra a aba **Actions** e confira a execução do workflow **Publicar frontend no GitHub Pages**. A publicação será iniciada automaticamente quando você enviar os arquivos para a branch `main`.
6. Quando a execução terminar com sucesso, o endereço do site aparecerá em **Settings → Pages**. O formato será `https://SEU-USUARIO.github.io/our-pink-world/`.

Não selecione `Deploy from a branch` para tentar escolher `/frontend`: a publicação direta por branch aceita a raiz (`/`) ou a pasta `/docs`. O workflow já resolve a publicação da pasta `frontend/`.

## Frontend e backend: diferença importante

O frontend atual funciona sem servidor e usa `localStorage` para salvar a seleção de tela/fase no navegador e aparelho em que o jogo foi aberto. Esse salvamento não sincroniza entre celulares.

A pasta `backend/` está preparada para receber a API futuramente, mas ainda não contém servidor. O GitHub Pages não executa backend; quando implementarmos essa parte, hospedaremos a API separadamente e conectaremos o frontend a ela.

## Estado do jogo

As cinco fases ainda são opções provisórias na tela de seleção. A programação dos desafios e cutscenes será feita nas próximas etapas.
