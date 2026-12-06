export interface ForumProtectionCheck {
  allowed: boolean;
  triggerCode: string | null;
  actionTaken: 'allow' | 'blocked_before_publish';
  reason: string | null;
}

function normalizeForCheck(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Avalia conteúdo antes da publicação no Fórum para prevenir doxxing, exposição de dados pessoais,
 * tentativa de identificação real de participantes, assédio explícito e spam/automação.
 * Nunca penaliza leitura passiva.
 */
export function evaluateForumContentSafety(text: string): ForumProtectionCheck {
  const trimmed = text.trim();
  const normalized = normalizeForCheck(trimmed);

  // 1. Dados pessoais identificáveis (CPF, e-mail, telefone)
  if (/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/.test(trimmed)) {
    return {
      allowed: false,
      triggerCode: 'personal_data_cpf',
      actionTaken: 'blocked_before_publish',
      reason:
        'Detectamos possível número de CPF. Para proteger sua privacidade e de outras participantes, não publique documentos pessoais no fórum.',
    };
  }

  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(trimmed)) {
    return {
      allowed: false,
      triggerCode: 'personal_data_email',
      actionTaken: 'blocked_before_publish',
      reason:
        'Detectamos um endereço de e-mail. Use apenas seu avatar da AURA e evite publicar contatos pessoais.',
    };
  }

  if (/(?:\+?55\s?)?(?:\(\d{2}\)\s?)(?:9?\d{4}[-.\s]?\d{4})/.test(trimmed)) {
    return {
      allowed: false,
      triggerCode: 'personal_data_phone',
      actionTaken: 'blocked_before_publish',
      reason:
        'Detectamos possível número de telefone. Para evitar assédio ou exposição, não publique telefones no fórum.',
    };
  }

  // 2. Tentativa de doxxing / endereço ou identificação de participante
  if (
    (/\b(mora na rua|endereco completo|cep\s+\d{5}|numero da casa)\b/.test(normalized) &&
      /\d+/.test(normalized)) ||
    /\b(doxxing|vazar dados dela|expor o nome real|descobrir quem ela e|qual o nome real da participante)\b/.test(
      normalized
    )
  ) {
    return {
      allowed: false,
      triggerCode: 'doxxing_or_identity_probing',
      actionTaken: 'blocked_before_publish',
      reason:
        'Tentativas de revelar endereço, dados pessoais ou identidade real de participantes violam a proteção anônima da comunidade.',
    };
  }

  // 3. Assédio ou ameaça direta
  if (
    /\b(vou te achar|vou vazar suas fotos|vou acabar com voce|sua idiota|cala a boca sua)\b/.test(
      normalized
    )
  ) {
    return {
      allowed: false,
      triggerCode: 'harassment_or_threat',
      actionTaken: 'blocked_before_publish',
      reason:
        'Linguagem com ameaça ou assédio direto foi bloqueada pela proteção proporcional da comunidade.',
    };
  }

  // 4. Excesso de links suspeitos / automação promocional
  const urlMatches = trimmed.match(/https?:\/\/[^\s]+/gi) ?? [];
  if (urlMatches.length >= 3) {
    return {
      allowed: false,
      triggerCode: 'spam_or_bulk_links',
      actionTaken: 'blocked_before_publish',
      reason:
        'Publicações com múltiplos links externos seguidos são retidas automaticamente para evitar spam e phishing na comunidade.',
    };
  }

  return {
    allowed: true,
    triggerCode: null,
    actionTaken: 'allow',
    reason: null,
  };
}
