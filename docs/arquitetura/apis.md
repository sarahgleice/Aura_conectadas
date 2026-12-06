# Catálogo de APIs (73 Endpoints Reais)

A API HTTP da **AURA** expõe **73 endpoints** organizados em **15 módulos** registrados em `backend/src/app.ts`, com contratos validados via Zod e documentação OpenAPI/Swagger disponível em `http://localhost:3333/docs` (`GET /docs/json`).

!!! warning "Divergência documentada no Swagger (`DIV-02`)"
    Em `backend/src/modules/knowledge/knowledge.routes.ts` (linha 127), a descrição Swagger de `POST /knowledge/pills/:pillId/quiz/submit` ainda cita *"quiz de 3 perguntas"*, embora o backend e o seed já implementem **5 perguntas** por pílula.

---

## 1. Saúde, Autenticação, Perfil e Preferências

| Módulo | Método | Rota | Autorização |
|---|---|---|---|
| **Health** | `GET` | `/health` | Pública |
| **Health** | `GET` | `/health/ready` | Pública |
| **Auth** | `POST` | `/auth/register` | Pública (rate limit Auth) |
| **Auth** | `POST` | `/auth/login` | Pública (rate limit Auth) |
| **Auth** | `POST` | `/auth/logout` | Autenticada + CSRF |
| **Auth** | `GET` | `/auth/me` | Autenticada |
| **Auth** | `POST` | `/auth/recovery` | Pública (rate limit Auth) |
| **Users** | `GET` | `/users/me` | Autenticada |
| **Users** | `PATCH` | `/users/me` | Autenticada + CSRF |
| **Preferences** | `GET` | `/users/me/preferences` | Autenticada |
| **Preferences** | `PATCH` | `/users/me/preferences` | Autenticada + CSRF |
| **Dashboard** | `GET` | `/dashboard` | Autenticada |

---

## 2. Proteção Pública & Lombadas de Segurança

| Módulo | Método | Rota | Autorização |
|---|---|---|---|
| **Protection** | `GET` | `/protection/guides` | **Pública (sem cadastro)** |
| **SafetyBumps** | `GET` | `/safety-bumps/scenarios` | Autenticada |
| **SafetyBumps** | `POST` | `/safety-bumps/analyze` | Autenticada + CSRF |
| **SafetyBumps** | `GET` | `/safety-bumps/history` | Autenticada |

---

## 3. LUME — Pílulas, Quiz 5Q, Hierarquia, Medalhas, Ranking e Trilhas

| Módulo | Método | Rota | Autorização |
|---|---|---|---|
| **Knowledge** | `GET` | `/knowledge/pills` | Autenticada |
| **Knowledge** | `GET` | `/knowledge/pills/:pillId` | Autenticada |
| **Knowledge** | `POST` | `/knowledge/pills/:pillId/read` | Autenticada + CSRF |
| **Knowledge** | `POST` | `/knowledge/pills/:pillId/quiz/submit` | Autenticada + CSRF |
| **Knowledge** | `GET` | `/knowledge/quiz/history` | Autenticada |
| **Knowledge** | `GET` | `/knowledge/hierarchy` | Autenticada |
| **Knowledge** | `GET` | `/knowledge/badges` | Autenticada |
| **Knowledge** | `GET` | `/knowledge/ranking` | Autenticada |
| **Knowledge** | `PATCH` | `/knowledge/ranking/visibility` | Autenticada + CSRF |
| **LUME** | `GET` | `/lume/tracks` | Autenticada |
| **LUME** | `GET` | `/lume/tracks/:trackId` | Autenticada |
| **LUME** | `GET` | `/lume/lessons/:lessonId` | Autenticada |
| **LUME** | `POST` | `/lume/lessons/:lessonId/start` | Autenticada + CSRF |
| **LUME** | `POST` | `/lume/lessons/:lessonId/complete` | Autenticada + CSRF |
| **LUME** | `POST` | `/lume/challenges/:challengeId/submit` | Autenticada + CSRF |
| **LUME** | `GET` | `/lume/progress` | Autenticada |
| **LUME** | `GET` | `/lume/history` | Autenticada |
| **LUME** | `GET` | `/lume/achievements` | Autenticada |
| **LUME** | `GET` | `/lume/certificates` | Autenticada |
| **LUME** | `GET` | `/lume/certificates/validate/:code` | **Pública** |

