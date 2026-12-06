# Histórico de Versões

Registro fiel das versões, branches e marcos técnicos verificados diretamente no histórico Git do repositório `sarahgleice/Aura_conectadas`.

---

## Estrutura de Branches no Repositório

| Branch | Commit Apontado | Finalidade | Status |
|---|---|---|---|
| `main` | `1828439` | Branch principal estável inicial (contém `README.md` institucional inicial) | :lock: Preservada |
| `feat/aura-mvp` | `1480399` | Entrega consolidada do MVP (backend, frontend, inteligências e proteção) | :white_check_mark: Base do MVP |
| `dev` | `1480399` + docs | Branch ativa de desenvolvimento contínuo e construção do portal de documentação | :hammer_and_wrench: Ativa |

---

## Linha do Tempo de Commits Auditados

| Data | Referência | Descrição Real | Escopo Afetado |
|---|---|---|---|
| **2026-12-05** | `d99e180` | `Initial commit` — Inicialização do repositório `Aura_conectadas` | Estrutura base |
| **2026-12-05** | `1828439` | `Expand README with AURA platform information` — Documentação inicial da visão geral | `README.md` |
| **2026-12-05** | `1480399` | `feat: implement AURA MVP backend, frontend, intelligences and protection modules` | `backend/` (7 migrations, 15 módulos, 11 testes) + `frontend/` (22 páginas) |
| **2026-12-06** | Branch `dev` | Criação da branch `dev` e implementação do Portal de Documentação Técnica e Estratégica (MkDocs Material) | `mkdocs.yml`, `docs/`, `DOCS_README.md`, `.github/workflows/deploy.yml` |

---

## Evolução das Migrations no Banco de Dados (Prisma)

| Ordem | Migration SQL | Escopo Introduzido |
|---|---|---|
| 1 | `20261205212130_init_users` | Tabela inicial `users` |
| 2 | `20261205220800_add_auth_identity_and_sessions` | Identidade por avatar, hash de recuperação e sessões |
| 3 | `20261205222834_add_user_preferences` | Preferências de acessibilidade (`AURA Inclusive`) |
| 4 | `20261205223916_add_lume_learning_engine` | Trilhas, módulos, lições, desafios, medalhas e certificados LUME |
| 5 | `20261205225219_add_agent_conversations` | Conversas e mensagens da Mentoria AURA |
| 6 | `20261206003107_add_knowledge_pills_hierarchy_badges_ranking` | 10 Pílulas, quiz, 4 níveis de hierarquia e 30 medalhas |
| 7 | `20261206011030_add_intelligences_safety_reminders_forum_radar` | Inteligência Comportamental, Ameaças/Radar, Lombadas, Lembretes e Comunidade |

!!! note "Integridade de versionamento"
    A aplicação principal (`backend/` e `frontend/`) não foi alterada durante a construção deste portal de documentação. As próximas evoluções de produto seguem registradas no [Cronograma e Roadmap](../metodologia/cronograma-e-roadmap.md).
