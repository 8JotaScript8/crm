# Contexto
Estou fazendo um CRM (React + Node/Express + banco) para portfólio
e preparação para entrevistas técnicas de estágio/júnior.

# Stack
- Linguagem: TypeScript (back-end e front-end)
- Back-end: Node + Express, em `server/`
- Front-end: React, em `client/` (ainda não criado)
- Banco: PostgreSQL na nuvem (Neon), acessado com `pg` (SQL puro)
- Migrations: `node-pg-migrate`, em SQL, em `server/migrations/`
- Validação: Zod

# Roadmap
1. [x] Estrutura do projeto e API mínima em Express
2. [ ] Banco de dados e CRUD de contatos
3. [ ] Telas em React consumindo a API
4. [ ] Login com JWT e rotas protegidas
5. [ ] Funil de vendas (negócios por etapa)
6. [ ] Testes, deploy e README
7. [ ] Docker: containerizar API e banco (quero aprender, não pular)

# Como trabalhar comigo
- Antes de escrever código, explique em poucas linhas o que vai fazer e por quê.
- Faça mudanças pequenas, uma funcionalidade por vez.
- Depois de cada mudança, explique as partes importantes do código
  (não linha por linha, só o que um entrevistador perguntaria).
- Quando houver mais de uma opção (ex: Mongo vs Postgres, fetch vs axios),
  mostre os prós e contras e me deixe escolher.
- Sugira uma mensagem de commit ao final de cada etapa.
- Registre cada decisão e mudança de arquitetura na página de arquitetura
  do CRM no meu Notion, não em arquivos do projeto. Se o conector do Notion
  não estiver disponível, avise e anote em `docs/ARQUITETURA.md` (fora do Git)
  para passar ao Notion depois.
- Ao final de cada sessão, me faça 3 perguntas de entrevista
  sobre o que fizemos hoje.
