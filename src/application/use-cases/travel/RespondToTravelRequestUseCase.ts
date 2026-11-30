import { AppError } from '../../../shared/core/AppError';
import { Result } from '../../../shared/core/Result';
import { ErrorMessages } from '../../../shared/constants/errorMessages';
import { HttpStatus } from '../../../shared/constants/statusCodes';
import { TravelNotFoundException } from '../../../domain/exceptions/TravelNotFoundException';
import { TravelRequest } from '../../../domain/entities/TravelRequest';
import { ITravelRepository } from '../../../domain/repositories/ITravelRepository';
import { ITravelRequestRepository } from '../../../domain/repositories/ITravelRequestRepository';
import { UpdateTravelRequestStatusDTO } from '../../dtos/travel/UpdateTravelRequestStatusDTO';

export class RespondToTravelRequestUseCase {
  constructor(
    private readonly travelRepository: ITravelRepository,
    private readonly travelRequestRepository: ITravelRequestRepository,
  ) {}

  async execute(
    driverId: string,
    travelId: string,
    requestId: string,
    dto: UpdateTravelRequestStatusDTO,
  ): Promise<Result<TravelRequest>> {
    const travel = await this.travelRepository.findById(travelId);

    if (!travel) {
      return Result.fail(new TravelNotFoundException());
    }

    if (travel.driverId !== driverId) {
      return Result.fail(
        new AppError(
          'FORBIDDEN',
          ErrorMessages.FORBIDDEN,
          HttpStatus.FORBIDDEN,
        ),
      );
    }

    const request = await this.travelRequestRepository.findById(requestId);

    if (!request || request.travelId !== travel.id) {
      return Result.fail(
        new AppError(
          'REQUEST_NOT_FOUND',
          ErrorMessages.REQUEST_NOT_FOUND,
          HttpStatus.NOT_FOUND,
        ),
      );
    }

    if (request.status !== 'pending') {
      return Result.fail(
        new AppError(
          'REQUEST_ALREADY_PROCESSED',
          ErrorMessages.REQUEST_ALREADY_PROCESSED,
          HttpStatus.CONFLICT,
        ),
      );
    }

    if (dto.status === 'confirmed') {
      const confirmed = await this.travelRequestRepository.updateStatus(
        requestId,
        'confirmed',
        'confirmedAt',
      );

      return Result.ok(confirmed);
    }

    const rejected = await this.travelRequestRepository.updateStatus(
      requestId,
      'rejected',
      'rejectedAt',
    );

    await this.travelRepository.updateSeats(
      travel.id,
      travel.availableSeats + 1,
    );

    return Result.ok(rejected);
  }
}
