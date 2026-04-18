import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Job } from 'bullmq';
import { APP_QUEUE_NAMES } from '../../infrastructure/queue/queue.constants';
import { AppQueueService } from '../../infrastructure/queue/queue.service';
import { NotificationMessage } from './providers/notification-provider.interface';
import { NotificationService } from './notification.service';

type NotificationJob = {
  deliveryId?: string;
  message: NotificationMessage;
};

@Injectable()
export class NotificationWorkerService implements OnModuleInit {
  constructor(
    private readonly configService: ConfigService,
    private readonly queueService: AppQueueService,
    private readonly notificationService: NotificationService,
  ) {}

  onModuleInit(): void {
    if (!this.configService.get<boolean>('queue.workersEnabled', true)) {
      return;
    }

    this.queueService.createWorker(
      APP_QUEUE_NAMES.NOTIFICATIONS,
      async (job: Job<NotificationJob>) => {
        await this.notificationService.deliver(
          job.data.message,
          job.data.deliveryId,
        );
      },
      3,
    );
  }
}
