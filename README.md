# Our Pink World

Jogo de história em pixel art criado como presente para Maria Luiza. O projeto contém cinco fases e roda no navegador, em celulares e em uma versão para Windows.

## Jogar no navegador

- Abra o endereço publicado pelo GitHub Pages.
- Para testar localmente, abra um terminal dentro de `frontend/`, execute `python -m http.server 8000` e acesse `http://localhost:8000/`.
- O projeto não possui backend ativo. O progresso é salvo localmente no navegador e no aparelho utilizado.

## Publicar no GitHub Pages

1. Envie o conteúdo deste repositório para a branch `main`.
2. No GitHub, abra **Settings → Pages** e selecione **GitHub Actions** como fonte.
3. O workflow `Publicar jogo no GitHub Pages` publica automaticamente a pasta `frontend/` a cada atualização da branch `main`.

## Instalar no celular

A versão mobile é uma PWA instalável (abre em janela própria e usa o ícone do jogo). Primeiro, publique o projeto no GitHub Pages e abra o endereço pelo navegador do aparelho.

- **Android:** abra no Chrome, toque no menu ⋮ e escolha **Instalar app** ou **Adicionar à tela inicial**. Quando o navegador oferecer o botão de instalação dentro do jogo, também é possível usá-lo.
- **iPhone:** abra o endereço no Safari, toque em **Compartilhar → Adicionar à Tela de Início**, ative **Abrir como App** quando a opção aparecer e toque em **Adicionar**.

A PWA não é um APK ou IPA distribuído por loja. No iPhone, a instalação pela Tela de Início é a forma simples de usar o jogo como aplicativo sem publicar na App Store. A cutscene em vídeo da Fase 3 precisa de conexão para ser carregada.

## Instalador para Windows

O instalador `.exe` é gerado pelo GitHub Actions:

1. Envie o repositório ao GitHub.
2. Abra a aba **Actions**.
3. Selecione **Gerar instalador para Windows** e clique em **Run workflow**.
4. Quando terminar, baixe o artefato **Our-Pink-World-Windows-Installer** na execução do workflow. Dentro dele estará `Our-Pink-World-Setup-1.0.0.exe`.

O instalador é criado sem assinatura digital de editora. O Windows pode exibir um aviso do SmartScreen na primeira execução; isso é esperado para aplicativos sem certificado de assinatura.

## Estrutura

- `frontend/`: jogo, fases, imagens, áudio e PWA.
- `backend/`: reservado para uma futura API; não é necessário para jogar esta versão.
- `desktop/`: aplicativo Electron e configuração do instalador Windows.
- `.github/workflows/`: publicação do site e geração do instalador.

## Créditos especiais

A carta dedicada à Maria Luiza está disponível no menu do jogo, em **Créditos especiais**.
