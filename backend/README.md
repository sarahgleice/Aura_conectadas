# AURA — Backend

API da plataforma **AURA**, um laboratório digital de inteligência comportamental, segurança e autonomia tecnológica para mulheres, incluindo mulheres com deficiência e neurodivergentes.

O backend já contempla:
- Fundação HTTP/Swagger/Saúde (`/health`, `/health/ready`, `/docs`)
- Identidade por nome de avatar exclusivo (sem exigência de e-mail, CPF ou telefone)
- Autenticação com Argon2id, chave pessoal de recuperação, sessões com cookie `HttpOnly` e proteção CSRF

---

## Tecnologias utilizadas

- **Node.js** (ESM + TypeScript em modo `strict`)
- **Fastify** + `@fastify/cookie` (servidor HTTP e cookies)
- **PostgreSQL 16** (banco de dados relacional)
- **Prisma ORM** (modelagem e migrations)
- **Argon2id** (`argon2`) e `node:crypto` (hashing de senhas, chaves e tokens)
- **Zod** + `fastify-type-provider-zod` (validação de ambiente e schemas)
- **OpenAPI / Swagger** (`@fastify/swagger` e `@fastify/swagger-ui`)
- **Segurança HTTP**: `@fastify/helmet`, `@fastify/cors`, `@fastify/rate-limit` e redação de campos sensíveis nos logs
- **Vitest** (testes unitários e de integração)

---

## Requisitos para execução

- **Node.js** 20+ (recomendado v22 ou v24 LTS)
- **npm** 10+
- **PostgreSQL** 16+ (local ou via **Docker Desktop** / Docker Compose)

---

## Configuração do ambiente

1. Acesse a pasta do backend:

```bash
cd backend
```

2. Instale as dependências:

```bash
npm install
```

3. Crie o arquivo `.env` a partir do `.env.example` e ajuste conforme seu ambiente local:

```bash
cp .env.example .env
```

No PowerShell (Windows):

```powershell
Copy-Item .env.example .env
```

Variáveis disponíveis em `.env`:

- `NODE_ENV`: ambiente de execução (`development`, `test`, `production`)
- `HOST`: endereço de bind do servidor (ex.: `0.0.0.0`)
- `PORT`: porta HTTP do servidor (padrão `3333`)
- `POSTGRES_PORT`: porta do PostgreSQL no Docker Compose (padrão `5433`)
- `DATABASE_URL`: string de conexão do PostgreSQL (`postgresql://usuario:senha@localhost:5433/aura_db?schema=public`)
- `CORS_ORIGIN`: origens permitidas separadas por vírgula (ex.: `http://localhost:3000`)
- `RATE_LIMIT_MAX`: máximo global de requisições por janela de tempo
- `RATE_LIMIT_TIME_WINDOW`: janela global do rate limit (ex.: `1 minute`)
- `AUTH_RATE_LIMIT_MAX`: máximo de tentativas em rotas de autenticação (`/auth/register`, `/auth/login`, `/auth/recovery`)
- `AUTH_RATE_LIMIT_TIME_WINDOW`: janela do rate limit de autenticação
- `SESSION_COOKIE_NAME`: nome do cookie HttpOnly de sessão (padrão `aura_session`)
- `CSRF_COOKIE_NAME`: nome do cookie CSRF (padrão `aura_csrf`)
- `SESSION_TTL_HOURS`: tempo de vida da sessão em horas (padrão `168` = 7 dias)
- `COOKIE_SECURE`: define flag `Secure` no cookie (`true` obrigatório em produção com HTTPS; opcional em desenvolvimento HTTP local; obrigatório `true` se `COOKIE_SAME_SITE=none`)
- `COOKIE_SAME_SITE`: política `SameSite` (`lax`, `strict` ou `none`)
- `AI_PROVIDER`: provedor do Agente AURA (`simulated` em desenvolvimento sem credenciais ou `openai_compatible` com API externa)
- `AI_API_KEY`: chave da API do provedor de IA (configurar apenas via `.env` em ambiente seguro, nunca no código)
- `AI_API_BASE_URL`: URL base da API compatível (opcional; padrão `https://api.openai.com/v1`)
- `AI_MODEL`: identificador do modelo (padrão `aura-simulated-v1`)
- `AI_TIMEOUT_MS`: timeout das chamadas externas de IA em ms (padrão `15000`)
- `AGENT_RATE_LIMIT_MAX`: máximo de mensagens enviadas ao agente por janela de tempo
- `AGENT_RATE_LIMIT_TIME_WINDOW`: janela do rate limit de mensagens do agente
- `LOG_LEVEL`: nível de log (`info`, `warn`, `error`, `silent`, etc.)

> O arquivo `.env` está listado no `.gitignore` e nunca deve ser versionado.

---

## Como iniciar o PostgreSQL

### Opção 1: Via Docker Compose (recomendado)

Na pasta `backend/`, execute:

```bash
docker compose up -d
```

Para verificar se o container está saudável:

```bash
docker compose ps
```

### Opção 2: PostgreSQL instalado localmente

Certifique-se de que o serviço do PostgreSQL está ativo e que o usuário, senha, porta e banco configurados em `DATABASE_URL` existem.

---

## Como executar migrations

Com o PostgreSQL ativo e o `.env` configurado:

