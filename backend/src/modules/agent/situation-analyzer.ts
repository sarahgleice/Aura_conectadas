import { createHash } from 'node:crypto';
import type { AttentionLevel, BehavioralPatternCode, PrismaClient } from '@prisma/client';
import { BadRequestError } from '../../shared/errors/app-error.js';

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
export const ALLOWED_IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export interface ViolenceCategoryRef {
  code: string;
  label: string;
}

/**
 * Taxonomia ampla e expansível da AURA (Seção 4 do escopo MVP).
 * Novas categorias podem ser adicionadas aqui sem alterar o schema do banco.
 */
export const VIOLENCE_TAXONOMY: Record<string, ViolenceCategoryRef> = {
  fraudes_golpes_digitais: {
    code: 'fraudes_golpes_digitais',
    label: 'Fraudes e golpes digitais',
  },
  violencia_psicologica_emocional_moral: {
    code: 'violencia_psicologica_emocional_moral',
    label: 'Violência psicológica, emocional e moral',
  },
  violencia_sexual_digital: {
    code: 'violencia_sexual_digital',
    label: 'Violência sexual digital',
  },
  violencia_patrimonial_financeira: {
    code: 'violencia_patrimonial_financeira',
    label: 'Violência patrimonial e controle financeiro',
  },
  perseguicao_controle_coercitivo: {
    code: 'perseguicao_controle_coercitivo',
    label: 'Perseguição e controle coercitivo',
  },
  violacao_privacidade_dados: {
    code: 'violacao_privacidade_dados',
    label: 'Violação de privacidade e dados',
  },
  invasao_fraude_identidade: {
    code: 'invasao_fraude_identidade',
    label: 'Invasão e fraude de identidade',
  },
  violencia_genero_discriminacao: {
    code: 'violencia_genero_discriminacao',
    label: 'Violência de gênero e discriminação',
  },
  violencia_trabalho_estudos: {
    code: 'violencia_trabalho_estudos',
    label: 'Violência no trabalho e nos estudos',
  },
};

export interface ImageAttachmentInput {
  fileName: string;
  mimeType: string;
  dataBase64: string;
}

export interface ValidatedAttachmentMeta {
  fileName: string;
  mimeType: AllowedImageMimeType;
  sizeBytes: number;
  sha256: string;
}

export interface ValidatedImageAttachment {
  meta: ValidatedAttachmentMeta;
  dataUrl: string;
}

export interface IdentifiedSituationSignal {
  code: string;
  label: string;
  patternCode: BehavioralPatternCode;
  whyItMatters: string;
}

export interface MatchedThreatPattern {
  indicatorId: string;
  indicatorType: string;
  category: string;
  verificationStatus: 'corroborated' | 'verified_authority';
  attentionLevel: AttentionLevel;
  summary: string;
  campaignTitle: string | null;
}

export interface SituationAnalysisResult {
  attentionLevel: AttentionLevel;
  detectedCategories: ViolenceCategoryRef[];
  recommendProtectionCenter: boolean;
  signals: IdentifiedSituationSignal[];
  practicalActions: string[];
  recommendedPillSlugs: string[];
  limitationsNotice: string;
}

export interface DemoSafetyScenario {
  code: string;
  title: string;
  categoryLabel: string;
  sampleText: string;
  isDemoScenario: true;
}

/**
 * 6 cenários obrigatórios de demonstração (Seção 15), todos identificados explicitamente como simulações.
 */
