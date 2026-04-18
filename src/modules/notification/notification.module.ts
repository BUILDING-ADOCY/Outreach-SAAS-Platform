import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QueueModule } from '../../infrastructure/queue/queue.module';
import { NotificationController } from './notification.controller';
import { AppNotification } from './entities/app-notification.entity';
import { NotificationDelivery } from './entities/notification-delivery.entity';
import { ConsoleNotificationProvider } from './providers/console-notification.provider';
import { NOTIFICATION_PROVIDER } from './providers/notification-provider.interface';
import { NotificationService } from './notification.service';
import { NotificationWorkerService } from './notification.worker.service';

@Module({
  imports: [
    QueueModule,
    TypeOrmModule.forFeature([AppNotification, NotificationDelivery]),
  ],
  controllers: [NotificationController],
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
