# Inteligência Social e Base de Ameaças

## 1. Inteligência Social (Dados Agregados)

**Implementação real:** `backend/src/modules/social/` (`GET /social/overview`) e `frontend/src/pages/SocialIntelligencePage.tsx`.

- **Finalidade:** Mapear tendências coletivas de segurança, categorias mais estudadas no LUME e dúvidas frequentes para orientar melhorias educativas.
- **Tratamento de dados:** Realiza exclusivamente agregações estatísticas (contagens e proporções), sem expor `userId`, `avatarName` ou textos individuais de relatos.
- **Privacidade:** Nenhuma participante consegue rastrear ou inferir a experiência de outra pessoa pelo painel social.

---

## 2. Base Restrita de Inteligência de Ameaças

**Implementação real:** `backend/src/modules/threats/` e `frontend/src/pages/ThreatIntelligencePage.tsx`.

### Finalidade e Ciclo de Verificação

Armazena indicadores técnicos sanitizados (URLs suspeitas, domínios, campanhas e ocorrências) em `ThreatCampaign`, `ThreatIndicator`, `ThreatOccurrence` e `ThreatIndicatorRelation`, seguindo o ciclo de status:

`reported` → `under_review` → `corroborated` / `verified_authority` / `discarded`

### Controle de Acesso (RBAC) e Auditoria

| Rota / Operação | `participant` | `analyst` / `admin` |
|---|---|---|
| `GET /threats/intelligence/overview` (resumo sanitizado) | :white_check_mark: Permitido | :white_check_mark: Permitido |
| `POST /threats/intelligence/reports` (envio sanitizado como `reported`) | :white_check_mark: Permitido | :white_check_mark: Permitido |
| `GET /threats/intelligence/indicators` (base bruta de IoCs) | :no_entry: `403 Forbidden` | :white_check_mark: Permitido |
| `PATCH .../status` e `POST .../correlations` | :no_entry: `403 Forbidden` | :white_check_mark: Permitido |
| `GET /threats/intelligence/audit` (`ThreatAuditLog`) | :no_entry: `403 Forbidden` | :white_check_mark: Permitido |

### Retenção Limitada

O schema define o campo `retentionExpiresAt` em `ThreatIndicator` para limitar o ciclo de vida de indicadores armazenados (a automação periódica de limpeza está mapeada como melhoria operacional planejada).
