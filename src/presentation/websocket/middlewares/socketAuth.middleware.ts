import { Socket } from 'socket.io';
import { IAuthService } from '../../../application/interfaces/IAuthService';
import { logger } from '../../../shared/utils/logger';

export function createSocketAuthMiddleware(authService: IAuthService) {
  return (socket: Socket, next: (err?: Error) => void): void => {
    try {
      const authHeader =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization;

      if (!authHeader) {
        logger.warn(`[SocketAuth] Conexión rechazada: token no proporcionado (Socket ID: ${socket.id})`);
        return next(new Error('AUTHENTICATION_ERROR: Token no proporcionado'));
      }

      const token = authHeader.startsWith('Bearer ')
        ? authHeader.slice(7)
        : authHeader;

      const payload = authService.verifyAccessToken(token);

      socket.data.user = {
        userId: payload.userId,
        email: payload.email,
        role: payload.role,
        isDriver: payload.isDriver,
        isVerified: payload.isVerified,
      };

      next();
    } catch {
      logger.warn(`[SocketAuth] Conexión rechazada: token inválido o expirado (Socket ID: ${socket.id})`);
      next(new Error('AUTHENTICATION_ERROR: Token inválido o expirado'));
    }
  };
}
