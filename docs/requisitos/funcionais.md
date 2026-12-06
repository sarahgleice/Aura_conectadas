# Requisitos Funcionais

Especificação detalhada dos **Requisitos Funcionais** da **AURA**, organizados pelos 5 módulos do MVP e pela camada transversal de inteligência e identidade, com indicação fiel do status real no repositório.

---

## Identidade Mínima e Acessibilidade

### RF-01: Cadastro, Autenticação e Recuperação por Nome de Avatar

- **Descrição:** O sistema deve permitir criar conta, autenticar e recuperar senha utilizando exclusivamente um `avatarName` único (sem e-mail, CPF ou telefone), senha e chave pessoal de recuperação (`recoveryKey`) exibida uma única vez no cadastro.
- **Status:** :white_check_mark: **Implementado** (`auth.routes.ts`, `RegisterPage.tsx`, `LoginPage.tsx`, `RecoveryPage.tsx`).

### RF-02: Gestão de Preferências de Acessibilidade (AURA Inclusive)

- **Descrição:** A usuária deve poder configurar e persistir 9 preferências funcionais independentes (`fontSize`, `contrastMode`, `reducedMotion`, `lineSpacing`, `letterSpacing`, `simplifiedLanguage`, `captionsEnabled`, `screenReaderOptimized`, `keyboardNavigation`) e `hideFromRanking`.
- **Status:** :white_check_mark: **Implementado** (`preferences.routes.ts`, `PreferencesPage.tsx`, `WelcomePage.tsx`).

---

## Módulo 01 — Lombadas de Segurança

### RF-03: Cenários Demonstrativos de Pausa Preventiva

- **Descrição:** O sistema deve listar 6 cenários fictícios de demonstração rotulados explicitamente como simulações (`isDemoScenario: true`), cobrindo vaga falsa, exposição íntima, controle coercitivo, invasão de conta, assédio profissional e exposição de dados.
- **Status:** :blue_circle: **Implementado (autenticado)** (`GET /safety-bumps/scenarios`).

### RF-04: Análise Contextual de Situação e Captura de Tela

- **Descrição:** O sistema deve analisar texto voluntário e/ou imagem anexada (`PNG`, `JPEG`, `WebP` até 2 MB em base64), retornar nível de atenção (`low`, `moderate`, `high`, `urgent`), sinais identificados, ações práticas, correlação sanitizada com ameaças corroboradas e pílulas recomendadas no LUME.
- **Status:** :blue_circle: **Implementado (autenticado)** (`POST /safety-bumps/analyze`, `GET /safety-bumps/history`).

---

## Módulo 02 — LUME

### RF-05: Catálogo de Pílulas Educativas

- **Descrição:** O sistema deve disponibilizar pílulas educativas curtas (2 a 3 minutos) com filtro por categoria e busca textual, exibindo sinais de atenção, exemplos cotidianos, orientações práticas e referências, permitindo marcar leitura.
- **Status:** :white_check_mark: **Implementado** (10 pílulas publicadas em `knowledge.seed.ts`; `PillsListPage.tsx`, `PillDetailPage.tsx`).

### RF-06: Quiz de 5 Perguntas com Resposta Adaptativa

- **Descrição:** Cada pílula deve apresentar um quiz de 5 perguntas sem expor o gabarito antecipadamente. Ao submeter, o sistema deve calcular acertos, fornecer feedback educativo por questão e retornar uma recomendação adaptativa em 4 faixas (5, 4, 2–3, 0–1 acertos).
- **Status:** :white_check_mark: **Implementado** (`POST /knowledge/pills/:pillId/quiz/submit`, `PillQuizPage.tsx`).

### RF-07: Gamificação por Níveis, Medalhas e Ranking com Privacidade

- **Descrição:** O sistema deve gerenciar evolução por 4 níveis de hierarquia (*Exploradora*, *Investigadora*, *Estrategista*, *Autônoma*), catálogo de 30 medalhas e ranking exclusivamente por avatar com opção de ocultação (`hideFromRanking`).
- **Status:** :white_check_mark: **Implementado** (`HierarchyPage.tsx`, `BadgesPage.tsx`, `RankingPage.tsx`).

### RF-08: Trilhas de Aprendizagem, Simulações e Certificados

