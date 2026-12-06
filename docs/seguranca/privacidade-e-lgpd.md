# Segurança e LGPD — Privacidade por Design

A **AURA** adota **Privacy by Design** e **minimização estrita de dados** desde o modelo de identidade até a camada de inteligência.

---

## Privacidade por Design e Minimização de Dados

- **Zero coleta de dados civis:** O model `User` em `schema.prisma` armazena exclusivamente `id`, `avatarName` (máx. 30 caracteres), `passwordHash`, `recoveryKeyHash` e `role`. Não existem campos para CPF, RG, telefone, e-mail ou endereço.
- **Acesso sem cadastro na proteção essencial:** A [Central de Proteção](../modulos/central-de-protecao.md) funciona publicamente sem login e sem rastreamento pessoal.
- **Redação em logs:** `shared/utils/logger.ts` omite tokens, cookies e campos sensíveis dos logs do Fastify.
- **Pseudonimato na Comunidade e Ranking:** Fórum e Ranking exibem somente nomes de avatar, com opção explícita `hideFromRanking`.

---

## Consentimento e Proteção de Dados

| Aspecto LGPD | Status Real | Implementação no Sistema |
|---|---|---|
| **Consentimento granular e revogável** | :white_check_mark: **Implementado** | `BehavioralConsent` inicia `false`; aceita escolha por fonte e revogação com `purgeHistory: true`. |
| **Direito de eliminação / exclusão** | :white_check_mark: **Implementado** | Exclusão permanente de conversas (`DELETE /agent/conversations/:id`), exclusão de posts no fórum e expurgo de histórico comportamental. |
| **Sanitização na base de ameaças** | :white_check_mark: **Implementado** | `POST /threats/intelligence/reports` remove dados pessoais antes de armazenar a ocorrência. |
| **Retenção limitada de indicadores** | :warning: **Definido / Parcial** | Campo `retentionExpiresAt` modelado em `ThreatIndicator`; rotina agendada de limpeza automática ainda planejada. |
| **Gestão formal de incidentes** | :clipboard: **Planejado** | Definição de playbook operacional de resposta a incidentes e rotação de segredos em produção. |
