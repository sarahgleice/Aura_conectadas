# Início

<div class="aura-hero">
  <h1>AURA</h1>
  <p class="lead">
    <strong>"Uma nova perspectiva."</strong><br/>
    Plataforma de proteção, letramento e autonomia digital feminina desenvolvida pela
    <strong>Equipe Atena Lav</strong> no <strong>Hackathon Conectadas</strong> (Desafio: Segurança e Letramento Digital).
  </p>
  <div class="aura-tag-group">
    <span class="badge badge-hero">Hackathon Conectadas</span>
    <span class="badge badge-hero">Equipe Atena Lav</span>
    <span class="badge badge-hero">5 Módulos do MVP</span>
    <span class="badge badge-hero">WCAG 2.2 AA & AURA Inclusive</span>
    <span class="badge badge-hero">Privacidade por Avatar</span>
  </div>
</div>

!!! note "Abertura Institucional e Posicionamento Verbal"
    A abertura institucional aprovada pela equipe é **"Uma nova perspectiva."**  
    Conforme diretriz do projeto, **não foi atribuído um slogan oficial** à AURA até deliberação formal da equipe. Qualquer frase de apresentação presente em rascunhos anteriores permanece registrada como material em validação.

---

## Propósito da AURA

A **AURA** é uma solução tecnológica voltada à proteção e ao desenvolvimento da autonomia digital feminina. Seu propósito é transformar situações de risco, dúvida, ameaça ou violência no ambiente digital em oportunidades concretas de aprendizagem, orientação humanizada e fortalecimento prático.

O projeto **não** se limita ao combate a golpes financeiros: seu escopo aprovado contempla múltiplas situações de violência, violação de privacidade, perseguição, coerção, violência sexual digital e assédio no ambiente conectado.

> **"Não devemos construir um aplicativo que tenta descobrir se uma mulher está sofrendo violência. Devemos construir um ambiente em que ela possa chegar com uma dúvida, uma situação, um medo ou simplesmente vontade de aprender — e encontrar conhecimento, orientação e ferramentas para agir."**  
> — *Decisão Estratégica Central (Novo MVP Consolidado)*

---

## Problema e Solução

| Dimensão | Cenário Identificado | Resposta da AURA |
|---|---|---|
| **Conteúdo técnico e disperso** | Falta tempo para cursos extensos e linguagem jurídica ou técnica afasta quem precisa de apoio. | Pílulas educativas curtas (**2 a 3 minutos**) no **LUME** com linguagem simples e quiz não punitivo de **5 perguntas**. |
| **Reconhecimento tardio de abuso** | Dificuldade de identificar sinais precoces de manipulação, coerção, stalking ou fraude. | **Lombadas de Segurança** com pausa preventiva ("*O que aconteceu? Como podemos ajudar?*") e **Mentoria AURA**. |
| **Urgência e barreiras de acesso** | Exigir cadastro, CPF, e-mail ou telefone impede o acesso de quem está em risco ou compartilha aparelho. | **Central de Proteção pública sem cadastro** (`/protecao`) e identidade mínima por **nome de avatar exclusivo**. |
| **Exclusão e sobrecarga cognitiva** | Interfaces rígidas dificultam o uso por mulheres com deficiência ou neurodivergentes. | Camada transversal **AURA Inclusive** com 9 preferências funcionais persistentes e diretrizes **WCAG 2.2 AA**. |

---

## Princípios Fundamentais (5 Capacidades)

1. **Perceber** — Reconhecer possíveis sinais de risco, urgência, manipulação ou golpe.
2. **Compreender** — Explicar o que está acontecendo em linguagem acessível e sem culpabilização.
3. **Aprender** — Transformar a situação em conhecimento prático via pílulas e quizzes adaptativos.
4. **Apoiar** — Oferecer acolhimento, preservação de evidências e encaminhamento a canais oficiais.
5. **Desenvolver Autonomia** — Fortalecer a capacidade de agir e decidir com segurança em situações futuras.

---

## Fluxo da Jornada Principal

```mermaid
flowchart LR
    A["1. Situação / Alerta<br/>Lombadas de Segurança"] --> B["2. Pílula Educativa<br/>LUME (2 a 3 min)"]
    B --> C["3. Quiz de 5 Perguntas<br/>Verificação não punitiva"]
    C --> D{"4. Resultado Adaptativo"}
    D -->|"5 acertos"| E["Novo conteúdo e revisão futura"]
    D -->|"4 acertos"| F["Reforço do conceito faltante"]
    D -->|"2 ou 3 acertos"| G["Explicação alternativa +<br/>Mentoria AURA"]
    D -->|"0 ou 1 acerto"| H["Aprendizagem guiada +<br/>Mentoria AURA"]
    I["Central de Proteção (Acesso público sem cadastro)"] -.->|"Disponível durante toda a jornada"| A
    I -.-> B
    I -.-> C
    I -.-> G
```

---

## Navegação Rápida pela Documentação

<div class="aura-grid">
  <div class="aura-card">
    <h4><a href="entrega/">2. Entrega do Projeto</a></h4>
    <p>Documentos oficiais, apresentações, entregáveis auditados no repositório e histórico de versões (branches e commits reais).</p>
  </div>

  <div class="aura-card">
    <h4><a href="produto/visao-geral/">3. Visão do Produto</a></h4>
    <p>Problema, público-alvo, perfis de uso, proposta de valor, objetivos, escopo do MVP consolidado e limitações.</p>
  </div>

  <div class="aura-card">
    <h4><a href="requisitos/funcionais/">4. Requisitos & Rastreabilidade</a></h4>
    <p>Requisitos funcionais, não funcionais, regras de negócio, critérios de aceitação e matriz de rastreabilidade no código.</p>
  </div>

  <div class="aura-card">
    <h4><a href="arquitetura/visao-geral/">5. Arquitetura & APIs</a></h4>
    <p>Stack Fastify 5 + React 19 + PostgreSQL 16/Prisma (40 models, 7 migrations) e catálogo completo dos 73 endpoints.</p>
  </div>

  <div class="aura-card">
    <h4><a href="modulos/lombadas-de-seguranca/">6. Os 5 Módulos do MVP</a></h4>
    <p>Lombadas de Segurança, LUME, Mentoria AURA, Central de Proteção e Comunidade AURA documentados com status real.</p>
  </div>

  <div class="aura-card">
    <h4><a href="inteligencia/visao-transversal/">7. Inteligência AURA</a></h4>
    <p>Camada transversal (Comportamental consentida, Social agregada, Ameaças restrita e Proteção do Fórum) e itens fora do escopo.</p>
  </div>

  <div class="aura-card">
    <h4><a href="acessibilidade/aura-inclusive/">8. Acessibilidade & Nielsen</a></h4>
    <p>WCAG 2.2 AA, acessibilidade para PcD e neurodivergência, 9 preferências AURA Inclusive e as 10 heurísticas de Nielsen.</p>
  </div>

  <div class="aura-card">
    <h4><a href="seguranca/privacidade-e-lgpd/">9. Segurança & LGPD</a></h4>
    <p>Privacy by Design, pseudonimato por avatar, Argon2id, CSRF, RBAC, auditoria, retenção e moderação automática.</p>
  </div>

  <div class="aura-card">
    <h4><a href="metodologia/cronograma-e-roadmap/">10–13. Gestão, Testes & Equipe</a></h4>
    <p>Metodologia, roadmap, catálogo de funcionalidades, roteiro de testes (11 suítes Vitest) e equipe Atena Lav.</p>
  </div>
</div>
