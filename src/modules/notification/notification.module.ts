import { Module } from '@nestjs/common';
import { ConsoleNotificationProvider } from './providers/console-notification.provider';
import { NOTIFICATION_PROVIDER } from './providers/notification-provider.interface';
import { NotificationService } from './notification.service';

@Module({
  providers: [
    NotificationService,
    ConsoleNotificationProvider,
    {
      provide: NOTIFICATION_PROVIDER,
      useExisting: ConsoleNotificationProvider,
    },
  ],
  exports: [NotificationService],
})
export class NotificationModule {}