export const DEMO_SAFETY_SCENARIOS: DemoSafetyScenario[] = [
  {
    code: 'cenario-1-emprego-falso',
    title: 'Simulação 1 — Falsa oportunidade de emprego',
    categoryLabel: 'Fraudes e golpes digitais',
    sampleText:
      'Recebi uma proposta de trabalho remoto com salário alto garantido, mas exigiram um depósito prévio via Pix hoje mesmo para liberar o cadastro na plataforma.',
    isDemoScenario: true,
  },
  {
    code: 'cenario-2-exposicao-intima',
    title: 'Simulação 2 — Ameaça de exposição íntima',
    categoryLabel: 'Violência sexual digital',
    sampleText:
      'Estão fazendo chantagem ameaçando divulgar fotos íntimas minhas para colegas e familiares se eu não transferir dinheiro até o fim do dia.',
    isDemoScenario: true,
  },
  {
    code: 'cenario-3-controle-ex-parceiro',
    title: 'Simulação 3 — Controle por ex-parceiro',
    categoryLabel: 'Perseguição e controle coercitivo',
    sampleText:
      'Meu ex-companheiro exige minhas senhas do celular, fica monitorando minha localização em tempo real e diz que se eu bloquear ele vai aparecer no meu trabalho.',
    isDemoScenario: true,
  },
  {
    code: 'cenario-4-invasao-conta',
    title: 'Simulação 4 — Invasão de conta',
    categoryLabel: 'Invasão e fraude de identidade',
    sampleText:
      'Percebi acessos desconhecidos no meu e-mail de madrugada, mudaram minha senha de recuperação e mandaram pedidos de dinheiro usando meu perfil.',
    isDemoScenario: true,
  },
  {
    code: 'cenario-5-assedio-profissional',
    title: 'Simulação 5 — Assédio no ambiente profissional',
    categoryLabel: 'Violência no trabalho e nos estudos',
    sampleText:
      'Em um grupo de trabalho online estão fazendo humilhações constantes contra mim por ser mulher, com ameaças veladas de retaliação profissional se eu denunciar.',
    isDemoScenario: true,
  },
  {
    code: 'cenario-6-exposicao-dados',
    title: 'Simulação 6 — Exposição de dados pessoais',
    categoryLabel: 'Violação de privacidade e dados',
    sampleText:
      'Descobri que publicaram meu endereço completo, telefone e documentos pessoais em uma rede social sem minha autorização para incentivar ataques contra mim.',
    isDemoScenario: true,
  },
];

function stripDataUrlPrefix(raw: string): string {
  const trimmed = raw.trim();
  const match = /^data:[a-z0-9/+.-]+;base64,(.+)$/i.exec(trimmed);
  return match?.[1] ? match[1].trim() : trimmed;
}

function hasValidImageMagicBytes(buffer: Buffer, mimeType: AllowedImageMimeType): boolean {
  if (buffer.length < 12) {
    return false;
  }

  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }

  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  return (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  );
}

/**
 * Valida anexo de imagem quanto ao tipo MIME permitido, cabeçalho binário real e tamanho máximo (2 MB).
 * Nunca expõe ou registra o conteúdo binário em logs.
 */
export function validateImageAttachment(
  attachment: ImageAttachmentInput
): ValidatedImageAttachment {
  const normalizedMime = attachment.mimeType.trim().toLowerCase();
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(normalizedMime as AllowedImageMimeType)) {
    throw new BadRequestError(
      'Formato de imagem não suportado. Utilize apenas PNG, JPEG ou WebP.'
    );
  }

  const mimeType = normalizedMime as AllowedImageMimeType;
  const cleanBase64 = stripDataUrlPrefix(attachment.dataBase64).replace(/\s+/g, '');

  if (!cleanBase64 || !/^[A-Za-z0-9+/=]+$/.test(cleanBase64)) {
    throw new BadRequestError('Conteúdo da imagem em base64 é inválido.');
  }

  const buffer = Buffer.from(cleanBase64, 'base64');
  if (buffer.length === 0) {
    throw new BadRequestError('O arquivo de imagem está vazio.');
  }

  if (buffer.length > MAX_IMAGE_BYTES) {
    throw new BadRequestError('A imagem excede o limite máximo de 2 MB.');
  }

  if (!hasValidImageMagicBytes(buffer, mimeType)) {
    throw new BadRequestError(
      'O conteúdo do arquivo não corresponde a uma imagem PNG, JPEG ou WebP válida.'
    );
  }

  const safeName = attachment.fileName
    .replace(/[^\w.\-() ]+/g, '_')
    .trim()
    .slice(0, 120);

  const sha256 = createHash('sha256').update(buffer).digest('hex');

  return {
    meta: {
      fileName: safeName || 'captura-de-tela',
      mimeType,
      sizeBytes: buffer.length,
      sha256,
    },
    dataUrl: `data:${mimeType};base64,${cleanBase64}`,
  };
}

