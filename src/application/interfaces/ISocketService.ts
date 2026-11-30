export interface ISocketService {
  emitToUser<T = unknown>(userId: string, event: string, payload: T): void;
  emitToRoom<T = unknown>(roomId: string, event: string, payload: T): void;
  broadcast<T = unknown>(event: string, payload: T): void;
}
