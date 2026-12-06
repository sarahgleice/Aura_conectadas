export interface SanitizedExternalPayload {
  maskedText: string;
  maskedFieldsCount: number;
  maskedTypes: string[];
}

/**
 * Mascara dados pessoais identificáveis antes de enviar relatos a provedores externos de IA.
 * Aplica princípio de minimização de dados (LGPD).
 */
export function maskPersonalDataForExternalAI(input: string): SanitizedExternalPayload {
  let maskedText = input;
  let maskedFieldsCount = 0;
  const maskedTypes = new Set<string>();

  const replaceWithTag = (pattern: RegExp, tag: string, typeLabel: string) => {
    maskedText = maskedText.replace(pattern, () => {
      maskedFieldsCount += 1;
      maskedTypes.add(typeLabel);
      return tag;
    });
  };

  // CPF (com ou sem pontuação)
  replaceWithTag(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, '[CPF_MASCARADO]', 'cpf');

  // E-mails
  replaceWithTag(
    /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
    '[EMAIL_MASCARADO]',
    'email'
  );

  // Telefones BR comuns com DDD
  replaceWithTag(
    /(?:\+?55\s?)?(?:\(?\d{2}\)?\s?)(?:9?\d{4}[-.\s]?\d{4})/g,
    '[TELEFONE_MASCARADO]',
    'telefone'
  );

  // Sequências longas numéricas (possível cartão/documento bancário, 13-19 dígitos)
  replaceWithTag(/\b(?:\d[ -]*?){13,19}\b/g, '[NUMERO_SENSIVEL_MASCARADO]', 'documento_ou_cartao');

  return {
    maskedText,
    maskedFieldsCount,
    maskedTypes: Array.from(maskedTypes),
  };
}
