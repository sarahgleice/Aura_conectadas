# Metodologia de Trabalho e Etapas do MVP

## Metodologia de Desenvolvimento

O desenvolvimento da **AURA** pela **Equipe Atena Lav** no **Hackathon Conectadas** segue uma abordagem **iterativa, incremental e orientada ao MVP consolidado**, combinando:

1. **Descoberta e consolidação estratégica:** definição do problema de letramento e proteção digital feminina, evolução do escopo restrito a golpes para múltiplas violências digitais e consolidação dos 5 módulos + camada transversal.
2. **Arquitetura orientada a contratos e segurança:** modelagem relacional incremental via migrations Prisma (7 migrations versionadas), validação estrita por schemas Zod e cobertura contínua por testes Vitest em banco isolado (`aura_test`).
3. **Acessibilidade transversal desde o MVP:** construção conjunta da API de preferências e das regras CSS da **AURA Inclusive** (`backend/docs/aura-inclusive.md`).
4. **Governança Git isolada:** preservação da `main` inicial, consolidação do MVP em `feat/aura-mvp` (`1480399`) e evolução contínua e documentação na branch `dev`.

---

## Etapas do MVP

| Etapa | Escopo Principal | Status Real |
|---|---|---|
| **Etapa 1 — Concepção e Consolidação do Briefing** | Definição dos 5 módulos, abertura `"Uma nova perspectiva."`, taxonomia e jornada em 5 etapas | :white_check_mark: Concluída |
| **Etapa 2 — Fundação Backend, Segurança & Banco** | Fastify 5, PostgreSQL 16, 40 models Prisma, Argon2id, CSRF, RBAC e 11 suítes Vitest | :white_check_mark: Concluída (`1480399`) |
| **Etapa 3 — Frontend Web & AURA Inclusive** | 22 páginas React 19, proxy `/api`, fluxos públicos e autenticados | :white_check_mark: Concluída para Pílulas, Quiz 5Q, Mentoria, Lombadas, Central, Comunidade e Inteligências; :warning: pendente conectar `/lume/*` |
| **Etapa 4 — Documentação, Refinamentos & Validação Final** | Portal MkDocs Material, alinhamento de divergências (`DIV-01` a `DIV-04`) e validação WCAG formal | :hammer_and_wrench: Em andamento na branch `dev` |
