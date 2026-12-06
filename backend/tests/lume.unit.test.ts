import { describe, expect, it } from 'vitest';
import {
  certificateCodeParamsSchema,
  lumeLessonDetailResponseSchema,
  submitChallengeBodySchema,
} from '../src/modules/lume/lume.schema.js';
import {
  generateCertificateValidationCode,
  normalizeCertificateCode,
} from '../src/modules/lume/lume.service.js';

describe('LUME — Testes Unitários de Contratos e Segurança', () => {
  it('deve validar submissão de desafio estrita e rejeitar campos indevidos como points ou userId', () => {
    const valid = submitChallengeBodySchema.safeParse({
      selectedOptionId: '11111111-1111-4111-8111-111111111111',
    });
    expect(valid.success).toBe(true);

    const withPoints = submitChallengeBodySchema.safeParse({
      selectedOptionId: '11111111-1111-4111-8111-111111111111',
      points: 9999,
    });
    expect(withPoints.success).toBe(false);

    const withUserId = submitChallengeBodySchema.safeParse({
      selectedOptionId: '11111111-1111-4111-8111-111111111111',
      userId: '22222222-2222-4222-8222-222222222222',
    });
    expect(withUserId.success).toBe(false);

    const invalidUuid = submitChallengeBodySchema.safeParse({
      selectedOptionId: 'nao-uuid',
    });
    expect(invalidUuid.success).toBe(false);
  });

  it('deve gerar códigos de validação de certificado seguros e normalizáveis', () => {
    const code1 = generateCertificateValidationCode();
    const code2 = generateCertificateValidationCode();

    expect(code1).toMatch(/^AURA-CERT(-[0-9A-F]{4}){6}$/);
    expect(code2).toMatch(/^AURA-CERT(-[0-9A-F]{4}){6}$/);
    expect(code1).not.toBe(code2);
    expect(normalizeCertificateCode(`  ${code1.toLowerCase()}  `)).toBe(code1);

    const validParam = certificateCodeParamsSchema.safeParse({ code: code1 });
    expect(validParam.success).toBe(true);

    const invalidParam = certificateCodeParamsSchema.safeParse({ code: 'abc' });
    expect(invalidParam.success).toBe(false);
  });

  it('não deve permitir campos de gabarito no schema público de lição/desafio', () => {
    const parsed = lumeLessonDetailResponseSchema.parse({
      lesson: {
        id: '11111111-1111-4111-8111-111111111111',
        slug: 'licao-teste',
        trackId: '22222222-2222-4222-8222-222222222222',
        trackTitle: 'Proteção Digital',
        moduleId: '33333333-3333-4333-8333-333333333333',
        moduleTitle: 'Módulo 1',
        title: 'Lição 1',
        description: 'Descrição',
        learningObjective: 'Objetivo',
        content: {
          summary: 'Resumo',
          blocks: [{ type: 'paragraph', body: 'Texto' }],
        },
        orderIndex: 1,
        estimatedMinutes: 10,
        difficulty: 'beginner',
        activityType: 'interactive_challenge',
        pointsPossible: 25,
        completionCriteria: 'Concluir desafio',
        progressStatus: 'not_started',
        startedAt: null,
        completedAt: null,
        challenges: [
          {
            id: '44444444-4444-4444-8444-444444444444',
            slug: 'desafio-1',
            title: 'Desafio',
            category: 'between_lines',
            isEducationalSimulation: true,
            simulationNotice: 'Simulação educativa',
            context: 'Contexto',
            prompt: 'Pergunta',
            pointsPossible: 30,
            options: [
              {
                id: '55555555-5555-4555-8555-555555555555',
                optionKey: 'A',
                label: 'Opção A',
                orderIndex: 1,
                isRecommended: true,
                outcome: 'safe_decision',
                pointsAwarded: 30,
              },
            ],
          },
        ],
      },
    });

    const serialized = JSON.stringify(parsed);
    expect(serialized).not.toContain('isRecommended');
    expect(serialized).not.toContain('safe_decision');
    expect(serialized).not.toContain('pointsAwarded');
  });
});
