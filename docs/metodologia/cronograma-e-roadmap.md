# Cronograma e Roadmap

!!! info "Transparência de Datas"
    As datas de criação e commits do repositório (`2026-12-05` e `2026-12-06`) estão registradas a partir do `git log` real. Marcos futuros de apresentação ou entrega formal do Hackathon Conectadas estão indicados como **"A confirmar pela equipe"**.

---

## Roadmap Técnico

```mermaid
timeline
    title Evolução Real e Próximos Marcos da AURA
    2026-12-05 (Inicialização) : Initial commit (d99e180)
                                : Expansão do README inicial (1828439)
    2026-12-05 (MVP Consolidado) : Backend 15 módulos / 73 rotas / 40 models (1480399)
                                 : Frontend 22 páginas + AURA Inclusive
                                 : 11 suítes de testes Vitest
    2026-12-06 (Branch dev) : Criação da branch dev
                            : Portal de Documentação MkDocs Material
    Próximo Ciclo (A confirmar) : Telas frontend para /lume/* (Trilhas e Certificados)
                                : Taxonomia 9 -> 10 categorias + fix Swagger Quiz 5Q
                                : Auditoria WCAG 2.2 AA (axe-core, NVDA, VoiceOver)
```

---

## Cronograma e Pendências Reais

| Item | Categoria | Prioridade | Status |
|---|---|---|---|
| **Entrega base do MVP (Backend + Frontend + Seed + Testes)** | Engenharia | Alta | :white_check_mark: Concluído (`1480399`) |
| **Portal de Documentação Técnica e Estratégica (MkDocs Material)** | Documentação | Alta | :white_check_mark: Implementado na branch `dev` |
| **Publicação da branch `dev` no GitHub (`git push -u origin dev`)** | Governança Git | Média | :warning: Aguardando autenticação local no GitHub |
| **Conectar telas de Trilhas, Lições e Certificados (`/lume/*`) no Frontend (`DIV-01`)** | Frontend / LUME | Alta | :clipboard: A fazer |
| **Atualizar resumo Swagger do quiz (`3` → `5 perguntas`) (`DIV-02`)** | Backend / Docs | Baixa | :clipboard: A fazer |
| **Incluir 10ª categoria (`Exploração e abuso`) em `VIOLENCE_TAXONOMY` (`DIV-03`)** | Backend / Lombadas | Média | :clipboard: A fazer |
| **Avaliar modo demonstrativo sem cadastro nas Lombadas de Segurança** | Produto / UX | Média | :hammer_and_wrench: Em análise |
| **Auditoria formal WCAG 2.2 AA (`axe-core`, Lighthouse, NVDA/VoiceOver)** | Acessibilidade | Alta | :clipboard: A fazer |
| **Cronograma de Pitch / Entrega Final Hackathon Conectadas** | Evento | — | *A confirmar pela equipe* |
