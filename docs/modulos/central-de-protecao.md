# Módulo 04 — Central de Proteção

**Status real:** :white_check_mark: **Implementado** (`protection.routes.ts` + `ProtectionCenterPage.tsx`)

A **Central de Proteção** é o espaço de acesso imediato e permanente a orientações para situações de risco, preservação de evidências digitais e canais oficiais verificáveis.

---

## Princípio Inegociável: Acesso Sem Cadastro

- **Disponibilidade contínua:** Acessível diretamente da tela inicial (`WelcomePage.tsx`), pela rota pública `/protecao` e dentro do menu autenticado (`/modules/protection-center`).
- **Zero barreiras:** Não exige criação de avatar, login, pontuação ou preenchimento de formulário.
- **Endpoint público:** `GET /protection/guides` responde sem exigir cookie de sessão.

---

## Canais Oficiais Verificáveis (`protection.data.ts`)

| Código | Canal | Contato / Acesso | Quando Usar |
|---|---|---|---|
| `policia-militar-190` | **Polícia Militar — Emergência** | Telefone `190` (24h, gratuito) | Risco físico imediato, invasão de domicílio ou perseguição presencial. |
| `ligue-180` | **Central de Atendimento à Mulher** | Telefone `180` (24h, gratuito) | Violência psicológica, moral, patrimonial, física, sexual ou coerção digital. |
| `disque-100` | **Disque Direitos Humanos** | Telefone `100` (24h, gratuito) | Violações envolvendo crianças, adolescentes, idosos ou pessoas com deficiência. |
| `deam-delegacia-cibernetica` | **DEAM e Delegacias Especializadas** | Presencial ou Delegacia Virtual estadual (`gov.br`) | Registro de Boletim de Ocorrência e pedido de medidas protetivas. |
| `safernet-cnd` | **Central Nacional de Denúncias (SaferNet)** | `https://new.safernet.org.br/denuncie` | Denúncias de crimes cibernéticos contra direitos humanos e orientação de remoção. |
| `defensoria-ministerio-publico` | **Defensoria Pública e Ministério Público** | Atendimento estadual | Assistência jurídica gratuita, medidas protetivas e remoção judicial de conteúdo. |

---

## 8 Guias Práticos Disponibilizados

1. Orientações para situações urgentes (`urgente`)
2. Como preservar evidências digitais (`orientacao`)
3. Como proteger suas contas digitais (`preventivo`)
4. Como reconhecer golpes digitais (`preventivo`)
5. Como agir diante de exposição íntima não consentida (`urgente`)
6. Como agir diante de ameaças e perseguição (*stalking*) (`urgente`)
7. Como denunciar formalmente (`orientacao`)
8. Seus direitos digitais no Brasil (`orientacao`)

!!! warning "Aviso Legal Explícito"
    *"A AURA oferece apoio informativo e preventivo, sem substituir serviços policiais, médicos ou jurídicos. Um registro ou orientação na AURA não equivale a Boletim de Ocorrência nem substitui denúncia formal perante autoridades competentes. Em perigo imediato, ligue 190 ou 180."*
