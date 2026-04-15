import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export type IdempotencyRecordStatus = 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';

@Entity('idempotency_keys')
@Index(['scope', 'idempotencyKey'], { unique: true })
@Index(['expiresAt'])
export class IdempotencyKeyRecord {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid', { nullable: true })
  bakeryId: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  actorIdentityUserId: string | null;

  @Column({ type: 'varchar', length: 120 })
  scope: string;

  @Column({ type: 'varchar', length: 120 })
  idempotencyKey: string;

  @Column({ type: 'varchar', length: 128 })
  requestHash: string;

  @Column({ type: 'varchar', length: 10 })
  requestMethod: string;

  @Column({ type: 'varchar', length: 255 })
  requestPath: string;

  @Column({ type: 'varchar', length: 16 })
  status: IdempotencyRecordStatus;

  @Column({ type: 'int', nullable: true })
  responseStatusCode: number | null;

  @Column({ type: 'jsonb', nullable: true })
  responseBody: Record<string, unknown> | null;

  @Column({ type: 'jsonb', nullable: true })
  errorBody: Record<string, unknown> | null;

  @Column({ type: 'timestamptz', nullable: true })
  completedAt: Date | null;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
