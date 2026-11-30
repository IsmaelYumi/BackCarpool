import { Socket } from 'socket.io';
import { AuthTokenPayload } from '../../application/interfaces/IAuthService';

export interface AuthenticatedSocket extends Socket {
  data: {
    user: AuthTokenPayload;
  };
}

export const SocketEvents = {
  // Conexión
  CONNECTION: 'connection',
  DISCONNECT: 'disconnect',

  // Chat
  CHAT_JOIN: 'chat:join',
  CHAT_LEAVE: 'chat:leave',
  CHAT_TYPING: 'chat:typing',
  CHAT_USER_TYPING: 'chat:user_typing',
  CHAT_NEW_MESSAGE: 'chat:new_message',

  // Viaje / Tracking en tiempo real
  TRAVEL_JOIN: 'travel:join',
  TRAVEL_LEAVE: 'travel:leave',
  TRAVEL_LOCATION_UPDATE: 'travel:location_update',
  TRAVEL_DRIVER_LOCATION: 'travel:driver_location',
  TRAVEL_STATUS_CHANGED: 'travel:status_changed',
} as const;

export interface DriverLocationPayload {
  travelId: string;
  latitude: number;
  longitude: number;
  heading?: number;
  speed?: number;
  updatedAt?: string;
}

export interface ChatTypingPayload {
  chatId: string;
  isTyping: boolean;
}
