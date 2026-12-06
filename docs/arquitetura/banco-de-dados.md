# Banco de Dados e Modelagem (PostgreSQL + Prisma)

O banco de dados relacional da **AURA** utiliza **PostgreSQL 16** gerenciado pelo **Prisma ORM 6.5.0** em `backend/prisma/schema.prisma`, contabilizando **40 models**, **28 enums** e **7 migrations SQL** versionadas.

---

## Domínios do Schema (`schema.prisma`)

| Domínio | Models Mapeados | Finalidade Principal |
|---|---|---|
| **Identidade, Sessão & Preferências** | `User`, `Session`, `UserPreferences` | Cadastro por `avatarName` único (sem e-mail/CPF/telefone), hashes Argon2id/SHA-256 e 10 flags de acessibilidade/ranking. |
| **LUME — Trilhas & Certificados** | `LumeTrack`, `LumeModule`, `LumeLesson`, `LumeChallenge`, `LumeChallengeOption`, `UserLessonProgress`, `UserChallengeAttempt`, `UserPointLedger`, `LumeBadge`, `UserBadge`, `LumeCertificate` | Motor de trilhas, lições, simulações, pontuação sem duplicidade (`@@unique([userId, sourceType, sourceId])`) e certificados com código de validação. |
| **Conhecimento — Pílulas & Quiz 5Q** | `KnowledgePill`, `PillQuizQuestion`, `UserPillRead`, `UserPillQuizAttempt`, `KnowledgeBadge`, `UserKnowledgeBadge`, `UserHierarchyHistory` | 10 pílulas com 5 questões cada, histórico de tentativas de quiz, 30 medalhas e evolução pelos 4 níveis hierárquicos. |
| **Mentoria AURA & Lombadas** | `AgentConversation`, `AgentMessage`, `SafetyCheck` | Conversas com urgência e checagens de texto/imagem com metadados de anexo. |
| **Camadas de Inteligência** | `BehavioralConsent`, `BehavioralEvent`, `BehavioralAssessment`, `ThreatCampaign`, `ThreatIndicator`, `ThreatOccurrence`, `ThreatIndicatorRelation`, `ThreatAuditLog`, `ThreatRadarItem` | Consentimento revogável no comportamental; base restrita de IoCs com retenção (`retentionExpiresAt`) e auditoria; itens do Radar. |
| **Comunidade AURA & Lembretes** | `ForumPost`, `ForumComment`, `ForumReport`, `ForumModerationEvent`, `UserReminderPreference`, `ReminderContent`, `UserReminderLog` | Fórum pseudônimo, denúncias, eventos contestáveis de moderação automática e histórico interno de lembretes. |

---

## Diagrama Entidade-Relacionamento Simplificado

```mermaid
erDiagram
    User ||--o| UserPreferences : "configura"
    User ||--o{ Session : "mantém"
    User ||--o{ SafetyCheck : "realiza"
    User ||--o{ AgentConversation : "conversa"
    AgentConversation ||--o{ AgentMessage : "contém"

    User ||--o{ UserPillRead : "lê"
    KnowledgePill ||--o{ PillQuizQuestion : "possui 5"
    KnowledgePill ||--o{ UserPillQuizAttempt : "registra"
    User ||--o{ UserKnowledgeBadge : "conquista"
    User ||--o{ UserHierarchyHistory : "evolui"

    User ||--o| BehavioralConsent : "autoriza ou revoga"
    User ||--o{ BehavioralEvent : "gera com consentimento"
    User ||--o{ BehavioralAssessment : "consolida"

    User ||--o{ ForumPost : "publica por avatar"
    ForumPost ||--o{ ForumComment : "recebe"
    User ||--o{ ForumModerationEvent : "pode contestar"

    ThreatCampaign ||--o{ ThreatIndicator : "agrupa"
    ThreatIndicator ||--o{ ThreatOccurrence : "corrobora"
```

---

## Histórico das 7 Migrations SQL

1. `20261205212130_init_users`
2. `20261205220800_add_auth_identity_and_sessions`
3. `20261205222834_add_user_preferences`
4. `20261205223916_add_lume_learning_engine`
5. `20261205225219_add_agent_conversations`
6. `20261206003107_add_knowledge_pills_hierarchy_badges_ranking`
7. `20261206011030_add_intelligences_safety_reminders_forum_radar`

---

## Seed Idempotente (`backend/prisma/seed.ts`)

O comando `npm run prisma:seed` popula sem duplicar registros:

- **10 Pílulas do Conhecimento** com **5 perguntas** cada (`knowledge.seed.ts` + `knowledge.extra-questions.ts`).
- **30 Medalhas** distribuídas em 6 categorias (`KnowledgeBadge`).
- **Trilhas, módulos, lições, desafios e medalhas LUME** (`lume.seed.ts`).
- **Campanhas, indicadores e itens do Radar de Ameaças** (`threats.seed.ts`).
- **Conteúdos iniciais da Comunidade AURA** (`forum.seed.ts`) e **Lembretes** (`reminders.seed.ts`).
