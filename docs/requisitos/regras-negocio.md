# Regras de Negócio e Critérios de Aceitação

Consolidação das **Regras de Negócio (`RN`)** aprovadas no MVP e implementadas nos serviços da **AURA**, acompanhadas dos respectivos **Critérios de Aceitação**.

---

## Regras de Negócio Principais

### RN-01: Acesso à Central de Proteção Sem Cadastro

- **Regra:** A consulta a guias de proteção, preservação de evidências e canais oficiais (190, 180, 100, DEAM, SaferNet, Defensoria) nunca pode exigir cadastro, login, pontuação ou relato pessoal.
- **Critério de Aceitação:** `GET /protection/guides` retorna `200 OK` sem cookie de sessão; as rotas frontend `/protecao` e `/modules/protection-center` renderizam livremente sem redirecionar para `/login`.

### RN-02: Identidade Exclusiva por Avatar

- **Regra:** O cadastro exige apenas `avatarName` (normalizado em minúsculas e único) e senha. A `recoveryKey` é exibida uma única vez e não pode ser recuperada pela plataforma se perdida.
- **Critério de Aceitação:** `POST /auth/register` rejeita nomes duplicados com conflito, grava somente hashes `Argon2id` e retorna `recoveryKey` apenas na resposta de criação.

### RN-03: Invalidação Total de Sessões na Recuperação de Senha

- **Regra:** Ao redefinir a senha via `POST /auth/recovery` com chave válida, todas as sessões ativas da conta devem ser encerradas imediatamente.
- **Critério de Aceitação:** Cookies de sessões anteriores passam a receber `401 Unauthorized` após conclusão de `/auth/recovery`.

### RN-04: Proibição de Vigilância Externa

- **Regra:** A AURA nunca monitora aplicativos externos (WhatsApp, redes sociais, SMS, chamadas) e não realiza perfilamento psicológico ou identificação automática de agressores.
- **Critério de Aceitação:** Nenhuma permissão de dispositivo ou integração de leitura externa existe no código; todas as entradas de Lombadas e Mentoria são enviadas voluntariamente pela usuária.

### RN-05: Consentimento Obrigatório e Revogável na Inteligência Comportamental

- **Regra:** O acompanhamento comportamental inicia desativado (`consented: false`). Sem consentimento ativo, eventos não são gravados; ao revogar com `purgeHistory: true`, todo histórico de eventos e avaliações é apagado.
- **Critério de Aceitação:** `POST /behavioral/events` retorna erro quando não há consentimento; `POST /behavioral/consent/revoke` remove os registros quando solicitado.

### RN-06: Adaptação Não Punitiva do Quiz de 5 Perguntas

- **Regra:** O quiz da pílula contém 5 questões, não revela gabarito antes da submissão, considera aprovação a partir de `ceil(totalQuestions * 2 / 3)` (4 de 5) e gera recomendação adaptativa em 4 faixas (`advance`, `reinforce`, `mentoria`, `guided`).
- **Critério de Aceitação:** `GET /knowledge/pills/:pillId` omite `isCorrect` e `feedback`; `POST /knowledge/pills/:pillId/quiz/submit` encaminha para `/agent` quando há `0–3` acertos.

### RN-07: Privacidade no Ranking por Avatar

- **Regra:** O ranking exibe somente `avatarName` e pontuação, permitindo que a participante se oculte a qualquer momento sem perder seus pontos ou conquistas.
- **Critério de Aceitação:** Ao atualizar `PATCH /knowledge/ranking/visibility` (`hidden: true`), o avatar deixa de aparecer na listagem pública de `/knowledge/ranking`.

### RN-08: Proteção Automática Proporcional na Comunidade

- **Regra:** Publicações e comentários no Fórum são avaliados antes de persistir para bloquear CPF, e-mail, telefone, tentativas de *doxxing*/identificação real, assédio direto e spam com `>= 3` URLs. Leitura passiva nunca é penalizada, e todo bloqueio pode ser contestado.
- **Critério de Aceitação:** `evaluateForumContentSafety()` impede a gravação do post/comentário e cria `ForumModerationEvent` passível de contestação em `POST /forum/moderation/:eventId/contest`.

### RN-09: Segregação de Acesso (RBAC) na Base de Ameaças

- **Regra:** Relatos enviados por participantes entram sempre com status inicial `reported`. A consulta bruta de indicadores, alteração de status de verificação, criação de correlações e leitura de `ThreatAuditLog` são exclusivas para `analyst` e `admin`.
- **Critério de Aceitação:** Usuária com papel `participant` recebe `403 Forbidden` ao tentar acessar `/threats/intelligence/indicators` ou `/threats/intelligence/audit`.

### RN-10: Sem Inferência Clínica na AURA Inclusive

- **Regra:** Preferências de acessibilidade são escolhas funcionais independentes entre si e nunca classificam a usuária como pessoa com deficiência ou neurodivergente.
- **Critério de Aceitação:** Atualizar `contrastMode: "high"` via `PATCH /users/me/preferences` mantém os outros 8 campos inalterados.
