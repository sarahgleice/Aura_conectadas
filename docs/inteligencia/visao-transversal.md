# Inteligência AURA — Visão Transversal

!!! important "Decisão Arquitetural Aprovada"
    As camadas de **Inteligência AURA** **não são módulos adicionais do produto**. Elas operam de maneira **transversal** sobre os 5 módulos aprovados do MVP, sempre subordinadas a consentimento expresso, agregação anônima, controle de acesso e minimização de dados.

---

## As 4 Frentes da Camada Transversal

| Pilar | Papel Transversal | Mecanismo Principal de Proteção |
|---|---|---|
| **Inteligência Comportamental** | Acompanhar evolução de aprendizagem e padrões relatados voluntariamente na AURA | Consentimento expresso, granular e revogável com exclusão (`purgeHistory`) |
| **Inteligência Social** | Consolidar tendências e dúvidas frequentes coletivas | Agregação estritamente anônima sem vínculo com avatares ou relatos |
| **Base de Inteligência de Ameaças** | Catalogar IoCs, URLs e campanhas para apoiar Lombadas e prevenção | Sanitização de PII, status de verificação, RBAC (`analyst`/`admin`) e auditoria |
| **Proteção Automática do Fórum** | Reter exposição de dados pessoais, *doxxing*, assédio e spam antes da publicação | Filtro pré-publicação em `forum.protection.ts` + contestação auditável |

---

## Conexão Transversal com os 5 Módulos

```mermaid
flowchart TB
    subgraph MOD["Os 5 Módulos do MVP"]
        M1["M01 Lombadas de Segurança"]
        M2["M02 LUME"]
        M3["M03 Mentoria AURA"]
        M4["M04 Central de Proteção"]
        M5["M05 Comunidade AURA"]
    end

    subgraph INT["Camada Transversal — Inteligência AURA"]
        IC["Inteligência Comportamental<br/>(Consentimento expresso)"]
        IS["Inteligência Social<br/>(Dados agregados anônimos)"]
        IA["Base de Ameaças<br/>(Restrita + Auditoria)"]
        PF["Proteção Automática<br/>(Pré-publicação)"]
    end

    M1 -->|"Se consented + trackSafetyChecks"| IC
    M2 -->|"Se consented + trackLearningProgress"| IC
    M3 -->|"Se consented + trackAgentInteractions"| IC
    IA -.->|"Corroboração sanitizada"| M1
    M2 -->|"Agregação anônima"| IS
    M5 -->|"Tendências anônimas"| IS
    PF -->|"Protege publicações"| M5
```

Explore os detalhes de cada frente:

- [Inteligência Comportamental e Consentimento](comportamental-e-consentimento.md)
- [Inteligência Social e Base de Ameaças](social-e-ameacas.md)
- [Privacidade, Limitações e Salvaguardas](privacidade-e-salvaguardas.md)
