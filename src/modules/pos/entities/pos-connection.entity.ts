import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { PosConnectionStatus } from '../../../common/enums/pos-connection-status.enum';
import { PosProvider } from '../../../common/enums/pos-provider.enum';
import { Bakery } from '../../bakery/entities/bakery.entity';

@Entity('pos_connections')
@Index(['bakeryId', 'provider'])
export class PosConnection {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  bakeryId: string;

  @ManyToOne(() => Bakery, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'bakeryId' })
  bakery: Bakery;

  @Column({
    type: 'enum',
    enum: PosProvider,
  })
  provider: PosProvider;

  @Column({ type: 'varchar', length: 160 })
  displayName: string;

  @Column({
    type: 'enum',
    enum: PosConnectionStatus,
    default: PosConnectionStatus.ACTIVE,
  })
  status: PosConnectionStatus;

  @Column({ type: 'jsonb', nullable: true })
  credentials: Record<string, unknown> | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  scopes: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  lastSyncedAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