```bash
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

> O comando `npm run prisma:seed` é idempotente e popula as trilhas, módulos, lições, desafios e medalhas iniciais do LUME sem duplicar registros.

Em ambientes de produção/CI, utilize:

```bash
npm run prisma:migrate:deploy
```

---

## Como iniciar o servidor

### Modo desenvolvimento (com reload automático)

```bash
npm run dev
```

### Build e execução em produção

```bash
npm run build
npm start
```

---

## Como executar testes e checagem de tipos

Os testes de integração usam o banco isolado **`aura_test`** no PostgreSQL (configurado em `vitest.config.ts`), sem alterar os dados do banco de desenvolvimento (`aura_db`).

Para preparar o banco de teste na primeira vez:

```powershell
docker compose exec -T postgres psql -U aura_user -d postgres -c "CREATE DATABASE aura_test;"
$env:DATABASE_URL="postgresql://aura_user:aura_local_dev_password@localhost:5433/aura_test?schema=public"; npx prisma migrate deploy
```

Depois, execute:

```bash
npm run typecheck
npm test
```

Para rodar testes em modo observação:

```bash
npm run test:watch
```

---

## Fluxos de identidade e autenticação

### 1. Criar conta (`POST /auth/register`)

- Envie `{ "avatarName": "sua.aura", "password": "SuaSenhaSegura1" }`.
- O nome de avatar é normalizado (trim + minúsculas) e garantido como único pelo PostgreSQL.
- A API emite os cookies `aura_session` (`HttpOnly`) e `aura_csrf`, e retorna a **`recoveryKey`** **uma única vez**.

> **Importante:** A chave de recuperação (`recoveryKey`) é responsabilidade exclusiva da usuária. A AURA armazena apenas seu hash Argon2id e **não consegue recuperá-la** caso seja perdida.

### 2. Autenticar (`POST /auth/login`)

- Envie `{ "avatarName": "sua.aura", "password": "SuaSenhaSegura1" }`.
- Em sucesso (`200`), novos cookies `aura_session` (`HttpOnly`) e `aura_csrf` são emitidos.

### 3. Consultar e atualizar perfil (`GET /auth/me`, `GET /users/me`, `PATCH /users/me`)

- Rotas autenticadas lêem automaticamente o cookie `aura_session`.
- Operações de escrita autenticadas (`PATCH /users/me`, `POST /auth/logout`) exigem também o cabeçalho `X-CSRF-Token` com o valor do cookie `aura_csrf`.

### 4. Encerrar sessão (`POST /auth/logout`)

- Envie o cookie `aura_session` e o cabeçalho `X-CSRF-Token` correspondente ao cookie `aura_csrf`.
- A sessão atual é removida do PostgreSQL e os cookies são limpos.

### 5. Recuperar senha (`POST /auth/recovery`)

- Envie `{ "avatarName": "sua.aura", "recoveryKey": "AURA-...", "newPassword": "NovaSenhaSegura2" }`.
- Ao validar a chave, a senha é atualizada com Argon2id e **todas as sessões ativas da conta são invalidadas**.

### Cookies em desenvolvimento vs. produção

- **Desenvolvimento local (HTTP)**: `COOKIE_SECURE=false` (padrão fora de produção) e `COOKIE_SAME_SITE=lax`.
- **Produção (HTTPS)**: `NODE_ENV=production` ativa `COOKIE_SECURE=true` automaticamente. Caso frontend e API estejam em domínios distintos, configure `COOKIE_SAME_SITE=none`, `COOKIE_SECURE=true` e `CORS_ORIGIN` com a origem exata do frontend.

---

## Endpoints e documentação local

Com o servidor em execução na porta `3333`:

- **Saúde (Liveness)**: `GET http://localhost:3333/health`
- **Prontidão (Readiness + PostgreSQL)**: `GET http://localhost:3333/health/ready`
- **Autenticação**:
  - `POST http://localhost:3333/auth/register`
  - `POST http://localhost:3333/auth/login`
  - `POST http://localhost:3333/auth/logout`
  - `GET http://localhost:3333/auth/me`
  - `POST http://localhost:3333/auth/recovery`
- **Perfil**:
  - `GET http://localhost:3333/users/me`
  - `PATCH http://localhost:3333/users/me`
- **Preferências e AURA Inclusive**:
  - `GET http://localhost:3333/users/me/preferences`
  - `PATCH http://localhost:3333/users/me/preferences`
  - Documentação técnica de acessibilidade: [`docs/aura-inclusive.md`](./docs/aura-inclusive.md)
- **Dashboard**:
  - `GET http://localhost:3333/dashboard`
- **LUME (Aprendizagem, Simulações, Gamificação e Certificados)**:
  - `GET http://localhost:3333/lume/tracks`
  - `GET http://localhost:3333/lume/tracks/:trackId`
  - `GET http://localhost:3333/lume/lessons/:lessonId`
  - `POST http://localhost:3333/lume/lessons/:lessonId/start`
  - `POST http://localhost:3333/lume/lessons/:lessonId/complete`
  - `POST http://localhost:3333/lume/challenges/:challengeId/submit`
  - `GET http://localhost:3333/lume/progress`
  - `GET http://localhost:3333/lume/history`
  - `GET http://localhost:3333/lume/achievements`
  - `GET http://localhost:3333/lume/certificates`
  - `GET http://localhost:3333/lume/certificates/validate/:code` (público)
- **Agente AURA (Núcleo Conversacional e Acolhimento)**:
  - `POST http://localhost:3333/agent/conversations`
  - `GET http://localhost:3333/agent/conversations`
  - `GET http://localhost:3333/agent/conversations/:conversationId`
  - `POST http://localhost:3333/agent/conversations/:conversationId/messages`
  - `PATCH http://localhost:3333/agent/conversations/:conversationId/close`
  - `DELETE http://localhost:3333/agent/conversations/:conversationId`
- **Documentação Swagger / OpenAPI**:
  - Interface visual: `http://localhost:3333/docs`
  - Especificação JSON: `http://localhost:3333/docs/json`
