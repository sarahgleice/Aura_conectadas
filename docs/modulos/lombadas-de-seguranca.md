# Módulo 01 — Lombadas de Segurança

**Status real:** :blue_circle: **Implementado (autenticado)**

As **Lombadas de Segurança** funcionam como pausa preventiva e porta de entrada acolhedora para situações suspeitas ou dúvidas digitais: *"O que aconteceu? Como podemos ajudar?"*.

---

## Objetivo e Situações Contempladas

Permitir que a usuária apresente **voluntariamente** um texto, escolha um dos 6 cenários demonstrativos ou envie uma captura de tela antes de tomar uma decisão sensível (como clicar em um link, transferir dinheiro, responder a uma ameaça ou ceder uma senha).

### Taxonomia de Proteção

| Macro Categoria (Briefing Consolidado) | Situações Contempladas | Status no Código (`VIOLENCE_TAXONOMY`) |
|---|---|---|
| Fraudes e crimes financeiros | Golpes, falsas vagas, phishing, extorsão | :white_check_mark: Presente |
| Violência psicológica e moral | Humilhação, intimidação, manipulação, ameaças | :white_check_mark: Presente |
| Violência sexual | Sextorsão, exposição íntima, deepfakes sexuais, aliciamento | :white_check_mark: Presente |
| Violência patrimonial | Controle financeiro, fraude, apropriação e danos digitais | :white_check_mark: Presente |
| Perseguição e controle | Stalking, monitoramento, controle de localização | :white_check_mark: Presente |
| Violação de privacidade | Doxxing, vazamento e exposição de dados | :white_check_mark: Presente |
| Invasão e identidade | Acesso indevido, clonagem de perfil e roubo de identidade | :white_check_mark: Presente |
| Violência de gênero e discriminação | Misoginia, discurso de ódio e assédio | :white_check_mark: Presente |
| Violência no trabalho | Assédio digital, exploração e discriminação | :white_check_mark: Presente |
| Exploração e abuso | Aliciamento, coerção e exploração de vulneráveis | :warning: Pendente incluir em `situation-analyzer.ts` |

---

## Funcionamento e Experiência da Usuária

1. **Entrada voluntária:** A usuária digita o relato, anexa print (`PNG`/`JPEG`/`WebP` até 2 MB) ou seleciona um dos **6 cenários demonstrativos** (`isDemoScenario: true`):
   - `cenario-1-emprego-falso`
   - `cenario-2-exposicao-intima`
   - `cenario-3-controle-ex-parceiro`
   - `cenario-4-invasao-conta`
   - `cenario-5-assedio-profissional`
   - `cenario-6-exposicao-dados`
2. **Análise contextual:** Retorna `attentionLevel` (`low`, `moderate`, `high`, `urgent`), sinais identificados com explicação do porquê importam, ações práticas imediatas e eventual correspondência sanitizada com indicadores corroborados na Base de Ameaças.
3. **Transição educativa:** Recomenda pílulas do **LUME** aderentes ao tema e, nos casos urgentes, destaca o encaminhamento para a **Central de Proteção**.

---

## Requisitos, Regras e Evidência Técnica

- **Requisitos relacionados:** [RF-03](../requisitos/funcionais.md#rf-03-cenarios-demonstrativos-de-pausa-preventiva), [RF-04](../requisitos/funcionais.md#rf-04-analise-contextual-de-situacao-e-captura-de-tela), [RN-04](../requisitos/regras-negocio.md#rn-04-proibicao-de-vigilancia-externa).
- **Backend:** `backend/src/modules/safety-bumps/` (`GET /safety-bumps/scenarios`, `POST /safety-bumps/analyze`, `GET /safety-bumps/history`) + `situation-analyzer.ts`.
- **Frontend:** `frontend/src/pages/SafetyBumpsPage.tsx` (`/modules/safety-bumps`).
- **Model Prisma:** `SafetyCheck`.

!!! warning "Pendência de Alinhamento"
    Atualmente as rotas `/safety-bumps/*` exigem autenticação (`requireAuth`). Está registrado no backlog avaliar a liberação de simulação demonstrativa sem cadastro na abertura do fluxo.
