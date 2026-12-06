# Controles de Segurança e Moderação Automática

Separação objetiva entre requisitos **implementados no código**, **definidos/parciais** e **planejados para ambiente de produção**.

---

## Segurança da Informação e das APIs

| Controle | Status Real | Evidência Técnica |
|---|---|---|
| **Hashing de senhas e chaves** | :white_check_mark: **Implementado** | **Argon2id** (`argon2`) para senha e `recoveryKey`; **SHA-256** (`node:crypto`) para tokens de sessão. |
| **Sessão `HttpOnly` + proteção CSRF** | :white_check_mark: **Implementado** | Cookies `aura_session` (`HttpOnly`) e `aura_csrf` + verificação de header `X-CSRF-Token` em mutações. |
| **Cabeçalhos HTTP, CORS e Rate Limit** | :white_check_mark: **Implementado** | `@fastify/helmet` (CSP), `@fastify/cors` por origem configurada e `@fastify/rate-limit` global + específico para Auth e Agente. |
| **Validação de entrada e upload** | :white_check_mark: **Implementado** | Schemas **Zod** em todas as rotas (`env.ts` e `*.schema.ts`); anexos limitados a `PNG`/`JPEG`/`WebP` até 2 MB com SHA-256. |
| **Prevenção de Prompt Injection** | :white_check_mark: **Implementado** | `agent.safety.ts` bloqueia tentativas de extração de prompt, API key ou bypass antes da resposta. |
| **Controle de acesso (RBAC)** | :white_check_mark: **Implementado** | Papéis `participant`, `analyst` e `admin` (`requireRole`); base bruta de IoCs, correlações e auditoria restritas a `analyst`/`admin`. |
| **Auditoria de ações sensíveis** | :white_check_mark: **Implementado** | `ThreatAuditLog` e `ForumModerationEvent` registrados no PostgreSQL. |
| **HTTPS/TLS e `COOKIE_SECURE=true` em produção** | :warning: **Definido / Parcial** | Configurado automaticamente quando `NODE_ENV=production`; depende de infraestrutura TLS no deploy. |
| **Rotina automatizada de expurgo (`retentionExpiresAt`)** | :clipboard: **Planejado** | Campo já existe no schema; agendamento de limpeza automática pendente. |

---

## Moderação Automática da Comunidade

A moderação automática em `backend/src/modules/forum/forum.protection.ts` opera de forma **preventiva e proporcional**:

- **Atuação pré-publicação:** impede que CPF, e-mail, telefone, endereço/*doxxing*, assédio direto ou spam com `>= 3` links sejam gravados e exibidos.
- **Respeito à leitura passiva:** não rastreia nem penaliza quem apenas lê publicações.
- **Direito de contestação:** todo bloqueio gera `ForumModerationEvent` com código de gatilho e justificativa, permitindo contestação formal via `POST /forum/moderation/:eventId/contest`.
