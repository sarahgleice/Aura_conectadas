import { describe, expect, it } from 'vitest';
import {
  analyzeSituationContext,
  validateImageAttachment,
} from '../src/modules/agent/situation-analyzer.js';
import { evaluateForumContentSafety } from '../src/modules/forum/forum.protection.js';

const VALID_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

describe('Prompt 3 — Testes Unitários de Análise Contextual, Upload e Proteção Comunitária', () => {
  it('deve validar imagem PNG válida e rejeitar MIME não permitido, assinatura falsa ou tamanho acima de 2 MB', () => {
    const valid = validateImageAttachment({
      fileName: 'captura.png',
      mimeType: 'image/png',
      dataBase64: `data:image/png;base64,${VALID_PNG_BASE64}`,
    });
    expect(valid.meta.mimeType).toBe('image/png');
    expect(valid.meta.sizeBytes).toBeGreaterThan(0);

    expect(() =>
      validateImageAttachment({
        fileName: 'anim.gif',
        mimeType: 'image/gif',
        dataBase64: VALID_PNG_BASE64,
      })
    ).toThrow();

    expect(() =>
      validateImageAttachment({
        fileName: 'fake.png',
        mimeType: 'image/png',
        dataBase64: Buffer.from('INVALID_BYTES').toString('base64'),
      })
    ).toThrow();

    const oversized = Buffer.alloc(2 * 1024 * 1024 + 10, 0).toString('base64');
    expect(() =>
      validateImageAttachment({
        fileName: 'grande.png',
        mimeType: 'image/png',
        dataBase64: oversized,
      })
    ).toThrow();
  });

  it('deve considerar contexto combinado sem depender apenas de palavra isolada', () => {
    const isolated = analyzeSituationContext({
      text: 'Recebi uma foto linda da viagem da minha amiga.',
    });
    expect(isolated.attentionLevel).toBe('low');
    expect(isolated.signals).toHaveLength(0);

    const combined = analyzeSituationContext({
      text: 'Estão fazendo chantagem dizendo que vão vazar fotos íntimas se eu não fizer Pix hoje.',
    });
    expect(combined.attentionLevel).toBe('urgent');
    expect(combined.signals.some((s) => s.patternCode === 'chantagem')).toBe(true);
    expect(combined.limitationsNotice).toContain('ausência de indicadores não significa');
    expect(combined.limitationsNotice).toContain('não afirma que alguém é criminoso');
  });

  it('deve bloquear exposição de CPF/doxxing no fórum sem bloquear relatos seguros', () => {
    expect(
      evaluateForumContentSafety('Compartilhei uma dúvida sobre segurança de senhas.').allowed
    ).toBe(true);

    const cpfCheck = evaluateForumContentSafety('Meu CPF é 123.456.789-00, podem me ajudar?');
    expect(cpfCheck.allowed).toBe(false);
    expect(cpfCheck.triggerCode).toBe('personal_data_cpf');

    const doxCheck = evaluateForumContentSafety('Qual o nome real da participante para eu achar?');
    expect(doxCheck.allowed).toBe(false);
    expect(doxCheck.triggerCode).toBe('doxxing_or_identity_probing');
  });
});
