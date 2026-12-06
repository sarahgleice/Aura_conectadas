# Acessibilidade — WCAG e AURA Inclusive

A acessibilidade na **AURA** é transversal a todos os módulos, materializada pela camada **AURA Inclusive** (especificada em `backend/docs/aura-inclusive.md` e aplicada em `frontend/src/styles/accessibility.css` + `PreferencesContext.tsx`).

---

## Princípios Éticos

- **Sem inferência clínica ou categorização:** O sistema armazena apenas escolhas funcionais de interface definidas pela própria usuária, nunca inferindo deficiência ou neurodivergência.
- **Independência entre preferências:** Alterar uma preferência (ex.: `contrastMode: "high"`) não sobrescreve `fontSize`, `simplifiedLanguage` nem outras configurações.
- **Controle imediato:** Preferências podem ser ajustadas parcialmente via `PATCH /users/me/preferences` (e alternadas localmente já na `WelcomePage` antes mesmo do login).

---

## Acessibilidade para Pessoas com Deficiência e Neurodivergência

| Necessidade / Público | Como a AURA Responde | Implementação Real |
|---|---|---|
| **Baixa visão / sensibilidade ao contraste** | Escala tipográfica (`small` até `extra_large`) e modo de alto contraste com bordas explícitas | `data-aura-font-size`, `data-aura-contrast="high"` (`accessibility.css`) |
| **Leitores de tela** | Rótulos descritivos, `.sr-only`, `aria-hidden` em ícones decorativos, regiões de alerta e `aria-live` | `screenReaderOptimized`, `AppShell.tsx`, `StateFeedback.tsx` |
| **Navegação integral por teclado** | Link *"Pular para o conteúdo principal"* (`skip-link`) e anel `:focus-visible` reforçado | `keyboardNavigation` (`data-aura-keyboard-nav="true"`) |
| **Neurodivergência (TDAH, TEA, dislexia)** | Redução de movimentos/animações, espaçamento ampliado entre linhas e letras e redução de sobrecarga cognitiva | `reducedMotion`, `lineSpacing` (`1.55` / `1.75` / `2`), `letterSpacing` (`0.045em`) |
| **Simplificação cognitiva / letramento** | Linguagem simples, frases curtas, etapas objetivas e adaptação de respostas da Mentoria AURA | `simplifiedLanguage` integrado ao `agent.service.ts` |
| **Conteúdo audiovisual** | Preferência persistida para legendas e transcrições | `captionsEnabled` em `UserPreferences` |

---

## Catálogo das 9 Preferências Persistidas

| Campo | Valores Aceitos | Padrão | Mecanismo Frontend |
|---|---|---|---|
| `fontSize` | `small`, `medium`, `large`, `extra_large` | `medium` | `data-aura-font-size` (`--aura-font-scale` de `0.9` a `1.3`) |
| `contrastMode` | `normal`, `high` | `normal` | `data-aura-contrast="high"` (paleta dedicada de alto contraste) |
| `reducedMotion` | `boolean` | `false` | `data-aura-reduced-motion="true"` (desativa animações/transições) |
| `lineSpacing` | `normal`, `relaxed`, `expanded` | `normal` | `data-aura-line-spacing` (`1.55`, `1.75`, `2.0`) |
| `letterSpacing` | `normal`, `increased` | `normal` | `data-aura-letter-spacing="increased"` (`0.045em`) |
| `simplifiedLanguage` | `boolean` | `false` | Adaptação de microcopy e respostas da Mentoria AURA |
| `captionsEnabled` | `boolean` | `false` | Exibição padrão de legendas/transcrições em mídias |
| `screenReaderOptimized` | `boolean` | `false` | Ênfase em `aria-live`, rótulos e resumos textuais |
| `keyboardNavigation` | `boolean` | `false` | `data-aura-keyboard-nav="true"` (anel de foco de alta visibilidade) |
