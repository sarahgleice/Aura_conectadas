# Inteligência Comportamental e Consentimento

**Implementação real:** `backend/src/modules/behavioral/` (`behavioral.routes.ts`, `behavioral.service.ts`) e `frontend/src/pages/BehavioralIntelligencePage.tsx`.

---

## Finalidade e Escopo

A **Inteligência Comportamental** apoia a personalização da aprendizagem e a identificação de padrões contextuais de risco (como `pressao_psicologica`, `manipulacao`, `coercao`, `isolamento`, `controle`, `chantagem`, `exploracao`, `inducao_decisao` e `fraude_engenharia_social`) exclusivamente a partir de ações voluntárias dentro da AURA.

---

## Fontes de Informação Autorizadas

O model `BehavioralConsent` permite controle granular por fonte:

1. **`trackAgentInteractions`** — interações na Mentoria AURA (`agent_interaction`).
2. **`trackSafetyChecks`** — checagens nas Lombadas de Segurança (`safety_check`).
3. **`trackLearningProgress`** — reflexões e evolução educacional no LUME (`learning_reflection`).
4. **Relatos voluntários diretos** — registrados explicitamente via `POST /behavioral/events` (`voluntary_report`).

---

## Consentimento Específico e Revogável

| Regra | Comportamento Implementado |
|---|---|
| **Padrão inicial (Opt-in)** | `BehavioralConsent.consented = false` por padrão até autorização explícita da usuária (`PUT /behavioral/consent`). |
| **Bloqueio sem consentimento** | Tentativas de registrar eventos ou gerar avaliação sem consentimento ativo são rejeitadas. |
| **Revogação imediata** | `POST /behavioral/consent/revoke` registra `revokedAt` e interrompe imediatamente novos registros. |
| **Direito à exclusão (`purgeHistory`)** | Ao revogar com `purgeHistory: true`, todos os registros de `BehavioralEvent` e `BehavioralAssessment` da usuária são apagados do PostgreSQL. |
| **Aviso de limitações** | Toda avaliação (`BehavioralAssessment`) inclui `limitationsNotice` explícito informando que não constitui diagnóstico psicológico nem certeza absoluta. |
