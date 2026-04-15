import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('audit_logs')
@Index(['bakeryId', 'createdAt'])
@Index(['correlationId'])
@Index(['actorIdentityUserId', 'createdAt'])
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid', { nullable: true })
  bakeryId: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  actorIdentityUserId: string | null;

  @Column({ type: 'varchar', length: 160, nullable: true })
  actorEmail: string | null;

  @Column({ type: 'varchar', length: 120 })
  action: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  entityType: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  entityId: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  correlationId: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  ipAddress: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  userAgent: string | null;

  @Column({ type: 'jsonb', nullable: true })
  beforeSnapshot: Record<string, unknown> | null;

  @Column({ type: 'jsonb', nullable: true })
  afterSnapshot: Record<string, unknown> | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown> | null;

  @CreateDateColumn()
  createdAt: Date;
}
