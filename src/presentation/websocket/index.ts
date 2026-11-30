import { Server, Socket } from 'socket.io';
import { Container } from '../../infrastructure/container';
import { createSocketAuthMiddleware } from './middlewares/socketAuth.middleware';
import { registerChatGateway } from './gateways/ChatGateway';
import { registerTravelGateway } from './gateways/TravelGateway';
import { AuthenticatedSocket, SocketEvents } from './types';
import { logger } from '../../shared/utils/logger';

export function registerWebSocket(io: Server, container: Container): void {
  // Middleware de autenticación global para conexiones WebSocket
  io.use(createSocketAuthMiddleware(container.services.authService));

  io.on(SocketEvents.CONNECTION, (rawSocket: Socket) => {
    const socket = rawSocket as AuthenticatedSocket;
    const user = socket.data.user;

    logger.info(`[WebSocket] Cliente conectado: ${user.email} (ID: ${user.userId}, Socket: ${socket.id})`);

    // El usuario se une automáticamente a su canal privado para notificaciones individuales
    socket.join(`user:${user.userId}`);

    // Registro de gateways
    registerChatGateway(io, socket);
    registerTravelGateway(io, socket);

    socket.on(SocketEvents.DISCONNECT, (reason: string) => {
      logger.info(`[WebSocket] Cliente desconectado: ${user.userId} (${reason})`);
    });
  });
}

export * from './types';