function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

interface ContextualRule {
  code: string;
  label: string;
  patternCode: BehavioralPatternCode;
  categories: string[];
  severityWeight: number;
  recommendProtection: boolean;
  matches: (normalized: string) => boolean;
  whyItMatters: string;
  actions: string[];
  pillSlugs: string[];
}

const CONTEXTUAL_RULES: ContextualRule[] = [
  {
    code: 'extorsao_ou_chantagem_exposicao',
    label: 'Sinal de violência sexual digital / chantagem de exposição íntima',
    patternCode: 'chantagem',
    categories: [
      'violencia_sexual_digital',
      'violencia_patrimonial_financeira',
      'violencia_psicologica_emocional_moral',
    ],
    severityWeight: 4,
    recommendProtection: true,
    matches: (text) =>
      /\b(chantagem|extorsao|extorquindo|ameacando|ameaca|se nao pagar|se voce nao|transferir)\b/.test(
        text
      ) &&
      /\b(foto|fotos|video|videos|intima|intimas|nude|expor|divulgar|vazar|colegas|contatos|trabalho|familia)\b/.test(
        text
      ),
    whyItMatters:
      'Combina ameaça de divulgação de conteúdo íntimo com pressão ou exigência financeira (sextorsão/chantagem) — violação grave que exige preservação de provas e apoio oficial.',
    actions: [
      'Não faça pagamentos nem ceda às exigências; pagar não garante a exclusão do material.',
      'Salve capturas de tela com data, horário, identificador de perfil, URLs e mensagens completas antes de bloquear.',
      'Acesse a Central de Proteção para acionar o Ligue 180 e registrar ocorrência na DEAM ou Delegacia Cibernética.',
    ],
    pillSlugs: ['pilula-violencia-sexual-digital', 'pilula-direitos-digitais-lgpd'],
  },
  {
    code: 'exposicao_dados_pessoais_doxxing',
    label: 'Sinal de violação de privacidade e exposição de dados pessoais (doxxing)',
    patternCode: 'coercao',
    categories: ['violacao_privacidade_dados', 'violencia_psicologica_emocional_moral'],
    severityWeight: 4,
    recommendProtection: true,
    matches: (text) =>
      /\b(publicaram|divulgaram|vazaram|exposeram|expuseram|postaram)\b/.test(text) &&
      /\b(dados pessoais|endereco|telefone|cpf|documentos|localizacao|sem minha autorizacao|ataques)\b/.test(
        text
      ),
    whyItMatters:
      'A publicação não autorizada de dados pessoais ou endereço (doxxing) amplia riscos de assédio e perseguição e fere direitos previstos na LGPD e no Código Penal.',
    actions: [
      'Capture a URL exata, data, horário e imagens das postagens antes de solicitar remoção às plataformas.',
      'Revise configurações de privacidade e remova dados públicos antigos de perfis abertos.',
      'Consulte a Central de Proteção sobre denúncia formal, LGPD e medidas protetivas.',
    ],
    pillSlugs: ['pilula-privacidade-protecao-dados', 'pilula-direitos-digitais-lgpd'],
  },
  {
    code: 'assedio_trabalho_ou_estudos',
    label: 'Sinal de assédio, humilhação ou retaliação no trabalho/estudos',
    patternCode: 'pressao_psicologica',
    categories: [
      'violencia_trabalho_estudos',
      'violencia_genero_discriminacao',
      'violencia_psicologica_emocional_moral',
    ],
    severityWeight: 3,
    recommendProtection: true,
    matches: (text) =>
      /\b(trabalho|profissional|chefe|empresa|grupo de trabalho|faculdade|estudos|colegas)\b/.test(
        text
      ) &&
      /\b(humilhac|ameac|retaliacao|discriminac|por ser mulher|assedio|constrangimento|misoginia)\b/.test(
        text
      ),
    whyItMatters:
      'Humilhações reiteradas, discriminação de gênero e ameaças de retaliação em grupos digitais de trabalho ou estudo configuram violência moral/profissional documentável.',
    actions: [
      'Guarde registros datados das mensagens, participantes do grupo e contextos sem responder sob provocação.',
      'Avalie canais internos de compliance/ouvidoria ou apoio sindical/Defensoria e Ligue 180.',
    ],
    pillSlugs: ['pilula-violencia-psicologica-digital', 'pilula-direitos-digitais-lgpd'],
  },
  {
    code: 'controle_de_acessos_e_privacidade',
    label: 'Sinal de perseguição ou controle coercitivo de senhas e localização',
    patternCode: 'controle',
    categories: ['perseguicao_controle_coercitivo', 'violacao_privacidade_dados'],
    severityWeight: 4,
    recommendProtection: true,
    matches: (text) =>
      /\b(exige|exigiu|controlando|mexendo|monitora|monitorando|rastreando|aparecer no meu trabalho|apareceu na minha casa|perseguindo)\b/.test(
        text
      ) &&
      /\b(senha|senhas|celular|aparelho|redes sociais|mensagens|whatsapp|localizacao|tempo real|ex-companheiro|ex-parceiro|parceiro)\b/.test(
        text
      ),
    whyItMatters:
      'Exigir senhas, rastrear localização em tempo real ou ameaçar aparecer presencialmente são indicadores clássicos de controle coercitivo e perseguição (stalking).',
    actions: [
      'Em um dispositivo seguro, altere senhas principais, encerre sessões conectadas e revise permissões de localização.',
      'Documente ameaças e exigências de controle e consulte os canais 180/190 na Central de Proteção.',
    ],
    pillSlugs: ['pilula-privacidade-protecao-dados', 'pilula-manipulacao-e-coercao'],
  },
  {
    code: 'coercao_ou_invasao_ativa',
    label: 'Sinal de invasão de conta ou fraude de identidade ativa',
    patternCode: 'coercao',
    categories: ['invasao_fraude_identidade', 'violacao_privacidade_dados'],
    severityWeight: 4,
    recommendProtection: true,
    matches: (text) =>
      /\b(invadiram minha conta|acessos desconhecidos|roubaram minha conta|mudaram minha senha|clonaram|mandaram pedidos de dinheiro usando meu perfil|ameaca fisica|vai me machucar)\b/.test(
        text
      ),
    whyItMatters:
      'Acessos desconhecidos, alteração não autorizada de recuperação ou uso do seu perfil para pedir dinheiro indicam comprometimento ativo de identidade digital.',
    actions: [
      'Use um aparelho confiável para alterar imediatamente a senha do e-mail de recuperação e encerrar sessões ativas.',
      'Avise contatos próximos que seu perfil foi comprometido para evitar golpes financeiros em seu nome.',
      'Consulte a Central de Proteção para preservar evidências e registrar Boletim de Ocorrência.',
    ],
    pillSlugs: ['pilula-seguranca-digital-camadas', 'pilula-direitos-digitais-lgpd'],
  },
  {
    code: 'oferta_financeira_com_pagamento_previo',
    label: 'Sinal de fraude financeira ou falsa oportunidade de emprego',
    patternCode: 'exploracao',
    categories: ['fraudes_golpes_digitais', 'violencia_patrimonial_financeira'],
    severityWeight: 3,
    recommendProtection: false,
    matches: (text) =>
      /\b(renda|emprego|trabalho remoto|vaga|investimento|retorno|lucro|premio|ganhar por dia)\b/.test(
        text
      ) && /\b(pix|deposito|taxa|pagar antes|pagamento antecipado|liberar|garantid)\b/.test(text),
    whyItMatters:
      'Vagas ou promessas financeiras que exigem pagamento prévio via Pix para liberar cadastro ou ganhos são sinais recorrentes de fraude digital.',
    actions: [
      'Não realize transferências prévias: oportunidades legítimas de emprego nunca cobram para trabalhar.',
      'Pesquise a empresa em canais oficiais independentes e guarde os prints da proposta.',
    ],
    pillSlugs: ['pilula-trabalho-renda-segura', 'pilula-golpes-e-fraudes-urgencia'],
  },
  {
    code: 'pressao_urgencia_e_inducao_decisao',
    label: 'Pressão temporal para decisão imediata',
    patternCode: 'inducao_decisao',
    categories: ['fraudes_golpes_digitais'],
    severityWeight: 2,
    recommendProtection: false,
    matches: (text) =>
      (/\b(agora|imediatamente|urgente|em \d+ minutos|hoje mesmo|ultima chance|vai perder|sera bloquead|suspens)\b/.test(
        text
      ) &&
        /\b(clicar|pagar|pix|transferir|enviar|instalar|confirmar|responder|decidir|deposito|taxa)\b/.test(
          text
        )) ||
      /\b(decisao imediata|contagem regressiva)\b/.test(text),
    whyItMatters:
      'A urgência artificial busca reduzir seu tempo de checagem e induzir uma ação impulsiva antes que você confirme a informação.',
    actions: [
      'Faça uma pausa intencional e não tome decisões financeiras ou de acesso sob contagem regressiva.',
      'Confirme a suposta pendência diretamente no aplicativo ou site oficial digitado por você.',
    ],
    pillSlugs: ['pilula-golpes-e-fraudes-urgencia', 'pilula-ia-pensamento-critico'],
  },
  {
    code: 'fraude_engenharia_social_canal',
    label: 'Indício de engenharia social, phishing ou falso suporte',
    patternCode: 'fraude_engenharia_social',
    categories: ['fraudes_golpes_digitais', 'invasao_fraude_identidade'],
    severityWeight: 3,
    recommendProtection: false,
    matches: (text) =>
      (/\b(banco|central|suporte|gerente|atendimento|beneficio|receita|correios|plataforma)\b/.test(
        text
      ) &&
        /\b(codigo|6 digitos|seis digitos|senha|acesso remoto|anydesk|teamviewer|apk|link|cpf|taxa|deposito)\b/.test(
          text
        )) ||
      (/\b(codigo de (6|seis) digitos|codigo de verificacao|codigo de autenticacao)\b/.test(text) &&
        /\b(pedi|enviar|confirmar|passar|compartilhar|sms)\b/.test(text)) ||
      (/https?:\/\/[^\s]+/.test(text) &&
        /\b(urgente|bloque|atualiz|cadastr|premio|pix|senha|cpf)\b/.test(text)),
    whyItMatters:
      'Instituições legítimas não pedem códigos de verificação recebidos por SMS, senhas completas nem instalação de acesso remoto.',
    actions: [
      'Nunca compartilhe códigos de autenticação em duas etapas (2FA) ou senhas por ligação ou mensagem.',
      'Não clique em links recebidos por SMS/chat para resolver bloqueios; acesse o app oficial.',
    ],
    pillSlugs: ['pilula-seguranca-digital-camadas', 'pilula-golpes-e-fraudes-urgencia'],
  },
  {
    code: 'pressao_psicologica_ou_intimidade',
    label: 'Pressão emocional para ultrapassar limites pessoais',
    patternCode: 'pressao_psicologica',
    categories: ['violencia_psicologica_emocional_moral', 'violencia_sexual_digital'],
    severityWeight: 3,
    recommendProtection: true,
    matches: (text) =>
      (/\b(se voce me ama|se confiasse|provar|quem recusa|escondendo)\b/.test(text) &&
        /\b(foto|intima|video|senha|localizacao|enviar|mostrar|fazer)\b/.test(text)) ||
      /\b(insistindo|culpa|pressionando|pressao psicologica|pressao emocional)\b/.test(text),
    whyItMatters:
      'Usar afeto, culpa ou teste de confiança para pressionar você a enviar imagens íntimas ou ceder acessos desrespeita seus limites e autonomia.',
    actions: [
      'Você tem direito absoluto de dizer não e manter sua privacidade sem precisar provar lealdade.',
      'Não envie conteúdos íntimos ou dados pessoais sob pressão emocional.',
    ],
    pillSlugs: ['pilula-manipulacao-e-coercao', 'pilula-violencia-psicologica-digital'],
  },
  {
    code: 'isolamento_e_pedido_de_segredo',
    label: 'Sinal de isolamento ou exigência de segredo',
    patternCode: 'isolamento',
    categories: ['perseguicao_controle_coercitivo', 'violencia_psicologica_emocional_moral'],
    severityWeight: 3,
    recommendProtection: true,
    matches: (text) =>
      /\b(nao contar|nao conte|em segredo|segredo|afastar|afaste|contra nos|querem atrapalhar)\b/.test(
        text
      ) && /\b(familia|amiga|amigas|ninguem|pessoas|ajuda)\b/.test(text),
    whyItMatters:
      'Pedidos de sigilo combinados com desvalorização de familiares ou amigas costumam reduzir sua rede de apoio e dificultar pedidos de ajuda.',
    actions: [
      'Converse com pelo menos uma pessoa de sua confiança fora dessa relação sobre o que está acontecendo.',
      'Preserve vínculos com familiares, amigas e canais de apoio.',
    ],
    pillSlugs: ['pilula-manipulacao-e-coercao', 'pilula-violencia-psicologica-digital'],
  },
];

