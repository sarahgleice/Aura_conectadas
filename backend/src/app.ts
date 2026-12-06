import type { PrismaClient } from '@prisma/client';
import Fastify, { type FastifyInstance } from 'fastify';
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';
import { env as defaultEnv, type Env } from './config/env.js';
import { checkDatabaseConnection, prisma as defaultPrisma } from './database/prisma.js';
import { registerAgentRoutes } from './modules/agent/agent.routes.js';
import { createAgentService } from './modules/agent/agent.service.js';
import { createAIProvider } from './modules/agent/providers/ai-provider.factory.js';
import type { AIProvider } from './modules/agent/providers/ai-provider.types.js';
import { registerAuthRoutes } from './modules/auth/auth.routes.js';
import { createAuthService } from './modules/auth/auth.service.js';
import { registerBehavioralRoutes } from './modules/behavioral/behavioral.routes.js';
import { createBehavioralService } from './modules/behavioral/behavioral.service.js';
import { registerDashboardRoutes } from './modules/dashboard/dashboard.routes.js';
import { createDashboardService } from './modules/dashboard/dashboard.service.js';
import { registerForumRoutes } from './modules/forum/forum.routes.js';
import { createForumService } from './modules/forum/forum.service.js';
import { registerHealthRoutes } from './modules/health/health.routes.js';
import { registerKnowledgeRoutes } from './modules/knowledge/knowledge.routes.js';
import { createKnowledgeService } from './modules/knowledge/knowledge.service.js';
import { registerLumeRoutes } from './modules/lume/lume.routes.js';
import { createLumeService } from './modules/lume/lume.service.js';
import { registerPreferencesRoutes } from './modules/preferences/preferences.routes.js';
import { createPreferencesService } from './modules/preferences/preferences.service.js';
import { registerProtectionRoutes } from './modules/protection/protection.routes.js';
import { registerRemindersRoutes } from './modules/reminders/reminders.routes.js';
import { createRemindersService } from './modules/reminders/reminders.service.js';
import { registerSafetyBumpsRoutes } from './modules/safety-bumps/safety-bumps.routes.js';
import { createSafetyBumpsService } from './modules/safety-bumps/safety-bumps.service.js';
import { createSessionsService } from './modules/sessions/sessions.service.js';
import { registerSocialRoutes } from './modules/social/social.routes.js';
import { createSocialService } from './modules/social/social.service.js';
import { registerThreatsRoutes } from './modules/threats/threats.routes.js';
import { createThreatsService } from './modules/threats/threats.service.js';
import { registerTracksRoutes } from './modules/tracks/tracks.routes.js';
import { createTracksService } from './modules/tracks/tracks.service.js';
import { registerUsersRoutes } from './modules/users/users.routes.js';
import { createUsersService } from './modules/users/users.service.js';
import { registerSecurityPlugins } from './plugins/security.js';
import { registerSwaggerPlugin } from './plugins/swagger.js';
import { registerErrorHandlers } from './shared/errors/error-handler.js';
import { createAuthMiddlewares } from './shared/middlewares/authenticate.js';
import { createLoggerOptions } from './shared/utils/logger.js';

export interface BuildAppOptions {
  env?: Env;
  prismaClient?: PrismaClient;
  aiProvider?: AIProvider;
  checkDatabase?: () => Promise<boolean>;
}

/**
 * Constrói e configura a instância Fastify da aplicação sem iniciar o listener HTTP.
 */
export async function buildApp(options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const config = options.env ?? defaultEnv;
  const prismaClient = options.prismaClient ?? defaultPrisma;
  const checkDatabase = options.checkDatabase ?? (() => checkDatabaseConnection(prismaClient));

  const app = Fastify({
    logger: createLoggerOptions(config),
    bodyLimit: 4 * 1024 * 1024, // Suporta uploads de imagem em base64 (limite real de 2 MB validado no serviço)
  });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  await registerSecurityPlugins(app, config);
  await registerSwaggerPlugin(app);
  registerErrorHandlers(app);

  const sessionsService = createSessionsService(prismaClient, config);
  const authMiddlewares = createAuthMiddlewares({
    sessionsService,
    env: config,
  });
  const authService = createAuthService({
    prisma: prismaClient,
    sessionsService,
  });
  const preferencesService = createPreferencesService(prismaClient);
  const knowledgeService = createKnowledgeService(prismaClient);
  const lumeService = createLumeService(prismaClient);
  const aiProvider = options.aiProvider ?? createAIProvider(config);
  const agentService = createAgentService({
    prisma: prismaClient,
    preferencesService,
    aiProvider,
  });
  const behavioralService = createBehavioralService(prismaClient);
  const threatsService = createThreatsService(prismaClient);
  const socialService = createSocialService(prismaClient);
  const safetyBumpsService = createSafetyBumpsService(prismaClient, aiProvider);
  const remindersService = createRemindersService(prismaClient);
  const forumService = createForumService(prismaClient);
  const tracksService = createTracksService(prismaClient);

  const usersService = createUsersService(prismaClient, preferencesService, knowledgeService);
  const dashboardService = createDashboardService(
    prismaClient,
    preferencesService,
    knowledgeService,
    agentService
  );

  await registerHealthRoutes(app, { checkDatabase });
  await registerAuthRoutes(app, { authService, authMiddlewares, env: config });
  await registerUsersRoutes(app, { usersService, authMiddlewares });
  await registerPreferencesRoutes(app, { preferencesService, authMiddlewares });
  await registerDashboardRoutes(app, { dashboardService, authMiddlewares });
  await registerKnowledgeRoutes(app, { knowledgeService, authMiddlewares });
  await registerLumeRoutes(app, { lumeService, authMiddlewares, env: config });
  await registerAgentRoutes(app, { agentService, authMiddlewares, env: config });
  await registerBehavioralRoutes(app, { behavioralService, authMiddlewares });
  await registerThreatsRoutes(app, { threatsService, authMiddlewares });
  await registerSocialRoutes(app, { socialService, authMiddlewares });
  await registerSafetyBumpsRoutes(app, { safetyBumpsService, authMiddlewares });
  await registerRemindersRoutes(app, { remindersService, authMiddlewares });
  await registerForumRoutes(app, { forumService, authMiddlewares });
  await registerProtectionRoutes(app, { authMiddlewares });
  await registerTracksRoutes(app, { tracksService, authMiddlewares });

  return app;
}
