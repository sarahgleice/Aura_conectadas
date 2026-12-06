# Fluxos de Processamento, Autenticação e Segurança

## Autenticação Anônima, Sessões e CSRF

A arquitetura de autenticação da AURA foi desenhada para proteger a usuária sem coletar dados civis (`e-mail`, `CPF`, `telefone`):

```mermaid
sequenceDiagram
    participant U as Usuária (Navegador)
    participant FE as Frontend (api.ts)
    participant API as Backend Fastify (auth.routes.ts)
    participant DB as PostgreSQL (users / sessions)

    U->>FE: Informa avatarName + password
    FE->>API: POST /auth/register
    API->>API: Normaliza avatarName + Hash Argon2id (senha e recoveryKey)
    API->>DB: Grava User + Session (token SHA-256)
    API-->>FE: Set-Cookie aura_session (HttpOnly) + aura_csrf + recoveryKey (1x)
    FE-->>U: Exibe recoveryKey única para guarda pessoal

    Note over FE,API: Em requisições mutáveis (POST/PUT/PATCH/DELETE)
    FE->>API: Header X-CSRF-Token (lido do cookie aura_csrf) + aura_session
    API->>API: Valida sessão em DB + pareamento CSRF
```

### Garantias de Segurança de Sessão

- **`aura_session` (`HttpOnly`):** inacessível via JavaScript do navegador, mitigando roubo de sessão por XSS.
- **`aura_csrf` + `X-CSRF-Token`:** exigido em todas as operações de escrita autenticadas (`POST`, `PUT`, `PATCH`, `DELETE`).
- **`COOKIE_SECURE` e `COOKIE_SAME_SITE`:** em `NODE_ENV=production`, `Secure=true` é ativado automaticamente.
- **`POST /auth/recovery`:** exige `avatarName`, `recoveryKey` e `newPassword`; ao validar o hash Argon2id da chave, reescreve a senha e invalida todas as sessões ativas da conta.

---

## Fluxo de Processamento: Lombadas → LUME → Mentoria

1. **Entrada nas Lombadas (`POST /safety-bumps/analyze`):**
   - Valida imagem opcional (`validateImageAttachment`: PNG/JPEG/WebP até 2 MB, cálculo de SHA-256).
   - Analisa sinais contextuais via `analyzeSituationContext()` e busca correspondências sanitizadas em `ThreatIndicator` apenas com status `corroborated` ou `verified_authority`.
   - Verifica `BehavioralConsent`: só registra `BehavioralEvent` se `consented === true` e `trackSafetyChecks === true`.
2. **Aprendizagem no LUME (`POST /knowledge/pills/:pillId/quiz/submit`):**
   - Valida as 5 respostas contra `PillQuizQuestion`, calcula acertos e registra tentativa em `UserPillQuizAttempt`.
   - Atualiza pontos sem duplicidade via `UserPointLedger`, recalcula nível em `UserHierarchyHistory`, avalia 30 medalhas em `UserKnowledgeBadge` e retorna uma das 4 faixas adaptativas.
3. **Orientação na Mentoria (`POST /agent/conversations/:conversationId/messages`):**
   - Executa avaliação de urgência e prevenção de *prompt injection* (`agent.safety.ts`).
   - Consulta preferências de linguagem simples (`simplifiedLanguage`) e gera resposta pelo `AIProvider` ativo (`simulated` ou `openai_compatible`).

---

## Fluxo de Proteção Automática da Comunidade

Antes de salvar qualquer publicação (`POST /forum/posts`) ou comentário (`POST /forum/posts/:postId/comments`), `evaluateForumContentSafety()` verifica:

1. Padrões de CPF, e-mail ou telefone brasileiro;
2. Expressões de *doxxing*, endereço completo ou tentativa de descobrir identidade real;
3. Linguagem de assédio ou ameaça direta;
4. Quantidade excessiva de links externos (`>= 3` URLs).

Se qualquer regra disparar, o conteúdo **não é publicado**, a autora recebe explicação clara e o evento fica registrado em `ForumModerationEvent` para eventual contestação.
