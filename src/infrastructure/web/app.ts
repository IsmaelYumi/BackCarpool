import http from 'http';
import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { Server as SocketIOServer } from 'socket.io';

import { Container } from '../container';
import { apiRoutes } from '../../presentation/routes';
import { errorHandler } from '../../presentation/middlewares/errorHandler';
import { swaggerSpec } from '../../presentation/schemas/swagger';
import { env } from '../config/env';
import { logger, stream } from '../../shared/utils/logger';
import { errorResponse } from '../../shared/utils/responseHandler';
import { HttpStatus } from '../../shared/constants/statusCodes';
import { registerWebSocket } from '../../presentation/websocket';

const allowedOrigins = env.CORS_ORIGIN.split(',')
  .map((origin: string) => origin.trim())
  .filter((origin: string) => origin.length > 0);

const allowAllOrigins = allowedOrigins.includes('*') || allowedOrigins.length === 0;

export function createApp(container: Container): Application {
  const app = express();

  const trustProxy = env.TRUST_PROXY ?? (env.NODE_ENV === 'production' ? 1 : 0);

  if (trustProxy > 0) {
    app.set('trust proxy', trustProxy);
  }

  const isDevelopmentOrigin = (origin: string): boolean => {
    if (env.NODE_ENV === 'production') {
      return false;
    }

    try {
      const url = new URL(origin);

      return (
        (url.hostname === 'localhost' ||
          url.hostname === '127.0.0.1' ||
          url.hostname === '[::1]') &&
        (url.protocol === 'http:' || url.protocol === 'https:')
      );
    } catch {
      return false;
    }
  };

  app.use(
    helmet({
      crossOriginResourcePolicy: false,
    }),
  );
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowAllOrigins) {
          return callback(null, true);
        }

        const isAllowed =
          allowedOrigins.includes(origin) ||
          isDevelopmentOrigin(origin);

        callback(null, isAllowed);
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.use(morgan(env.NODE_ENV === 'development' ? 'dev' : 'combined', { stream }));

  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  app.use('/api/v1', apiRoutes(container));

  app.use((_req: Request, res: Response) => {
    errorResponse(res, HttpStatus.NOT_FOUND, 'Ruta no encontrada', 'NOT_FOUND');
  });

  app.use(errorHandler);

  return app;
}

export function startServer(container: Container): http.Server {
  const app = createApp(container);
  const httpServer = http.createServer(app);

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: allowAllOrigins
        ? (_origin, callback) => callback(null, true)
        : allowedOrigins,
      credentials: true,
    },
  });

  container.services.socketService.setServer(io);
  registerWebSocket(io, container);

  const server = httpServer.listen(env.PORT, () => {
    logger.info(`CLAB Carpool API escuchando en el puerto ${env.PORT}`);
    logger.info(`WebSockets habilitados en ws://localhost:${env.PORT}`);
    logger.info(`Documentación Swagger disponible en http://localhost:${env.PORT}/api-docs`);
  });

  const shutdown = async (signal: string) => {
    logger.info(`${signal} recibido. Cerrando servidor...`);
    io.close(() => {
      server.close(async () => {
        await container.prisma.$disconnect();
        process.exit(0);
      });
    });
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));

  return server;
}

