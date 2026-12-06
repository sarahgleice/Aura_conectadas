import { buildApp } from './app.js';
import { env } from './config/env.js';
import { disconnectDatabase } from './database/prisma.js';

async function start(): Promise<void> {
  const app = await buildApp({ env });
  let isShuttingDown = false;

  const gracefulShutdown = async (signal: NodeJS.Signals): Promise<void> => {
    if (isShuttingDown) {
      return;
    }

    isShuttingDown = true;
    app.log.info({ signal }, 'Encerrando servidor de forma segura...');

    try {
      await app.close();
      await disconnectDatabase();
      app.log.info('Servidor e conexões encerrados com sucesso.');
      process.exit(0);
    } catch (error) {
      app.log.error({ err: error }, 'Falha durante o encerramento seguro do servidor.');
      process.exit(1);
    }
  };

  process.on('SIGINT', () => {
    void gracefulShutdown('SIGINT');
  });

  process.on('SIGTERM', () => {
    void gracefulShutdown('SIGTERM');
  });

  try {
    await app.listen({
      host: env.HOST,
      port: env.PORT,
    });
  } catch (error) {
    app.log.error({ err: error }, 'Erro ao iniciar o servidor.');
    await disconnectDatabase();
    process.exit(1);
  }
}

void start();
