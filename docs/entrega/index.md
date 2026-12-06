# Entrega do Projeto

Esta seção reúne os documentos oficiais, entregas técnicas verificadas no repositório e referências de apresentação da **AURA** no **Hackathon Conectadas** (**Equipe Atena Lav**).

---

## Documentos Oficiais

| Documento / Artefato | Natureza | Localização / Referência | Status |
|---|---|---|---|
| **Novo MVP Consolidado (PDF)** | Briefing estratégico e escopo funcional aprovado | Material consolidado da equipe (base documental deste portal) | :white_check_mark: Aprovado |
| **Portal de Documentação AURA** | Documentação técnica e estratégica navegável (MkDocs Material) | `mkdocs.yml` + `docs/` | :white_check_mark: Implementado |
| **Especificação AURA Inclusive** | Contrato técnico de acessibilidade e preferências | `backend/docs/aura-inclusive.md` | :white_check_mark: Implementado |
| **Documentação da API (Swagger/OpenAPI)** | Contrato interativo das 73 rotas HTTP | `http://localhost:3333/docs` e [APIs](../arquitetura/apis.md) | :white_check_mark: Implementado |
| **Guia de Execução do Backend** | Setup PostgreSQL, Prisma, migrations, testes e variáveis | `backend/README.md` | :white_check_mark: Implementado |
| **Guia do Portal de Documentação** | Instalação, execução e publicação no GitHub Pages | `DOCS_README.md` | :white_check_mark: Implementado |

---

## Apresentações

| Material | Descrição | Status |
|---|---|---|
| **Deck de Apresentação / Pitch (Hackathon Conectadas)** | Slides oficiais de apresentação da proposta, jornada e demonstração da AURA para a banca | *Planejado / A anexar pela equipe* |
| **Roteiro de Demonstração Guiada** | 6 cenários de demonstração nas Lombadas e Mentoria + jornada de 5 etapas | :white_check_mark: Disponível no código (`DEMO_SAFETY_SCENARIOS`) |

!!! info "Transparência documental"
    Os links para apresentações externas ou slides finais serão vinculados aqui assim que publicados oficialmente pela Equipe Atena Lav.

---

## Entregáveis Técnicos Verificados no Repositório

| Entregável | Evidência Real no Código | Status Real |
|---|---|---|
| **Backend API REST (Fastify 5 + TypeScript strict)** | `backend/src/app.ts` — 15 módulos de rotas, 73 endpoints HTTP | :white_check_mark: Implementado |
| **Banco de Dados Relacional (PostgreSQL 16 + Prisma)** | `backend/prisma/schema.prisma` — 40 models, 28 enums, 7 migrations | :white_check_mark: Implementado |
| **Seed Idempotente Educativo e Comunitário** | `backend/prisma/seed.ts` — 10 pílulas (5Q), 30 medalhas, trilhas LUME, radar, fórum e lembretes | :white_check_mark: Implementado |
| **Suíte Automatizada de Testes (Vitest)** | `backend/tests/` — 11 arquivos de testes unitários e de integração (`aura_test`) | :white_check_mark: Implementado |
| **Frontend Web (React 19 + Vite 6)** | `frontend/src/pages/` — 22 páginas funcionais + `AURA Inclusive` | :white_check_mark: Implementado (ver ressalva abaixo) |
| **Telas Frontend para Trilhas e Certificados (`/lume/*`)** | Backend pronto em `lume.routes.ts` (11 rotas); frontend ainda sem páginas conectadas | :warning: Parcial / Planejado no Frontend |
| **Workflow GitHub Pages da Documentação** | `.github/workflows/deploy.yml` | :white_check_mark: Implementado |

Consulte também o [Histórico de Versões](historico-versoes.md) para acompanhar branches e commits reais do repositório.
