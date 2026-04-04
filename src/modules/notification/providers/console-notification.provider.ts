import { Injectable, Logger } from '@nestjs/common';
import {
  NotificationMessage,
  NotificationProvider,
} from './notification-provider.interface';

@Injectable()
export class ConsoleNotificationProvider implements NotificationProvider {
  private readonly logger = new Logger(ConsoleNotificationProvider.name);

  send(message: NotificationMessage): Promise<void> {
    this.logger.log(
      `Sending notification to ${message.to} | ${message.subject} | ${message.text}`,
    );
    return Promise.resolve();
  }
}
