import { Server } from 'socket.io';
import { ISocketService } from '../../../application/interfaces/ISocketService';
import { logger } from '../../../shared/utils/logger';

export class SocketService implements ISocketService {
  private io: Server | null = null;

  setServer(io: Server): void {
    this.io = io;
  }

  emitToUser<T = unknown>(userId: string, event: string, payload: T): void {
    if (!this.io) {
      logger.warn(
        `[SocketService] Intento de emitir evento "${event}" a usuario ${userId} sin servidor WebSocket inicializado`,
      );
      return;
    }
    this.io.to(`user:${userId}`).emit(event, payload);
  }

  emitToRoom<T = unknown>(roomId: string, event: string, payload: T): void {
    if (!this.io) {
      logger.warn(
        `[SocketService] Intento de emitir evento "${event}" a sala ${roomId} sin servidor WebSocket inicializado`,
      );
      return;
    }
    this.io.to(roomId).emit(event, payload);
  }

  broadcast<T = unknown>(event: string, payload: T): void {
    if (!this.io) {
      logger.warn(
        `[SocketService] Intento de broadcast para evento "${event}" sin servidor WebSocket inicializado`,
      );
      return;
    }
    this.io.emit(event, payload);
  }
}
