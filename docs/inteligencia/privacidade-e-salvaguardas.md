# Regras de Privacidade, Limitações e Salvaguardas

## Pilares de Governança das Inteligências

1. **Minimização de dados:** Nenhuma camada coleta CPF, e-mail, telefone ou nome civil; ocorrências de ameaças são sanitizadas na entrada para remover informações pessoais.
2. **Consentimento específico e revogável:** O acompanhamento comportamental exige opt-in e suporta exclusão integral (`purgeHistory: true`).
3. **Segregação e menor privilégio:** Dados brutos de IoCs e logs de auditoria são inacessíveis para contas `participant`.
4. **Transparência de limitações:** Análises contextuais trazem `limitationsNotice` explícito, evitando falsa sensação de certeza jurídica ou clínica.

---

## O Que NÃO Faz Parte do MVP Aprovado (Proibido)

!!! danger "Limites Rígidos de Escopo e Ética"
    As funcionalidades abaixo **não existem** no código e **não devem ser implementadas** no MVP da AURA:

    - :no_entry_sign: **Monitoramento de aplicativos externos:** sem leitura de WhatsApp, Telegram, redes sociais, SMS, chamadas, microfone, câmera ou notificações do sistema.
    - :no_entry_sign: **Perfis de personalidade ou rotulação clínica:** sem inferência psicológica, escore emocional oculto ou categorização de deficiência/neurodivergência.
    - :no_entry_sign: **Identificação automática de agressores:** sem reconhecimento facial, OSINT ofensivo, rastreamento de terceiros ou imputação automatizada de autoria.
