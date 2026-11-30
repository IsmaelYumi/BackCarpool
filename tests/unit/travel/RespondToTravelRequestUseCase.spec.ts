import { RespondToTravelRequestUseCase } from '../../../src/application/use-cases/travel/RespondToTravelRequestUseCase';
import { ITravelRepository } from '../../../src/domain/repositories/ITravelRepository';
import { ITravelRequestRepository } from '../../../src/domain/repositories/ITravelRequestRepository';
import { Travel } from '../../../src/domain/entities/Travel';
import { TravelRequest } from '../../../src/domain/entities/TravelRequest';

const makeTravel = () =>
  Travel.reconstitute({
    id: 'travel_1',
    driverId: 'driver_1',
    vehicleId: 'vehicle_1',
    origin: 'ESPOL',
    destination: 'Prosperina',
    departureTime: new Date(Date.now() + 86_400_000),
    availableSeats: 2,
    pricePerSeat: 1.5,
    status: 'active',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

const makeRequest = (status = 'pending', travelId = 'travel_1') =>
  TravelRequest.create({
    id: 'request_1',
    travelId,
    passengerId: 'passenger_1',
    status,
    requestedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  });

describe('RespondToTravelRequestUseCase', () => {
  const travelRepository: jest.Mocked<ITravelRepository> = {
    create: jest.fn(),
    findById: jest.fn(),
    findAvailable: jest.fn(),
    updateStatus: jest.fn(),
    updateSeats: jest.fn(),
    softDelete: jest.fn(),
    findByUserId: jest.fn(),
  };

  const travelRequestRepository: jest.Mocked<ITravelRequestRepository> = {
    create: jest.fn(),
    findById: jest.fn(),
    findByTravelId: jest.fn(),
    findPendingByTravelAndPassenger: jest.fn(),
    updateStatus: jest.fn(),
    findByPassengerId: jest.fn(),
  };

  const useCase = new RespondToTravelRequestUseCase(
    travelRepository,
    travelRequestRepository,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('debe fallar cuando el viaje no existe', async () => {
    travelRepository.findById.mockResolvedValue(null);

    const result = await useCase.execute(
      'driver_1',
      'travel_1',
      'request_1',
      { status: 'confirmed' },
    );

    expect(result.isFailure).toBe(true);
    expect(result.error.statusCode).toBe(404);
  });

  it('debe fallar cuando el usuario no es el conductor del viaje', async () => {
    travelRepository.findById.mockResolvedValue(makeTravel());

    const result = await useCase.execute(
      'driver_2',
      'travel_1',
      'request_1',
      { status: 'confirmed' },
    );

    expect(result.isFailure).toBe(true);
    expect(result.error.code).toBe('FORBIDDEN');
    expect(result.error.statusCode).toBe(403);
  });

  it('debe fallar cuando la solicitud no existe o no pertenece al viaje', async () => {
    travelRepository.findById.mockResolvedValue(makeTravel());
    travelRequestRepository.findById.mockResolvedValue(
      makeRequest('pending', 'travel_other'),
    );

    const result = await useCase.execute(
      'driver_1',
      'travel_1',
      'request_1',
      { status: 'confirmed' },
    );

    expect(result.isFailure).toBe(true);
    expect(result.error.code).toBe('REQUEST_NOT_FOUND');
    expect(result.error.statusCode).toBe(404);
  });

  it('debe fallar cuando la solicitud ya fue procesada', async () => {
    travelRepository.findById.mockResolvedValue(makeTravel());
    travelRequestRepository.findById.mockResolvedValue(
      makeRequest('confirmed'),
    );

    const result = await useCase.execute(
      'driver_1',
      'travel_1',
      'request_1',
      { status: 'confirmed' },
    );

    expect(result.isFailure).toBe(true);
    expect(result.error.code).toBe('REQUEST_ALREADY_PROCESSED');
    expect(result.error.statusCode).toBe(409);
  });

  it('debe confirmar la solicitud sin volver a descontar asientos', async () => {
    travelRepository.findById.mockResolvedValue(makeTravel());
    travelRequestRepository.findById.mockResolvedValue(makeRequest());
    travelRequestRepository.updateStatus.mockResolvedValue(
      makeRequest('confirmed'),
    );

    const result = await useCase.execute(
      'driver_1',
      'travel_1',
      'request_1',
      { status: 'confirmed' },
    );

    expect(result.isSuccess).toBe(true);
    expect(travelRequestRepository.updateStatus).toHaveBeenCalledWith(
      'request_1',
      'confirmed',
      'confirmedAt',
    );
    expect(travelRepository.updateSeats).not.toHaveBeenCalled();
  });

  it('debe rechazar la solicitud y liberar el asiento reservado', async () => {
    const travel = makeTravel();
    travelRepository.findById.mockResolvedValue(travel);
    travelRequestRepository.findById.mockResolvedValue(makeRequest());
    travelRequestRepository.updateStatus.mockResolvedValue(
      makeRequest('rejected'),
    );
    travelRepository.updateSeats.mockResolvedValue(travel);

    const result = await useCase.execute(
      'driver_1',
      'travel_1',
      'request_1',
      { status: 'rejected' },
    );

    expect(result.isSuccess).toBe(true);
    expect(travelRequestRepository.updateStatus).toHaveBeenCalledWith(
      'request_1',
      'rejected',
      'rejectedAt',
    );
    expect(travelRepository.updateSeats).toHaveBeenCalledWith(
      'travel_1',
      travel.availableSeats + 1,
    );
  });
});
