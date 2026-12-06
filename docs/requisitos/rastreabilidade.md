# Matriz de Rastreabilidade

Rastreabilidade direta entre requisitos, módulos do MVP, implementação real (backend + frontend), testes automatizados em `backend/tests/` e status atual.

| Requisito | Módulo / Camada | Implementação Backend | Implementação Frontend | Suíte de Teste (`backend/tests/`) | Status Real |
|---|---|---|---|---|---|
| **RF-01, RNF-01, RNF-02, RN-02, RN-03** | Identidade & Auth | `auth/*`, `users/*`, `sessions/*` | `RegisterPage`, `LoginPage`, `RecoveryPage`, `ProfilePage` | `auth-users.integration.test.ts` | :white_check_mark: Implementado |
| **RF-02, RNF-05, RNF-06, RN-10** | AURA Inclusive | `preferences/*`, `dashboard/*` | `PreferencesPage`, `WelcomePage`, `accessibility.css` | `preferences.unit.test.ts`, `preferences-dashboard.integration.test.ts` | :white_check_mark: Implementado / Em validação WCAG |
| **RF-03, RF-04** | M01 — Lombadas de Segurança | `safety-bumps/*`, `situation-analyzer.ts` | `SafetyBumpsPage` | `prompt3-modules.integration.test.ts`, `prompt3.unit.test.ts` | :blue_circle: Implementado (autenticado) |
| **RF-05, RF-06, RF-07, RN-06, RN-07** | M02 — LUME (Pílulas & Quiz 5Q) | `knowledge/*` | `PillsListPage`, `PillDetailPage`, `PillQuizPage`, `HierarchyPage`, `BadgesPage`, `RankingPage` | `knowledge.integration.test.ts` | :white_check_mark: Implementado |
| **RF-08** | M02 — LUME (Trilhas & Certificados) | `lume/*` (11 rotas) | *Pendente criação de páginas* | `lume.unit.test.ts`, `lume.integration.test.ts` | :warning: Parcial (somente backend) |
| **RF-09, RF-10, RNF-04, RNF-08** | M03 — Mentoria AURA | `agent/*`, `agent.safety.ts`, `providers/*` | `AgentPage` | `agent.unit.test.ts`, `agent.integration.test.ts` | :white_check_mark: Implementado |
| **RF-11, RN-01** | M04 — Central de Proteção | `protection/*` | `ProtectionCenterPage`, `WelcomePage` | `prompt3-modules.integration.test.ts` | :white_check_mark: Implementado |
| **RF-12, RF-13, RN-08** | M05 — Comunidade AURA | `forum/*`, `forum.protection.ts` | `SupportForumPage` | `prompt3.unit.test.ts`, `prompt3-modules.integration.test.ts` | :white_check_mark: Implementado |
| **RF-14, RN-05** | Inteligência Comportamental | `behavioral/*` | `BehavioralIntelligencePage` | `prompt3-modules.integration.test.ts` | :white_check_mark: Implementado |
| **RF-15** | Inteligência Social | `social/*` | `SocialIntelligencePage` | `prompt3-modules.integration.test.ts` | :white_check_mark: Implementado |
| **RF-16, RN-09, RNF-10** | Base de Ameaças | `threats/*` | `ThreatIntelligencePage` | `prompt3-modules.integration.test.ts` | :white_check_mark: Implementado (expurgo automático planejado) |
| **RF-17** | Radar & Lembretes (Complementares) | `threats/*`, `reminders/*` | `ThreatRadarPage`, `RemindersPage` | `prompt3-modules.integration.test.ts` | :white_check_mark: Implementado (complementar) |
| **RNF-07** | Saúde HTTP & Swagger | `health/*`, `plugins/swagger.ts` | `services/api.ts` | `health.test.ts` | :white_check_mark: Implementado |
