# AURA Inclusive — Arquitetura Técnica de Acessibilidade e Preferências

A **AURA Inclusive** é a camada transversal de personalização e acessibilidade da plataforma AURA. Este documento define o contrato armazenado pelo backend, o significado de cada preferência, como o frontend deve aplicá-las e os limites éticos e técnicos de conformidade.

---

## 1. Princípios éticos e escopo de conformidade

- **Sem inferência clínica ou categorização**: O backend armazena apenas escolhas funcionais de interface e experiência configuradas pela própria usuária. Nunca inferimos deficiência, neurodivergência ou condição pessoal a partir dessas preferências.
- **Independência total entre preferências**: Cada ajuste é independente. Por exemplo, ativar `contrastMode: "high"` não altera `fontSize` nem `simplifiedLanguage`.
- **Valores padrão confortáveis e alteração livre**: Todas as preferências possuem padrões seguros e podem ser alteradas parcialmente a qualquer momento via `PATCH /users/me/preferences`.
- **Sobre conformidade WCAG 2.2 AA**: A criação e persistência dessas preferências no backend **não** garantem por si só conformidade com a WCAG 2.2 nível AA. A conformidade real depende da implementação visual, semântica HTML, gestão de foco, contraste, testes automatizados e testes com pessoas usuárias no **frontend**.

---

## 2. Referências adotadas

- **WCAG 2.2 nível AA** (perceptível, operável, compreensível, robusto)
- **As 10 heurísticas de usabilidade de Jakob Nielsen** (visibilidade do estado do sistema, controle e liberdade da usuária, consistência e padrões, prevenção de erros, flexibilidade e eficiência de uso, design estético e minimalista)
- **Design inclusivo** e **linguagem simples**
- **Navegação previsível** e **compatibilidade com tecnologias assistivas** (leitores de tela, navegação por teclado, ampliadores)

---

## 3. Catálogo de Preferências Persistidas

Endpoint de leitura: `GET /users/me/preferences`  
Endpoint de atualização parcial: `PATCH /users/me/preferences` (exige cookie de sessão + header `X-CSRF-Token`)

| Campo | Valores aceitos | Padrão | Significado | Comportamento esperado no frontend |
|---|---|---|---|---|
| `fontSize` | `small`, `medium`, `large`, `extra_large` | `medium` | Escala base de tipografia da interface. | Aplicar escala relativa via `rem` / CSS custom properties (`--aura-font-scale`), preservando layout responsivo sem corte de texto em `large` e `extra_large` (WCAG 1.4.4). |
| `contrastMode` | `normal`, `high` | `normal` | Modo de contraste cromático entre texto, ícones, bordas e fundo. | Em `high`, aplicar paleta de alto contraste (mínimo >= 7:1 para texto normal sempre que possível, acima dos 4.5:1 da WCAG AA), bordas explícitas em inputs/botões e estados de foco bem visíveis. |
| `reducedMotion` | `boolean` | `false` | Redução de animações, transições e movimentos contínuos. | Quando `true` (ou quando `prefers-reduced-motion: reduce` estiver ativo no sistema), desabilitar animações decorativas, parallax e transições bruscas, mantendo apenas feedback essencial de estado. |
| `lineSpacing` | `normal`, `relaxed`, `expanded` | `normal` | Altura de linha (`line-height`) em textos corridos e conteúdos de leitura. | Mapear para tokens CSS (ex.: `1.5`, `1.75`, `2.0`), evitando sobreposição de linhas ou quebras em botões e cards. |
| `letterSpacing` | `normal`, `increased` | `normal` | Espaçamento entre caracteres (`letter-spacing`) e palavras. | Em `increased`, ampliar `letter-spacing` (ex.: `0.04em`–`0.08em`) e `word-spacing` (WCAG 1.4.12) sem quebrar alinhamento de formulários. |
| `simplifiedLanguage` | `boolean` | `false` | Preferência por textos mais diretos, frases curtas e termos objetivos. | Priorizar microcopy em linguagem simples, resumos objetivos, instruções passo a passo e explicações sem jargões técnicos desnecessários (especialmente em alertas e fluxos de segurança). |
| `captionsEnabled` | `boolean` | `false` | Exibição padrão de legendas e transcrições em conteúdos audiovisuais. | Ativar legendas (`<track kind="captions">`) automaticamente em vídeos/áudios e oferecer transcrição textual visível. |
| `screenReaderOptimized` | `boolean` | `false` | Ajustes complementares para uso com leitores de tela. | Garantir regiões `aria-live` claras para notificações/erros, rótulos descritivos em controles icônicos, ordem lógica de headings (`h1`–`h3`) e resumos textuais de gráficos/indicadores. |
| `keyboardNavigation` | `boolean` | `false` | Ênfase na operabilidade integral por teclado. | Exibir anéis de foco de alto destaque (`:focus-visible`), disponibilizar link *"Pular para o conteúdo principal"* (`skip link`), atalhos previsíveis e evitar armadilhas de foco em modais/drawers. |

