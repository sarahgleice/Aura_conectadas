export interface HealthServiceDeps {
  checkDatabase: () => Promise<boolean>;
}

export interface LivenessResponse {
  status: 'ok';
  service: 'aura-api';
}

export interface ReadinessResult {
  ready: boolean;
  body:
    | {
        status: 'ok';
        service: 'aura-api';
        database: 'connected';
      }
    | {
        status: 'unavailable';
        service: 'aura-api';
        database: 'unavailable';
      };
}

/**
 * Cria o serviço de verificação de saúde (liveness) e prontidão (readiness).
 */
export function createHealthService(deps: HealthServiceDeps) {
  return {
    getLiveness(): LivenessResponse {
      return {
        status: 'ok',
        service: 'aura-api',
      };
    },

    async getReadiness(): Promise<ReadinessResult> {
      try {
        const isConnected = await deps.checkDatabase();

        if (isConnected) {
          return {
            ready: true,
            body: {
              status: 'ok',
              service: 'aura-api',
              database: 'connected',
            },
          };
        }
      } catch {
        // Falhas de conexão são tratadas como indisponibilidade sem expor detalhes internos.
      }

      return {
        ready: false,
        body: {
          status: 'unavailable',
          service: 'aura-api',
          database: 'unavailable',
        },
      };
    },
  };
}
