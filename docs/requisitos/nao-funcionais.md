# Requisitos Não Funcionais

Requisitos de qualidade, segurança, privacidade, acessibilidade e arquitetura verificados no código e nos documentos da **AURA**.

---

## Segurança e Proteção de Dados

### RNF-01: Hashing Forte de Credenciais e Chaves de Recuperação

- **Critério:** Senhas e chaves pessoais de recuperação (`recoveryKey`) devem ser armazenadas exclusivamente como hashes **Argon2id**, nunca em texto plano; tokens de sessão usam hash SHA-256 (`node:crypto`).
- **Status:** :white_check_mark: **Implementado** (`auth.service.ts`, `sessions.service.ts`).

### RNF-02: Proteção de Sessão HTTP, CSRF e Cabeçalhos de Segurança

- **Critério:** Sessões devem trafegar em cookie `HttpOnly` (`aura_session`), mutações autenticadas devem exigir header `X-CSRF-Token` pareado ao cookie `aura_csrf`, e a API deve aplicar Helmet (CSP), CORS restrito e rate limit global + específico para `/auth/*` e mensagens do agente.
- **Status:** :white_check_mark: **Implementado** (`plugins/security.ts`, `authenticate.ts`).

### RNF-03: Minimização Estrita de Dados e Redação em Logs

- **Critério:** Nenhum dado civil (nome civil, CPF, telefone, e-mail) deve ser exigido no cadastro; logs estruturados do Fastify devem omitir tokens, cookies e payloads sensíveis.
- **Status:** :white_check_mark: **Implementado** (`shared/utils/logger.ts`, `schema.prisma`).

### RNF-04: Proteção contra Prompt Injection e Limite de Anexos

- **Critério:** Mensagens enviadas à Mentoria AURA devem passar por detecção de *prompt injection*; imagens anexadas em Lombadas e Mentoria devem aceitar apenas `PNG`, `JPEG` e `WebP` até **2 MB** com verificação SHA-256.
- **Status:** :white_check_mark: **Implementado** (`agent.safety.ts`, `situation-analyzer.ts`).

---

## Acessibilidade e Usabilidade

### RNF-05: Conformidade Alvo com WCAG 2.2 Nível AA

- **Critério:** Interface responsiva com suporte a zoom até 200%/400%, foco visível (`:focus-visible`), `skip-link`, alvos de toque mínimos (`>= 44x44px` recomendados) e alto contraste cromático.
- **Status:** :warning: **Em validação** — Tokens e regras CSS implementados; pendente auditoria automatizada (`axe-core`/Lighthouse) e manual com leitores de tela (`NVDA`/`VoiceOver`).

### RNF-06: Usabilidade Baseada nas 10 Heurísticas de Jakob Nielsen

- **Critério:** Feedback claro de carregamento/erro, linguagem simples, prevenção de erros e controle da usuária sem sobrecarga cognitiva.
- **Status:** :white_check_mark: **Implementado nos fluxos principais** (`StateFeedback.tsx`, `AppShell.tsx`, `accessibility.css`).

---

## Arquitetura, Manutenibilidade e Operação

### RNF-07: Tipagem Estrita e Validação de Contrato na Borda HTTP

- **Critério:** Backend e frontend compilam em TypeScript `strict` (`tsc --noEmit`), com validação de entradas/saídas HTTP e variáveis de ambiente via **Zod** + `fastify-type-provider-zod` e documentação automática OpenAPI/Swagger (`/docs`).
- **Status:** :white_check_mark: **Implementado** (`env.ts`, `swagger.ts`, `tsconfig.json`).

### RNF-08: Desacoplamento do Provedor de IA

- **Critério:** O agente conversacional deve operar via interface `AIProvider` intercambiável entre modo simulado local (`simulated`) e provedor externo compatível (`openai_compatible`) sem alterar regras de negócio ou testes.
- **Status:** :white_check_mark: **Implementado** (`agent/providers/`).

### RNF-09: Isolamento de Banco de Testes e Idempotência de Seed

- **Critério:** Testes de integração devem executar em banco separado (`aura_test`) sem afetar `aura_db`, e `prisma/seed.ts` deve ser idempotente.
- **Status:** :white_check_mark: **Implementado** (`vitest.config.ts`, `prisma/seed.ts`).

### RNF-10: Retenção Limitada de Indicadores e Rotina de Expurgo

- **Critério:** Indicadores na Base de Ameaças possuem prazo de retenção (`retentionExpiresAt`) com exclusão ou revisão após expiração.
- **Status:** :warning: **Definido / Parcial** — Campo persistido no schema Prisma; job agendado automático de limpeza ainda planejado.

### RNF-11: HTTPS/TLS e Gestão Formal de Incidentes em Produção

- **Critério:** Produção deve operar com `NODE_ENV=production` (`COOKIE_SECURE=true`), TLS válido e playbook formal de resposta a incidentes.
- **Status:** :clipboard: **Definido / Planejado** — Suporte de configuração pronto em `env.ts`; operacionalização depende do ambiente de deploy.
