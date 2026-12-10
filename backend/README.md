# Backend — Our Pink World

Esta pasta fica reservada para o servidor do jogo. **O backend ainda não foi implementado** nesta versão.

## O que ficará aqui futuramente

Quando o jogo precisar guardar o progresso online e permitir recuperar o salvamento em outro aparelho, o backend poderá fornecer uma API para:

- receber e validar o progresso do jogo;
- gravar e recuperar o salvamento;
- futuramente, identificar a jogadora/jogador, caso seja necessário ter contas.

Uma possível organização quando começarmos essa etapa:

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

A tecnologia do servidor (por exemplo, Python com Flask) será definida antes de implementar a API.

## Importante sobre publicação

O GitHub Pages publica apenas o frontend estático. Ele não executa Python, Flask, Node.js ou outro servidor. Quando o backend existir, ele deverá ser hospedado separadamente em um serviço que execute aplicações de servidor. O frontend fará requisições HTTP para a URL dessa API.

Não coloque senhas, tokens ou arquivos `.env` com credenciais no repositório.
