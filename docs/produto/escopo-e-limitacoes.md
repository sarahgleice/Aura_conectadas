# Escopo e Limitações do MVP

## Escopo Aprovado do MVP

O escopo funcional aprovado da AURA é organizado em **5 módulos centrais** e **1 camada transversal de inteligência**, além da camada transversal de acessibilidade (**AURA Inclusive**):

| Núcleo | Papel no MVP | Status Atual |
|---|---|---|
| **Módulo 01 — Lombadas de Segurança** | Porta de entrada preventiva para análise voluntária de situação, mensagem ou print | :blue_circle: Implementado (autenticado) |
| **Módulo 02 — LUME** | Pílulas (2–3 min), quiz de 5 perguntas adaptativo, níveis, medalhas, trilhas e certificados | :warning: Parcial (pílulas/quiz completos; trilhas/certificados no backend) |
| **Módulo 03 — Mentoria AURA** | Agente conversacional central de acolhimento, análise de prints e recomendação | :white_check_mark: Implementado |
| **Módulo 04 — Central de Proteção** | Orientações em urgências, preservação de evidências e canais oficiais **sem cadastro** | :white_check_mark: Implementado |
| **Módulo 05 — Comunidade AURA** | Fórum pseudônimo com proteção automática proporcional e respeito à leitura passiva | :white_check_mark: Implementado |
| **Camada Transversal — Inteligência AURA** | Comportamental (consentida), Social (agregada), Ameaças (restrita) e Proteção do Fórum | :white_check_mark: Implementado |

!!! note "Recursos complementares existentes no código"
    O repositório também possui implementados os recursos **Radar de Ameaças** (`/threats/radar` e `ThreatRadarPage.tsx`) e **Lembretes Programados** (`/reminders/*` e `RemindersPage.tsx`). Eles são documentados como **recursos complementares já existentes no código**, distintos da estrutura dos 5 módulos centrais do briefing consolidado.

---

## O Que Muda em Relação ao Conceito Inicial

| Antes (Conceito Inicial) | Novo MVP (AURA Consolidado) |
|---|---|
| Jornada demonstrada principalmente com golpes | Jornada aplicável a diferentes violências e riscos digitais |
| Alertas como principal porta de entrada | Acolhimento de qualquer situação, dúvida ou vontade de aprender |
| LUME como núcleo educacional isolado | LUME conectado à proteção, à Mentoria e à inteligência |
| Mentoria como reforço pontual | Agente central de orientação natural e aprendizagem |
| Personalização baseada apenas no quiz | Personalização com interesses, competências e evolução consentida |
| Comunidade como rede simples | Comunidade pseudônima com privacidade e proteção automática proporcional |
| Proteção limitada a alerta | Proteção, orientação, preservação de evidências e encaminhamento oficial |

---

## Limitações Explícitas do MVP

1. **Não substitui serviços públicos ou jurídicos:** A AURA não emite Boletim de Ocorrência, não substitui a Polícia Militar (190), o Ligue 180, DEAMs, atendimento médico ou assistência jurídica.
2. **Sem monitoramento externo do dispositivo:** A plataforma não lê mensagens de WhatsApp, Telegram, redes sociais, SMS ou outros aplicativos instalados.
3. **Sem diagnóstico clínico ou perfilamento:** A Inteligência Comportamental analisa apenas interações voluntárias dentro da AURA com aviso de limitações (`limitationsNotice`), e a AURA Inclusive armazena exclusivamente preferências funcionais.
4. **Sem identificação automática de agressores:** Não há reconhecimento facial, rastreamento de terceiros ou investigação automatizada.
5. **Provedor de IA em ambiente local:** Em desenvolvimento sem `AI_API_KEY` externa, a Mentoria AURA utiliza o provedor `simulated` determinístico; em produção, suporta `openai_compatible` via configuração segura de ambiente.
6. **Lacunas já mapeadas entre briefing e código:** Integração frontend das 11 rotas `/lume/*` de trilhas/certificados, inclusão da 10ª macro-categoria (*Exploração e abuso*) na taxonomia de `situation-analyzer.ts` e validação formal WCAG com `axe-core`/leitores de tela.
