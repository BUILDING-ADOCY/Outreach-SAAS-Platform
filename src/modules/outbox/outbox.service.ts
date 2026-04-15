import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DomainEventStatus } from '../../common/enums/domain-event-status.enum';
import { DomainEvent } from './entities/domain-event.entity';

@Injectable()
export class OutboxService {
  constructor(
    @InjectRepository(DomainEvent)
    private readonly domainEventRepository: Repository<DomainEvent>,
  ) {}

  async recordEvent(input: {
    bakeryId?: string | null;
    eventName: string;
    payload: Record<string, unknown>;
  }): Promise<DomainEvent> {
    return this.domainEventRepository.save(
      this.domainEventRepository.create({
        bakeryId: input.bakeryId ?? null,
        eventName: input.eventName,
        payload: input.payload,
        status: DomainEventStatus.PENDING,
        attempts: 0,
      }),
    );
  }
}
