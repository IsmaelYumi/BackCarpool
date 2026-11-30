import { Result } from '../../../shared/core/Result';
import { Travel } from '../../../domain/entities/Travel';
import { TravelRequest } from '../../../domain/entities/TravelRequest';
import { ITravelRepository } from '../../../domain/repositories/ITravelRepository';
import { ITravelRequestRepository } from '../../../domain/repositories/ITravelRequestRepository';

export interface MyRequestItem {
  request: TravelRequest;
  travel: Travel;
}

export class GetMyRequestsUseCase {
  constructor(
    private readonly travelRepository: ITravelRepository,
    private readonly travelRequestRepository: ITravelRequestRepository,
  ) {}

  async execute(userId: string): Promise<Result<MyRequestItem[]>> {
    const requests =
      await this.travelRequestRepository.findByPassengerId(userId);

    const items: MyRequestItem[] = [];

    for (const request of requests) {
      const travel = await this.travelRepository.findById(request.travelId);

      if (travel) {
        items.push({ request, travel });
      }
    }

    return Result.ok(items);
  }
}
