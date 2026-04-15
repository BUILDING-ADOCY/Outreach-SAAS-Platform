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
import { SyncJobStatus } from '../../../common/enums/sync-job-status.enum';
import { Bakery } from '../../bakery/entities/bakery.entity';
import { PosConnection } from './pos-connection.entity';

@Entity('sync_jobs')
@Index(['bakeryId', 'connectionId', 'status'])
export class SyncJob {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  bakeryId: string;

  @ManyToOne(() => Bakery, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'bakeryId' })
  bakery: Bakery;

  @Column('uuid')
  connectionId: string;

  @ManyToOne(() => PosConnection, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'connectionId' })
  connection: PosConnection;

  @Column({ type: 'varchar', length: 120 })
  jobType: string;

  @Column({
    type: 'enum',
    enum: SyncJobStatus,
    default: SyncJobStatus.PENDING,
  })
  status: SyncJobStatus;

  @Column({ type: 'int', default: 0 })
  attempts: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  lastError: string | null;

  @Column({ type: 'jsonb', nullable: true })
  payload: Record<string, unknown> | null;

  @Column({ type: 'timestamptz', nullable: true })
  startedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  completedAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