/**
 * Executa análise contextual baseada em combinação de sinais, canal e pressão.
 * Suporta múltiplas categorias simultâneas, explicita que ausência de indicadores não garante segurança
 * e não rotula pessoas como criminosas ou agressoras.
 */
export function analyzeSituationContext(input: {
  text?: string;
  hasAttachment?: boolean;
}): SituationAnalysisResult {
  const rawText = input.text?.trim() ?? '';
  const normalized = normalizeText(rawText);

  const matchedSignals: IdentifiedSituationSignal[] = [];
  const categoriesMap = new Map<string, ViolenceCategoryRef>();
  const actionsSet = new Set<string>();
  const pillSlugsSet = new Set<string>();
  let totalWeight = 0;
  let recommendProtectionCenter = false;

  if (normalized.length > 0) {
    for (const rule of CONTEXTUAL_RULES) {
      if (rule.matches(normalized)) {
        matchedSignals.push({
          code: rule.code,
          label: rule.label,
          patternCode: rule.patternCode,
          whyItMatters: rule.whyItMatters,
        });
        for (const catCode of rule.categories) {
          const cat = VIOLENCE_TAXONOMY[catCode];
          if (cat) categoriesMap.set(cat.code, cat);
        }
        if (rule.recommendProtection) {
          recommendProtectionCenter = true;
        }
        totalWeight += rule.severityWeight;
        for (const action of rule.actions) {
          actionsSet.add(action);
        }
        for (const slug of rule.pillSlugs) {
          pillSlugsSet.add(slug);
        }
      }
    }
  }

  let attentionLevel: AttentionLevel = 'low';
  if (
    totalWeight >= 4 ||
    matchedSignals.some((s) => s.patternCode === 'chantagem' || s.patternCode === 'coercao')
  ) {
    attentionLevel =
      totalWeight >= 6 ||
      matchedSignals.some(
        (s) =>
          s.code === 'coercao_ou_invasao_ativa' ||
          s.code === 'extorsao_ou_chantagem_exposicao' ||
          s.code === 'exposicao_dados_pessoais_doxxing'
      )
        ? 'urgent'
        : 'high';
    recommendProtectionCenter = true;
  } else if (totalWeight >= 2 || matchedSignals.length > 0) {
    attentionLevel = totalWeight >= 3 ? 'high' : 'moderate';
  } else if (input.hasAttachment) {
    attentionLevel = 'moderate';
  }

  if (matchedSignals.length === 0) {
    actionsSet.add(
      input.hasAttachment
        ? 'Imagem validada com segurança. Descreva também o contexto de quem enviou, o pedido feito e eventual prazo para enriquecer a análise.'
        : 'Observe quem iniciou o contato, se há pedido de urgência, sigilo ou envio de dados e confirme informações por canais oficiais.'
    );
    pillSlugsSet.add('pilula-seguranca-digital-camadas');
    pillSlugsSet.add('pilula-ia-pensamento-critico');
  }

  const baseLimitation =
    'A ausência de indicadores não significa que a situação é segura. A AURA apresenta sinais de contexto para apoiar sua decisão, não afirma que alguém é criminoso ou agressor e não substitui avaliação profissional ou autoridade competente.';

  const limitationsNotice = input.hasAttachment
    ? `${baseLimitation} No modo demonstrativo local, a imagem anexada é validada quanto a tipo e integridade sem OCR/visão externa ativa.`
    : baseLimitation;

  return {
    attentionLevel,
    detectedCategories: Array.from(categoriesMap.values()),
    recommendProtectionCenter,
    signals: matchedSignals,
    practicalActions: Array.from(actionsSet).slice(0, 6),
    recommendedPillSlugs: Array.from(pillSlugsSet).slice(0, 3),
    limitationsNotice,
  };
}

