# Módulo 05 — Comunidade AURA

**Status real:** :white_check_mark: **Implementado** (`forum.routes.ts` + `forum.protection.ts` + `SupportForumPage.tsx`)

A **Comunidade AURA** é o espaço de interação, acolhimento e troca de experiências entre participantes, estruturado em torno do pseudonimato por avatar e da proteção automática proporcional.

---

## Funcionamento e Participação

- **Identidade pseudônima:** Todas as publicações e comentários exibem exclusivamente o `avatarName` da autora.
- **Leitura passiva respeitada:** Ler o fórum sem publicar ou comentar é totalmente permitido e **nunca** gera penalidade ou perda de pontuação.
- **6 Categorias (`ForumCategory`):**
  - `duvidas_seguranca` — Dúvidas de Segurança
  - `troca_experiencias` — Troca de Experiências
  - `apoio_emocional` — Apoio Emocional
  - `privacidade` — Privacidade
  - `direitos_digitais` — Direitos Digitais
  - `acessibilidade` — Acessibilidade
- **Autonomia da autora:** Pode editar (`PATCH /forum/posts/:postId`) e excluir (`DELETE /forum/posts/:postId`) suas próprias publicações, além de consultar seu histórico (`GET /forum/my-activity`).

---

## Proteção Automática e Regras de Convivência

O filtro `evaluateForumContentSafety()` (`backend/src/modules/forum/forum.protection.ts`) analisa publicações e comentários **antes** da gravação no banco:

| Regra (`triggerCode`) | O que Bloqueia Antes de Publicar | Objetivo de Proteção |
|---|---|---|
| `personal_data_cpf` | Padrões de CPF | Evitar exposição documental própria ou de terceiras. |
| `personal_data_email` | Endereços de e-mail | Preservar o pseudonimato por avatar. |
| `personal_data_phone` | Telefones brasileiros | Prevenir contato indesejado e assédio externo. |
| `doxxing_or_identity_probing` | Endereço completo, CEP + número ou tentativas de descobrir identidade real | Impedir *doxxing* e quebra de anonimato. |
| `harassment_or_threat` | Ameaças diretas, chantagem ou agressões verbais explícitas | Garantir espaço psicologicamente seguro. |
| `spam_or_bulk_links` | Publicações com `>= 3` URLs seguidas | Bloquear bots, spam promocional e distribuição de phishing. |

### Denúncias e Contestação Auditável

- Participantes podem denunciar conteúdos inadequados via `POST /forum/reports`.
- Caso uma autora considere um bloqueio automático incorreto, pode registrar contestação em `POST /forum/moderation/:eventId/contest`, preservada na trilha `ForumModerationEvent`.