---

## 4. Como o Frontend deve aplicar as preferências

1. **Carregamento inicial**:
   - Após autenticar ou inicializar a sessão, buscar `GET /dashboard` (que já retorna `preferences`) ou `GET /users/me/preferences`.
   - Caso a usuária ainda não esteja autenticada (ex.: tela de login/cadastro), respeitar preferências do sistema operacional (`prefers-reduced-motion`, `prefers-contrast`) e permitir ajustes locais temporários antes do login.
2. **Aplicação global no DOM (`<html>` ou container raiz)**:
   - Aplicar atributos semânticos no elemento raiz para tematização previsível via CSS:
     ```html
     <html
       data-aura-font-size="large"
       data-aura-contrast="high"
       data-aura-reduced-motion="true"
       data-aura-line-spacing="relaxed"
       data-aura-letter-spacing="increased"
       data-aura-keyboard-nav="true"
     >
     ```
   - Expor as flags comportamentais (`simplifiedLanguage`, `captionsEnabled`, `screenReaderOptimized`) em contexto global da aplicação para adaptar textos, players de mídia e regiões `aria-live`.
3. **Atualização parcial segura**:
   - Enviar apenas os campos alterados para `PATCH /users/me/preferences` com `credentials: "include"` e cabeçalho `X-CSRF-Token` lido do cookie `aura_csrf`.
   - Exemplo de payload parcial:
     ```json
     {
       "contrastMode": "high",
       "reducedMotion": true
     }
     ```
   - Os outros `7` campos permanecem intactos no PostgreSQL.

---

## 5. Recomendações de acessibilidade para a integração do Frontend

- **Foco e feedback imediato**: ao alterar qualquer preferência, aplicar o novo estado imediatamente na interface e anunciar a confirmação em região `aria-live="polite"` (ex.: *"Alto contraste ativado"*).
- **Previsibilidade (Heurística de Nielsen #4)**: manter o painel de preferências da AURA Inclusive sempre acessível no mesmo local do cabeçalho/menu, com opção clara de restaurar os valores padrão individualmente.
- **Tolerância a erros (Heurística #5 e #9)**: validar estados antes de enviar, exibir mensagens de erro em linguagem simples próximas ao controle e oferecer botão de tentar novamente sem perder a seleção feita pela usuária.
- **Alvos de toque e espaçamento**: garantir área mínima clicável de `44x44px` (WCAG 2.5.5 / 2.5.8) nos controles de acessibilidade.
- **Testes no frontend**: validar navegação completa apenas via `Tab` / `Shift+Tab` / `Enter` / `Escape`, zoom até `200%` e `400%` sem perda de conteúdo, contraste real com ferramentas como axe-core/Lighthouse e verificação manual com leitores de tela (NVDA / VoiceOver).
