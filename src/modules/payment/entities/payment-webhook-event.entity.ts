import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { PaymentProvider } from '../../../common/enums/payment-provider.enum';

export type PaymentWebhookProcessingStatus =
  | 'RECEIVED'
  | 'PROCESSED'
  | 'FAILED'
  | 'IGNORED';

@Entity('payment_webhook_events')
@Index(['provider', 'externalEventId'], { unique: true })
@Index(['processingStatus', 'createdAt'])
export class PaymentWebhookEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: PaymentProvider,
  })
  provider: PaymentProvider;

  @Column({ type: 'varchar', length: 128 })
  externalEventId: string;

  @Column({ type: 'varchar', length: 160 })
  eventType: string;

  @Column('uuid', { nullable: true })
  bakeryId: string | null;

  @Column('uuid', { nullable: true })
  paymentId: string | null;

  @Column({ default: false })
  signatureVerified: boolean;

  @Column({ type: 'varchar', length: 16 })
  processingStatus: PaymentWebhookProcessingStatus;

  @Column({ type: 'varchar', length: 255, nullable: true })
  errorMessage: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  correlationId: string | null;

  @Column({ type: 'jsonb' })
  payload: Record<string, unknown>;

  @Column({ type: 'timestamptz', nullable: true })
  processedAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
