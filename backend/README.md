# Backend — Our Pink World

Esta pasta está reservada para o servidor do jogo. **O backend ainda não foi implementado** nesta versão.

## O que poderá ficar aqui

Quando o jogo precisar de recursos online, o servidor poderá oferecer uma API para:

- receber, validar e armazenar o progresso;
- recuperar o salvamento em outro aparelho;
- futuramente, gerenciar perfis ou contas, caso isso seja realmente necessário.

Possível estrutura futura:

```text
backend/
├── app.py
├── requirements.txt
├── .env.example
├── routes/
├── services/
├── models/
└── tests/
```

O salvamento da versão atual é feito no `localStorage` do navegador. O backend não participa da Fase 1 ainda.

## Publicação

O GitHub Pages publica apenas o frontend estático. Ele não executa Python, Flask, Node.js ou outro servidor. Quando a API for implementada, deverá ser hospedada separadamente em um serviço apropriado.

Não coloque senhas, tokens ou arquivos `.env` com credenciais no repositório.
