import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import type { FastifyInstance } from 'fastify';
import { jsonSchemaTransform } from 'fastify-type-provider-zod';

/**
 * Registra a documentação OpenAPI/Swagger na rota /docs.
 */
export async function registerSwaggerPlugin(app: FastifyInstance): Promise<void> {
  await app.register(swagger, {
    openapi: {
      openapi: '3.0.3',
      info: {
        title: 'AURA API',
        version: '0.7.0',
        description:
          'API da plataforma AURA — Pílulas do Conhecimento, Hierarquia, Medalhas, Ranking, Agente AURA, Inteligências, Lombadas, Lembretes, Radar, Fórum e Central de Proteção.',
      },
      tags: [
        {
          name: 'Health',
          description: 'Verificação de saúde e prontidão do serviço',
        },
        {
          name: 'Auth',
          description: 'Cadastro, login, sessão, logout e recuperação de senha com chave pessoal',
        },
        {
          name: 'Users',
          description: 'Consulta e atualização do perfil da usuária autenticada',
        },
        {
          name: 'Preferences',
          description: 'Preferências individuais e configurações de acessibilidade (AURA Inclusive)',
        },
        {
          name: 'Dashboard',
          description: 'Resumo consolidado da conta, preferências, progresso e módulos da AURA',
        },
        {
          name: 'Knowledge',
          description: 'Pílulas do Conhecimento, quiz de compreensão, hierarquia e 30 medalhas',
        },
        {
          name: 'Ranking',
          description: 'Classificação geral por avatar com controle de privacidade',
        },
        {
          name: 'Agent',
          description:
            'Agente AURA — núcleo conversacional com análise contextual, anexo e integração consentida',
        },
        {
          name: 'Behavioral',
          description: 'Inteligência Comportamental consentida, padrões e evolução de competências',
        },
        {
          name: 'ThreatIntelligence',
          description: 'Base restrita e auditada de indicadores, campanhas e correlações de ameaças',
        },
        {
          name: 'ThreatRadar',
          description: 'Radar consultável de golpes digitais e táticas emergentes',
        },
        {
          name: 'Social',
          description: 'Inteligência Social agregada e anonimizada sem exposição pessoal',
        },
        {
          name: 'SafetyBumps',
          description: 'Lombadas de Segurança para análise preventiva antes de decisões sensíveis',
        },
        {
          name: 'Reminders',
          description: 'Lembretes programados por período com entrega interna no dashboard',
        },
        {
          name: 'Forum',
          description: 'Fórum de Apoio anônimo por avatar com proteção automática auditável',
        },
        {
          name: 'Protection',
          description: 'Central de Ajuda e Proteção com guias e canais oficiais verificáveis',
        },
      ],
      components: {
        securitySchemes: {
          cookieAuth: {
            type: 'apiKey',
            in: 'cookie',
            name: 'aura_session',
            description: 'Cookie HttpOnly de sessão autenticada.',
          },
          csrfToken: {
            type: 'apiKey',
            in: 'header',
            name: 'X-CSRF-Token',
            description:
              'Token CSRF correspondente ao cookie aura_csrf exigido em operações autenticadas de escrita.',
          },
        },
      },
    },
    transform: jsonSchemaTransform,
  });

  await app.register(swaggerUi, {
    routePrefix: '/docs',
  });
}
