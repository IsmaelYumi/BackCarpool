import { Server } from 'socket.io';
import { AuthenticatedSocket, DriverLocationPayload, SocketEvents } from '../types';
import { logger } from '../../../shared/utils/logger';

export function registerTravelGateway(_io: Server, socket: AuthenticatedSocket): void {
  const user = socket.data.user;

  socket.on(SocketEvents.TRAVEL_JOIN, ({ travelId }: { travelId: string }) => {
    if (!travelId) return;

    const roomName = `travel:${travelId}`;
    socket.join(roomName);
    logger.info(`[TravelGateway] Usuario ${user.userId} se unió al seguimiento del viaje ${roomName}`);
  });
  socket.on(SocketEvents.TRAVEL_LEAVE, ({ travelId }: { travelId: string }) => {
    if (!travelId) return;

    const roomName = `travel:${travelId}`;
    socket.leave(roomName);
    logger.info(`[TravelGateway] Usuario ${user.userId} salió del seguimiento del viaje ${roomName}`);
  });

  socket.on(SocketEvents.TRAVEL_LOCATION_UPDATE, (payload: DriverLocationPayload) => {
    if (!payload?.travelId || typeof payload.latitude !== 'number' || typeof payload.longitude !== 'number') {
      return;
    }

    const roomName = `travel:${payload.travelId}`;
    const locationData: DriverLocationPayload = {
      travelId: payload.travelId,
      latitude: payload.latitude,
      longitude: payload.longitude,
      heading: payload.heading,
      speed: payload.speed,
      updatedAt: new Date().toISOString(),
    };

    // Reenviar coordenadas a todos los pasajeros conectados a la sala del viaje
    socket.to(roomName).emit(SocketEvents.TRAVEL_DRIVER_LOCATION, locationData);
  });
}
