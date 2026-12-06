# Catálogo de Funcionalidades

Consolidação objetiva de todas as funcionalidades previstas e verificadas na **AURA**, com fluxo, regras principais, dependências e status real de implementação.

| Funcionalidade | Módulo / Camada | Fluxo Resumido | Regras de Negócio & Dependências | Status Real |
|---|---|---|---|---|
| **Cadastro e Login por Avatar** | Identidade | Informar `avatarName` + senha → gera `recoveryKey` única e cookies `HttpOnly`/CSRF | Sem CPF/e-mail/telefone; Argon2id + Prisma (`User`, `Session`) | :white_check_mark: Implementado |
| **Recuperação por Chave Pessoal** | Identidade | Enviar `avatarName` + `recoveryKey` + nova senha → invalida sessões antigas | Hash Argon2id validado (`POST /auth/recovery`) | :white_check_mark: Implementado |
| **Central de Proteção Pública** | M04 — Central de Proteção | Abrir `/protecao` ou `WelcomePage` → consultar 6 canais e 8 guias | Acesso obrigatório **sem cadastro**; aviso legal explícito | :white_check_mark: Implementado |
| **6 Cenários Demo & Análise de Situação** | M01 — Lombadas de Segurança | Enviar texto/print ou cenário demo → sinais, atenção, ações e pílulas | Sem monitoramento externo; imagem até 2 MB (`SafetyCheck`) | :blue_circle: Implementado (autenticado) |
| **10 Pílulas Educativas** | M02 — LUME | Filtrar/buscar → ler sinais, exemplos e orientações → marcar leitura | Linguagem simples; seed idempotente (`KnowledgePill`) | :white_check_mark: Implementado |
| **Quiz de 5 Perguntas Adaptativo** | M02 — LUME | Responder Q1–Q5 → feedback por questão + recomendação em 4 faixas | Sem gabarito prévio; `0–3` acertos encaminham à Mentoria | :white_check_mark: Implementado |
| **Hierarquia, 30 Medalhas e Ranking** | M02 — LUME | Pontuação no ledger → evolução em 4 níveis + conquista de medalhas | Ranking por avatar respeitando `hideFromRanking` | :white_check_mark: Implementado |
| **Trilhas, Lições e Certificados** | M02 — LUME | Concluir lições/desafios → emitir certificado com código público | 11 rotas `/lume/*` prontas no backend; telas pendentes no frontend | :warning: Parcial |
| **Mentoria AURA (Agente IA)** | M03 — Mentoria AURA | Criar conversa → enviar texto/print → acolhimento e recomendação | Anti-prompt-injection; `AIProvider` `simulated` / `openai_compatible` | :white_check_mark: Implementado |
| **Fórum Pseudônimo e Moderação** | M05 — Comunidade AURA | Ler livremente ou publicar por avatar → filtro pré-publicação | Bloqueia PII/*doxxing*/assédio/spam; contestação auditável | :white_check_mark: Implementado |
| **Inteligência Comportamental** | Transversal | Ativar consentimento por fonte → registrar eventos → gerar avaliação ou revogar | Opt-in obrigatório; `purgeHistory: true` apaga histórico | :white_check_mark: Implementado |
| **Inteligência Social** | Transversal | Consultar tendências e dúvidas frequentes agregadas | Zero exposição de avatares ou relatos individuais | :white_check_mark: Implementado |
| **Base Restrita de Ameaças** | Transversal | Reportar ocorrência sanitizada → analista corrobora e audita | RBAC `analyst`/`admin`; `ThreatAuditLog`; expurgo automático planejado | :white_check_mark: Implementado |
| **AURA Inclusive (9 Preferências)** | Transversal | Ajustar contraste, fonte, espaçamento, movimento e linguagem simples | Sem inferência clínica; aplicação global via `data-aura-*` | :white_check_mark: Implementado / Em validação WCAG |
| **Radar de Ameaças e Lembretes** | Complementar no Código | Consultar alertas de golpes no Radar; configurar lembretes internos | Recursos complementares fora dos 5 módulos nucleares | :white_check_mark: Implementado |