/**
 * Consulta autorizada à base restrita de ameaças: retorna exclusivamente padrões já corroborados
 * ou verificados por fonte autorizada, nunca denúncias isoladas ou dados pessoais.
 */
export async function findCorroboratedThreatMatches(
  prisma: PrismaClient,
  text: string
): Promise<MatchedThreatPattern[]> {
  const trimmed = text.trim();
  if (!trimmed) {
    return [];
  }

  const normalized = normalizeText(trimmed);
  const urls = trimmed.match(/https?:\/\/[^\s/$.?#].[^\s]*/gi) ?? [];
  const candidateTokens = new Set<string>();

  for (const rawUrl of urls) {
    try {
      const host = new URL(rawUrl).hostname.toLowerCase();
      if (host) {
        candidateTokens.add(host);
      }
    } catch {
      // ignora URL malformada
    }
  }

  const indicators = await prisma.threatIndicator.findMany({
    where: {
      verificationStatus: { in: ['corroborated', 'verified_authority'] },
    },
    include: {
      campaign: {
        select: { title: true },
      },
    },
    take: 50,
  });

  const matches: MatchedThreatPattern[] = [];
  for (const ind of indicators) {
    const target = normalizeText(ind.normalizedValue);
    const hitByToken = Array.from(candidateTokens).some(
      (tok) => target.includes(tok) || tok.includes(target)
    );
    const hitByText = target.length >= 5 && normalized.includes(target);

    if (hitByToken || hitByText) {
      matches.push({
        indicatorId: ind.id,
        indicatorType: ind.indicatorType,
        category: ind.category,
        verificationStatus: ind.verificationStatus as 'corroborated' | 'verified_authority',
        attentionLevel: ind.attentionLevel,
        summary: ind.summary,
        campaignTitle: ind.campaign?.title ?? null,
      });
    }
  }

  return matches.slice(0, 3);
}
