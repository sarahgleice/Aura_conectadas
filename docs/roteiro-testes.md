# Roteiro de Testes e Critérios de Aprovação

Este roteiro consolida as suítes reais automatizadas em `backend/tests/` (**Vitest 3.0.9** sobre banco isolado `aura_test`) e os cenários de verificação funcional, segurança e acessibilidade da **AURA**.

---

## Suítes Automatizadas Existentes (`backend/tests/`)

| Arquivo de Teste | Tipo | Escopo Coberto |
|---|---|---|
| `health.test.ts` | Integração | Liveness (`/health`) e readiness (`/health/ready`) |
| `auth-users.integration.test.ts` | Integração | Registro por avatar, login, CSRF, `recoveryKey` e invalidação de sessões |
| `preferences.unit.test.ts` | Unitário | Regras e validação das 9 preferências AURA Inclusive |
| `preferences-dashboard.integration.test.ts` | Integração | Persistência parcial de preferências e carga do dashboard |
| `knowledge.integration.test.ts` | Integração | Pílulas, quiz de 5 perguntas, adaptação, hierarquia, medalhas e ranking |
| `lume.unit.test.ts` | Unitário | Regras do motor de trilhas, pontuação e certificados LUME |
| `lume.integration.test.ts` | Integração | Rotas `/lume/*` e validação pública de certificado |
| `agent.unit.test.ts` | Unitário | Avaliação de urgência, *prompt injection* e provedor simulado |
| `agent.integration.test.ts` | Integração | Ciclo completo de conversas e rate limit da Mentoria AURA |
| `prompt3.unit.test.ts` | Unitário | Analisador de situações (`situation-analyzer.ts`) e filtro do fórum (`forum.protection.ts`) |
| `prompt3-modules.integration.test.ts` | Integração | Lombadas, Comportamental, Social, Ameaças/RBAC, Fórum, Central Pública e Lembretes |

### Como Executar a Suíte do Backend

```powershell
cd backend
npm run typecheck
npm test
```

*(Requer PostgreSQL ativo e banco `aura_test` migrado conforme `backend/README.md`.)*

---

## Casos de Teste Funcionais, Segurança e Acessibilidade

### CT-01: Acesso à Central de Proteção Sem Cadastro

- **Objetivo:** Garantir que canais oficiais e guias sejam acessíveis sem login.
- **Passos:** Acessar `/protecao` sem sessão autenticada e verificar resposta `GET /protection/guides`.
- **Critério de Aprovação:** Retorno `200 OK`, exibição dos 6 canais (190, 180, 100, DEAM, SaferNet, Defensoria), 8 guias práticos e aviso legal visível.

### CT-02: Jornada Completa Lombadas → Pílula LUME → Quiz 5Q → Mentoria

- **Objetivo:** Validar a jornada principal integrada entre módulos.
- **Passos:** Analisar cenário demo nas Lombadas → abrir pílula recomendada → responder Quiz de 5 perguntas simulando 2 acertos.
- **Critério de Aprovação:** Resposta adaptativa retorna `tier: "mentoria"`, `recommendMentoria: true` e encaminha para `/agent`.

### CT-03: Proteção Automática do Fórum e Leitura Passiva

- **Objetivo:** Verificar bloqueio de exposição de PII e preservação de leitura passiva.
- **Passos:** Tentar publicar post contendo CPF ou e-mail; em seguida consultar `GET /forum/my-activity` e `GET /forum/posts`.
- **Critério de Aprovação:** Publicação bloqueada antes da persistência com evento contestável em `ForumModerationEvent`; leitura segue irrestrita.

### CT-04: Segurança HTTP, CSRF, Prompt Injection e RBAC

- **Objetivo:** Validar salvaguardas técnicas da API.
- **Passos:**
  1. Enviar `PATCH /users/me/preferences` sem cabeçalho `X-CSRF-Token`.
  2. Enviar instrução de revelação de prompt na Mentoria AURA.
  3. Acessar `GET /threats/intelligence/indicators` autenticado como `participant`.
- **Critério de Aprovação:** Bloqueio CSRF (`403`), interceptação segura de *prompt injection* e `403 Forbidden` na rota restrita a `analyst`/`admin`.

### CT-05: Acessibilidade (Teclado, Contraste, Escala e Leitores de Tela)

- **Objetivo:** Validar aplicação prática da AURA Inclusive e diretrizes WCAG 2.2 AA.
- **Passos:** Ativar `contrastMode: "high"`, `fontSize: "extra_large"`, `reducedMotion: true` e `keyboardNavigation: true`; navegar usando apenas `Tab` / `Shift+Tab` / `Enter` / `Escape` e aplicar zoom de `200%`.
- **Critério de Aprovação:** `skip-link` funcional, foco visível sem armadilhas de teclado, nenhum corte de conteúdo e aprovação em auditoria `axe-core` + validação com NVDA/VoiceOver (*etapa pendente de execução formal*).

---

## Critérios Gerais de Aprovação do MVP

1. **Zero erros de tipagem:** `npm run typecheck` passa com código `0` em `backend/` e `frontend/`.
2. **Suíte Vitest íntegra:** todos os testes unitários e de integração em `backend/tests/` aprovados sem falhas.
3. **Integridade de privacidade:** zero coleta de PII no cadastro, consentimento obrigatório na Inteligência Comportamental e Central de Proteção pública.
4. **Build da documentação íntegro:** `python -m mkdocs build --strict` passa sem links quebrados ou avisos.
