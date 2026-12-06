# Portal de Documentação Técnica e Estratégica — AURA

> **"Uma nova perspectiva."**  
> Documentação oficial do projeto **AURA** (Equipe **Atena Lav** — **Hackathon Conectadas** | Desafio: Segurança e Letramento Digital), construída em **Markdown** com **MkDocs** e **Material for MkDocs**.

---

## Pré-requisitos

- **Python** `3.10+` (validado em Python `3.11.9`)
- **pip**

---

## Instalação

Na raiz do repositório (`Aura_conectadas/`):

```bash
pip install -r requirements-docs.txt
```

Ou no Windows PowerShell:

```powershell
python -m pip install -r requirements-docs.txt
```

---

## Execução Local (Live Reload)

```bash
python -m mkdocs serve
```

O portal ficará disponível em `http://127.0.0.1:8000`.

### Build Estático e Validação Estrita

Para gerar os arquivos estáticos em `site/` e verificar que não há links quebrados ou avisos de build:

```bash
python -m mkdocs build --strict
```

---

## Estrutura Documental (`docs/`)

```text
docs/
├── index.md                              # 1. Início
├── assets/                               # Símbolo circular AURA e favicon
├── stylesheets/extra.css                 # Identidade visual oficial (#6555D9, #A18BFF, #F7F6FC, #12112A)
├── javascripts/extra.js                  # Barra de leitura, Ctrl+K / Cmd+K e badges RF/RNF/RN/CT
├── entrega/                              # 2. Entrega do Projeto & Histórico de Versões
├── produto/                              # 3. Visão do Produto, Público/Personas & Escopo/Limitações
├── requisitos/                           # 4. RF, RNF, Regras de Negócio & Rastreabilidade
├── arquitetura/                          # 5. Visão Geral, Banco de Dados, APIs (73) & Fluxos/Auth
├── modulos/                              # 6. Os 5 Módulos do MVP (Lombadas, LUME, Mentoria, Central, Comunidade)
├── inteligencia/                         # 7. Camada Transversal de Inteligência & Salvaguardas
├── acessibilidade/                       # 8. WCAG 2.2 AA, AURA Inclusive & Heurísticas de Nielsen
├── seguranca/                            # 9. Segurança, LGPD & Moderação Automática
├── metodologia/                          # 10. Metodologia, Etapas, Cronograma & Roadmap
├── catalogo-funcionalidades.md           # 11. Catálogo Consolidado de Funcionalidades
├── roteiro-testes.md                     # 12. Roteiro de Testes (Funcionais, Integração, Segurança, Acessibilidade)
└── equipe.md                             # 13. Equipe Atena Lav & Contribuições
```

---

## Publicação via GitHub Pages

O repositório inclui o workflow automatizado [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml):

1. No GitHub, acesse **Settings → Pages** e selecione **Source: GitHub Actions**.
2. Faça push para `main` (ou execute manualmente via **Actions → Deploy AURA Documentation (MkDocs) → Run workflow**).
3. Também é possível publicar manualmente com:

```bash
python -m mkdocs gh-deploy --force
```
