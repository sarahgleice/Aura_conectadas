# Arquitetura — Visão Geral

Toda a documentação desta seção foi levantada diretamente a partir do código-fonte real de `backend/` e `frontend/` no repositório `Aura_conectadas`.

---

## Stack Tecnológica Real

=== "Frontend (`frontend/`)"
    - **React** `19.1.0` + **React DOM** `19.1.0`
    - **TypeScript** `5.8.2` (`strict: true`, `noUnusedLocals`, `noUnusedParameters`)
    - **Vite** `6.3.5` com proxy de desenvolvimento `/api` → `http://127.0.0.1:3333`
    - **React Router DOM** `7.6.0` (22 páginas implementadas + shell responsivo)
    - **Lucide React** `0.511.0` para iconografia
    - **CSS Tokens & AURA Inclusive:** `tokens.css`, `accessibility.css`, `app.css`

=== "Backend (`backend/`)"
    - **Node.js** (ESM) + **TypeScript** `5.8.2` (`strict`)
    - **Fastify** `5.2.0` + `fastify-type-provider-zod` + **Zod** `3.24.2`
    - **PostgreSQL** `16` (via `docker-compose.yml` na porta `5433`) + **Prisma ORM** `6.5.0`
    - **Argon2id** (`argon2`) + `node:crypto` para hashing de senhas, chaves e sessões
    - **Segurança HTTP:** `@fastify/helmet`, `@fastify/cors`, `@fastify/cookie`, `@fastify/rate-limit`
    - **OpenAPI / Swagger:** `@fastify/swagger` + `@fastify/swagger-ui` (`/docs`)
    - **Testes:** **Vitest** `3.0.9` (11 arquivos em `backend/tests/`)

---

## Diagrama de Arquitetura Geral

```mermaid
flowchart TB
    subgraph FE["Frontend — React 19 + Vite 6 (22 páginas)"]
        UI["AppShell / Páginas / Welcome & Central Pública"]
        CTX["AuthContext + PreferencesContext (AURA Inclusive)"]
        API["apiRequest() — credentials: include + X-CSRF-Token"]
        UI --> CTX --> API
    end

    subgraph BE["Backend — Fastify 5 + Zod + TS Strict (15 módulos / 73 rotas)"]
        SEC["Helmet + CORS + Cookie + Rate Limit"]
        MW["AuthMiddlewares (aura_session HttpOnly + CSRF + RBAC)"]
        MOD["Rotas & Serviços Modulares"]
        AI["AIProvider Factory (simulated / openai_compatible) + agent.safety.ts"]
        SEC --> MW --> MOD
        MOD <--> AI
    end

    subgraph DB["Persistência — PostgreSQL 16 + Prisma ORM"]
        PRISMA["40 Models • 28 Enums • 7 Migrations SQL"]
    end

    API -->|"HTTP/JSON (/api)"| SEC
    MOD <-->|"Prisma Client"| PRISMA
```

---

## Estrutura Real de Diretórios

```text
Aura_conectadas/
├── README.md
├── DOCS_README.md                      # Guia deste portal de documentação
├── mkdocs.yml                          # Configuração MkDocs Material
├── requirements-docs.txt               # Dependências Python da documentação
├── .github/workflows/deploy.yml        # Deploy automatizado GitHub Pages
├── docs/                               # Fonte em Markdown deste portal
├── backend/
│   ├── docker-compose.yml              # PostgreSQL 16 (porta 5433)
│   ├── vitest.config.ts                # Banco isolado aura_test
│   ├── docs/aura-inclusive.md          # Contrato técnico de acessibilidade
│   ├── prisma/
│   │   ├── schema.prisma               # 40 models, 28 enums
│   │   ├── seed.ts                     # Seed idempotente
│   │   └── migrations/                 # 7 migrations SQL
│   ├── src/
│   │   ├── app.ts                      # Bootstrap Fastify e registro dos 15 módulos
│   │   ├── server.ts
│   │   ├── config/env.ts               # Validação Zod do .env
│   │   ├── database/prisma.ts
│   │   ├── plugins/                    # security.ts, swagger.ts
│   │   ├── shared/                     # errors/, middlewares/authenticate.ts, utils/logger.ts
│   │   └── modules/                    # agent, auth, behavioral, dashboard, forum, health,
│   │                                   # knowledge, lume, preferences, protection, reminders,
│   │                                   # safety-bumps, sessions, social, threats, users
│   └── tests/                          # 11 suítes unitárias e de integração
└── frontend/
    └── src/
        ├── App.tsx                     # Roteamento React Router 7
        ├── components/                 # AppShell, AuraLogo, StateFeedback, ModulePreviewPage
        ├── contexts/                   # AuthContext, PreferencesContext
        ├── pages/                      # 22 páginas funcionais
        ├── services/api.ts             # Fetch com credentials e CSRF
        ├── styles/                     # tokens.css, accessibility.css, app.css
        ├── types/aura.ts
        └── utils/fileImage.ts
```

---

## Arquitetura do Agente de IA (Desacoplada)

Em `backend/src/modules/agent/`:

- **`providers/ai-provider.types.ts`:** define o contrato comum independente de fornecedor.
- **`providers/ai-provider.factory.ts`:** seleciona `simulated-ai.provider.ts` (padrão local determinístico, sem credenciais externas) ou `openai-compatible-ai.provider.ts` (configurável via `AI_PROVIDER=openai_compatible`, `AI_API_KEY`, `AI_API_BASE_URL`, `AI_MODEL` e `AI_TIMEOUT_MS`).
- **`agent.safety.ts`:** classifica sinais de atenção/urgência e intercepta padrões de *prompt injection*.
- **`situation-analyzer.ts`:** compartilhado entre Mentoria e Lombadas de Segurança para validar imagens (base64 até 2 MB, SHA-256), identificar categorias de risco e consultar indicadores corroborados.
