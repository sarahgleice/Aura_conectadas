# Módulo 02 — LUME

**Status real:** :warning: **Parcial** — Pílulas (10), Quiz de 5 perguntas adaptativo, Hierarquia (4 níveis), Medalhas (30) e Ranking completos ponta a ponta; Trilhas, Lições e Certificados (`/lume/*`) implementados no backend e pendentes no frontend.

O **LUME** é o ambiente educacional e gamificado da **AURA**, responsável por transformar situações de risco e dúvidas cotidianas em letramento digital prático.

---

## Pílulas Educativas (2 a 3 minutos)

Atualmente existem **10 pílulas publicadas** em `knowledge.seed.ts`, cada uma estruturada com explicação em linguagem simples, sinais de atenção, exemplos cotidianos, orientações práticas e referências:

1. `pilula-seguranca-digital-camadas` — Segurança Digital em Camadas
2. `pilula-golpes-e-fraudes-urgencia` — Golpes, Fraudes e Falsa Urgência
3. `pilula-manipulacao-e-coercao` — Manipulação e Coerção Digital
4. `pilula-violencia-psicologica-digital` — Violência Psicológica Digital
5. `pilula-violencia-sexual-digital` — Violência Sexual Digital e Sextorsão
6. `pilula-privacidade-protecao-dados` — Privacidade e Proteção de Dados
7. `pilula-direitos-digitais-lgpd` — Direitos Digitais e LGPD
8. `pilula-ia-pensamento-critico` — Inteligência Artificial e Pensamento Crítico
9. `pilula-autonomia-tecnologica-acessibilidade` — Autonomia Tecnológica e Acessibilidade
10. `pilula-trabalho-renda-segura` — Trabalho, Renda e Tecnologia Segura

!!! note "Alinhamento de categorias"
    O enum `KnowledgeCategory` do Prisma cobre 10 categorias, enquanto a tabela consolidada do PDF lista 12 recortes temáticos (desdobrando *Segurança financeira*, *Relacionamentos digitais* e *Perseguição*). Esse refinamento consta no roadmap.

---

## Quiz de 5 Perguntas e Adaptação

Cada pílula possui **5 perguntas** (`Q1` a `Q3` em `knowledge.seed.ts` + `Q4` e `Q5` em `knowledge.extra-questions.ts`). O gabarito nunca é enviado antes da submissão.

```mermaid
flowchart TD
    Q["Submissão do Quiz (5 Perguntas)"] --> S{"Quantidade de Acertos"}
    S -->|"5 acertos"| A["tier: advance — Novo conteúdo e revisão futura (/pills)"]
    S -->|"4 acertos"| B["tier: reinforce — Reforça conceito faltante (/pills/:pillId)"]
    S -->|"2 ou 3 acertos"| C["tier: mentoria — Explicação alternativa na Mentoria AURA (/agent)"]
    S -->|"0 ou 1 acerto"| D["tier: guided — Aprendizagem guiada com exemplos (/agent)"]
```

---

## Gamificação: Níveis, Medalhas e Ranking

- **4 Níveis de Hierarquia (`HierarchyLevelCode`):** *Exploradora*, *Investigadora*, *Estrategista* e *Autônoma* (`HierarchyPage.tsx`).
- **30 Medalhas (`KnowledgeBadge`):** organizadas em 6 categorias (`descoberta`, `consistencia`, `seguranca_digital`, `pensamento_critico`, `comunidade`, `autonomia_tecnologica`) em `BadgesPage.tsx`.
- **Ranking com Privacidade (`RankingPage.tsx`):** exibe exclusivamente avatares e permite ativar `hideFromRanking` a qualquer momento via `PATCH /knowledge/ranking/visibility`.

---

## Trilhas, Desafios e Certificados (`/lume/*`)

| Camada | Situação Real | Evidência |
|---|---|---|
| **Backend & Banco de Dados** | :white_check_mark: **Implementado e testado** | `lume.routes.ts` (11 rotas), `lume.service.ts`, `lume.seed.ts`, 11 models Prisma e suítes `lume.unit.test.ts` / `lume.integration.test.ts` — incluindo emissão e validação pública de certificados (`/lume/certificates/validate/:code`). |
| **Frontend Web** | :clipboard: **Pendente** | Nenhuma página em `frontend/src/pages/` consome rotas `/lume/*` até o momento (ver `DIV-01`). |
