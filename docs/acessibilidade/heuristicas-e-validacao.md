# Heurísticas de Nielsen e Validação de Acessibilidade

## Aplicação das 10 Heurísticas de Jakob Nielsen

| # | Heurística | Aplicação Real na AURA |
|---|---|---|
| **1** | **Visibilidade do status do sistema** | `LoadingState`, `ErrorState`, barra de progresso nas pílulas/quiz e confirmação imediata ao salvar preferências. |
| **2** | **Correspondência com o mundo real** | Linguagem simples do cotidiano em pílulas, Lombadas ("*O que aconteceu?*") e Central de Proteção. |
| **3** | **Controle e liberdade da usuária** | Revogação de consentimento com `purgeHistory`, ocultação no ranking e exclusão permanente de conversas. |
| **4** | **Consistência e padrões** | Navegação fixa previsível (`AppShell`) e tokens visuais unificados (`tokens.css`). |
| **5** | **Prevenção de erros** | Validação Zod, aviso antes de enviar quiz incompleto e retenção pré-publicação de PII no Fórum. |
| **6** | **Reconhecimento em vez de memorização** | 6 cenários demonstrativos prontos nas Lombadas e Mentoria; filtros e legendas visíveis. |
| **7** | **Flexibilidade e eficiência de uso** | Preferências persistentes por conta, atalhos por teclado e Central de Proteção sem login. |
| **8** | **Design estético e minimalista** | Hierarquia visual limpa, leitura confortável em off-white e ausência de estímulos excessivos. |
| **9** | **Ajuda a reconhecer, diagnosticar e recuperar erros** | Mensagens claras em português com botão de tentar novamente preservando o contexto. |
| **10** | **Ajuda e documentação** | Guias práticos na Central de Proteção, referências nas pílulas e este portal oficial de documentação. |

---

## Matriz de Requisitos e Status de Validação

| ID | Requisito de Acessibilidade | Status Real | Evidência / Próxima Ação |
|---|---|---|---|
| **ACC-01** | `skip-link` e foco visível via teclado (`:focus-visible`) | :white_check_mark: **Implementado** | `AppShell.tsx` + `accessibility.css` |
| **ACC-02** | Modo de alto contraste e escala de fonte (`small` a `extra_large`) | :white_check_mark: **Implementado** | `accessibility.css` + `WelcomePage.tsx` + `PreferencesPage.tsx` |
| **ACC-03** | Redução de movimento (`reducedMotion`) e espaçamentos ajustáveis | :white_check_mark: **Implementado** | `UserPreferences` + CSS tokens dinâmicos |
| **ACC-04** | Suporte a linguagem simples (`simplifiedLanguage`) | :white_check_mark: **Implementado** | `agent.service.ts` + `PreferencesContext` |
| **ACC-05** | Semântica HTML, `.sr-only` e regiões `aria-live` em todas as páginas | :warning: **Em validação** | Implementado nos componentes base; revisar cobertura integral nas 22 páginas |
| **ACC-06** | Auditoria automatizada (`axe-core` e Lighthouse) com zoom 200% e 400% | :clipboard: **Pendente** | Previsto em `backend/docs/aura-inclusive.md` |
| **ACC-07** | Validação manual com leitores de tela reais (**NVDA** e **VoiceOver**) | :clipboard: **Pendente** | Previsto em `backend/docs/aura-inclusive.md` |
