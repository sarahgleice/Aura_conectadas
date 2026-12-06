# Módulo 03 — Mentoria AURA

**Status real:** :white_check_mark: **Implementado** (`agent.routes.ts` + `AgentPage.tsx`)

A **Mentoria AURA** é o agente conversacional central de orientação natural da plataforma: acolhe dúvidas, explica conceitos do LUME, analisa imagens/prints enviados voluntariamente e apoia a tomada de decisão sem julgamento.

---

## Propósito e Experiência de Interação

- **Acolhimento natural:** A usuária pode iniciar quantas conversas desejar (`POST /agent/conversations`), retomar históricos, arquivar (`close`/`archive`) ou excluir permanentemente uma conversa e todas as suas mensagens (`DELETE /agent/conversations/:conversationId`).
- **Análise multimodal controlada:** Aceita captura de tela opcional (PNG/JPEG/WebP até 2 MB) acompanhada de texto.
- **Adaptação linguística:** Quando `simplifiedLanguage: true` está ativo nas preferências da **AURA Inclusive**, o agente prioriza frases curtas, diretas e objetivas.
- **Conexão com o LUME:** Recebe usuárias encaminhadas pelo quiz adaptativo (`0–3` acertos) e recomenda pílulas educativas relevantes.

---

## Limites de Atuação, Segurança e Privacidade

| Aspecto | Implementação Real (`agent.safety.ts` e `providers/`) |
|---|---|
| **Detecção de urgência** | Classifica mensagens em `routine`, `attention` ou `urgent` com base em regras explícitas (ameaça física, sextorsão, *stalking*, invasão de conta, golpes financeiros, coerção). |
| **Proteção contra Prompt Injection** | Intercepta comandos de revelação de prompt, chave de API ou bypass de segurança antes do processamento. |
| **Limites éticos** | Não substitui polícia, atendimento médico ou jurídico; nunca emite diagnóstico psicológico definitivo. |
| **Provedor de IA desacoplado** | Opera com `simulated-ai.provider.ts` em dev (sem exposição de credenciais) e suporta `openai-compatible-ai.provider.ts` via `.env` em produção. |
| **Controle de taxa** | Possui rate limit específico (`AGENT_RATE_LIMIT_MAX` / `AGENT_RATE_LIMIT_TIME_WINDOW`). |
