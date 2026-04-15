import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { PaymentProvider } from '../../../common/enums/payment-provider.enum';
import { Bakery } from './bakery.entity';

@Entity('bakery_settings')
@Index(['bakeryId'], { unique: true })
export class BakerySettings {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  bakeryId: string;

  @OneToOne(() => Bakery, (bakery) => bakery.settings, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'bakeryId' })
  bakery: Bakery;

  @Column({ length: 3, default: 'USD' })
  currency: string;

  @Column({ length: 64, default: 'UTC' })
  timezone: string;

  @Column({ length: 10, default: 'ORD' })
  orderPrefix: string;

  @Column({ default: true })
  allowOnlineOrders: boolean;

  @Column({ default: true })
  allowCashOnDelivery: boolean;

  @Column({
    type: 'enum',
    enum: PaymentProvider,
    default: PaymentProvider.STRIPE,
  })
  defaultPaymentProvider: PaymentProvider;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0 })
  taxRate: number;

  @Column({ type: 'timestamptz', nullable: true })
  paymentAccountConfiguredAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
