export interface NotificationMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface NotificationProvider {
  send(message: NotificationMessage): Promise<void>;
}

export const NOTIFICATION_PROVIDER = 'NOTIFICATION_PROVIDER';
