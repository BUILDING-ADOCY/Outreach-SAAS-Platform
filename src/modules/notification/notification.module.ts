import { Module } from '@nestjs/common';
import { QueueModule } from '../../infrastructure/queue/queue.module';
import { ConsoleNotificationProvider } from './providers/console-notification.provider';
import { NOTIFICATION_PROVIDER } from './providers/notification-provider.interface';
import { NotificationService } from './notification.service';
import { NotificationWorkerService } from './notification.worker.service';

@Module({
  imports: [QueueModule],
  providers: [
    NotificationService,
    NotificationWorkerService,
    ConsoleNotificationProvider,
    {
      provide: NOTIFICATION_PROVIDER,
      useExisting: ConsoleNotificationProvider,
    },
  ],
  exports: [NotificationService],
})
export class NotificationModule {}