- **Descrição:** O motor LUME deve gerenciar trilhas, módulos, lições, desafios simulados e emissão de certificados com código de validação pública.
- **Status:** :warning: **Parcial** — 11 rotas `/lume/*` e models Prisma implementados e testados no backend; telas correspondentes ainda pendentes no frontend.

---

## Módulo 03 — Mentoria AURA

### RF-09: Conversas Acolhedoras e Análise de Imagens

- **Descrição:** A usuária deve poder criar, listar, consultar, arquivar e excluir permanentemente conversas com a Mentoria AURA, enviando mensagens de texto e capturas de tela opcionais.
- **Status:** :white_check_mark: **Implementado** (`agent.routes.ts`, `AgentPage.tsx`).

### RF-10: Classificação de Urgência e Recomendação Contextual

- **Descrição:** A Mentoria deve avaliar sinais de atenção ou urgência, respeitar a preferência `simplifiedLanguage`, recomendar pílulas do LUME e indicar a Central de Proteção em cenários críticos.
- **Status:** :white_check_mark: **Implementado** (`agent.safety.ts`, `agent.service.ts`).

---

## Módulo 04 — Central de Proteção

### RF-11: Acesso Público e Imediato a Canais Oficiais e Guias

- **Descrição:** A plataforma deve disponibilizar sem cadastro, login ou pontuação os 6 canais oficiais verificáveis (190, 180, 100, DEAM/Delegacia Virtual, SaferNet, Defensoria/MPE) e os 8 guias práticos (incluindo preservação de evidências).
- **Status:** :white_check_mark: **Implementado** (`GET /protection/guides`, `/protecao`, `ProtectionCenterPage.tsx`, `WelcomePage.tsx`).

---

## Módulo 05 — Comunidade AURA

### RF-12: Fórum Pseudônimo por Avatar

- **Descrição:** Participantes autenticadas devem poder ler, criar, editar e excluir publicações próprias, comentar em 6 categorias e denunciar conteúdos abusivos utilizando exclusivamente o nome de avatar.
- **Status:** :white_check_mark: **Implementado** (`forum.routes.ts`, `SupportForumPage.tsx`).

### RF-13: Proteção Automática Pré-Publicação e Contestação Auditável

- **Descrição:** Antes de publicar postagem ou comentário, o sistema deve bloquear automaticamente CPF, e-mail, telefone, tentativas de *doxxing*, assédio direto e spam de múltiplos links, registrando evento contestável pela autora sem penalizar leitura passiva.
- **Status:** :white_check_mark: **Implementado** (`forum.protection.ts`, `POST /forum/moderation/:eventId/contest`).

---

## Camada Transversal — Inteligência AURA & Recursos Complementares

### RF-14: Inteligência Comportamental com Consentimento Revogável

- **Descrição:** Permitir autorizar ou revogar o acompanhamento comportamental por fonte (agente, lombadas, aprendizagem), registrar eventos voluntários, gerar avaliação consolidada com aviso de limitações e excluir todo o histórico (`purgeHistory`).
- **Status:** :white_check_mark: **Implementado** (`behavioral.routes.ts`, `BehavioralIntelligencePage.tsx`).

### RF-15: Inteligência Social Agregada

- **Descrição:** Exibir painel de tendências agregadas, dúvidas frequentes e sugestões coletivas sem expor avatares ou relatos individuais.
- **Status:** :white_check_mark: **Implementado** (`GET /social/overview`, `SocialIntelligencePage.tsx`).

### RF-16: Base Restrita de Inteligência de Ameaças e Auditoria

- **Descrição:** Permitir envio de relatos sanitizados (status inicial `reported`) por participantes e restringir consulta bruta de IoCs, atualização de status, correlações e logs de auditoria aos papéis `analyst` e `admin`.
- **Status:** :white_check_mark: **Implementado** (`threats.routes.ts`, `ThreatIntelligencePage.tsx`).

### RF-17: Radar de Ameaças e Lembretes Internos (Recursos Complementares no Código)

- **Descrição:** Disponibilizar catálogo educativo de golpes no Radar de Ameaças (`/threats/radar`) e configuração/disparo interno de lembretes programados com horário silencioso (`/reminders/*`).
- **Status:** :white_check_mark: **Implementado como recurso complementar** (`ThreatRadarPage.tsx`, `RemindersPage.tsx`).
