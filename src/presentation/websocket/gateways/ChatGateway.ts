import { Server } from 'socket.io';
import { AuthenticatedSocket, ChatTypingPayload, SocketEvents } from '../types';
import { logger } from '../../../shared/utils/logger';

export function registerChatGateway(_io: Server, socket: AuthenticatedSocket): void {
  const user = socket.data.user;

  socket.on(SocketEvents.CHAT_JOIN, ({ chatId }: { chatId: string }) => {
    if (!chatId) return;

    const roomName = `chat:${chatId}`;
    socket.join(roomName);
    logger.info(`[ChatGateway] Usuario ${user.userId} se unió a la sala ${roomName}`);
  });

  socket.on(SocketEvents.CHAT_LEAVE, ({ chatId }: { chatId: string }) => {
    if (!chatId) return;

    const roomName = `chat:${chatId}`;
    socket.leave(roomName);
    logger.info(`[ChatGateway] Usuario ${user.userId} salió de la sala ${roomName}`);
  });

  socket.on(SocketEvents.CHAT_TYPING, (payload: ChatTypingPayload) => {
    if (!payload?.chatId) return;

    const roomName = `chat:${payload.chatId}`;
    socket.to(roomName).emit(SocketEvents.CHAT_USER_TYPING, {
      chatId: payload.chatId,
      userId: user.userId,
      isTyping: !!payload.isTyping,
    });
  });
}