---

## 4. Mentoria AURA (Agente Conversacional)

| Módulo | Método | Rota | Autorização |
|---|---|---|---|
| **Agent** | `GET` | `/agent/status` | Autenticada |
| **Agent** | `GET` | `/agent/scenarios` | Autenticada |
| **Agent** | `POST` | `/agent/conversations` | Autenticada + CSRF |
| **Agent** | `GET` | `/agent/conversations` | Autenticada |
| **Agent** | `GET` | `/agent/conversations/:conversationId` | Autenticada |
| **Agent** | `POST` | `/agent/conversations/:conversationId/messages` | Autenticada + CSRF + Rate Limit |
| **Agent** | `PATCH` | `/agent/conversations/:conversationId/close` | Autenticada + CSRF |
| **Agent** | `PATCH` | `/agent/conversations/:conversationId/archive` | Autenticada + CSRF |
| **Agent** | `DELETE` | `/agent/conversations/:conversationId` | Autenticada + CSRF |

---

## 5. Camadas de Inteligência, Radar, Comunidade e Lembretes

| Módulo | Método | Rota | Autorização |
|---|---|---|---|
| **Behavioral** | `GET` | `/behavioral/overview` | Autenticada |
| **Behavioral** | `PUT` | `/behavioral/consent` | Autenticada + CSRF |
| **Behavioral** | `POST` | `/behavioral/consent/revoke` | Autenticada + CSRF |
| **Behavioral** | `POST` | `/behavioral/events` | Autenticada + CSRF |
| **Behavioral** | `POST` | `/behavioral/assessments/generate` | Autenticada + CSRF |
| **Social** | `GET` | `/social/overview` | Autenticada |
| **Threats (Radar)** | `GET` | `/threats/radar` | Autenticada |
| **Threats (Radar)** | `GET` | `/threats/radar/:radarId` | Autenticada |
| **Threats (Radar)** | `POST` | `/threats/radar` | **Analista / Admin + CSRF** |
| **Threats (Radar)** | `PATCH` | `/threats/radar/:radarId` | **Analista / Admin + CSRF** |
| **Threats (Base)** | `GET` | `/threats/intelligence/overview` | Autenticada |
| **Threats (Base)** | `POST` | `/threats/intelligence/reports` | Autenticada + CSRF |
| **Threats (Base)** | `GET` | `/threats/intelligence/indicators` | **Analista / Admin** |
| **Threats (Base)** | `PATCH` | `/threats/intelligence/indicators/:indicatorId/status` | **Analista / Admin + CSRF** |
| **Threats (Base)** | `POST` | `/threats/intelligence/correlations` | **Analista / Admin + CSRF** |
| **Threats (Base)** | `GET` | `/threats/intelligence/audit` | **Analista / Admin** |
| **Forum** | `GET` | `/forum/posts` | Autenticada |
| **Forum** | `POST` | `/forum/posts` | Autenticada + CSRF |
| **Forum** | `PATCH` | `/forum/posts/:postId` | Autenticada + CSRF |
| **Forum** | `DELETE` | `/forum/posts/:postId` | Autenticada + CSRF |
| **Forum** | `POST` | `/forum/posts/:postId/comments` | Autenticada + CSRF |
| **Forum** | `POST` | `/forum/reports` | Autenticada + CSRF |
| **Forum** | `GET` | `/forum/my-activity` | Autenticada |
| **Forum** | `POST` | `/forum/moderation/:eventId/contest` | Autenticada + CSRF |
| **Reminders** | `GET` | `/reminders/overview` | Autenticada |
| **Reminders** | `PUT` | `/reminders/preferences` | Autenticada + CSRF |
| **Reminders** | `POST` | `/reminders/generate` | Autenticada + CSRF |
| **Reminders** | `PATCH` | `/reminders/logs/:logId/view` | Autenticada + CSRF |
