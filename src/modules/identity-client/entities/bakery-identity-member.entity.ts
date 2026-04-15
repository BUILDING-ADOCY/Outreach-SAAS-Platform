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
import { Bakery } from '../../bakery/entities/bakery.entity';

@Entity('bakery_identity_members')
@Index(['bakeryId', 'identityUserId'], { unique: true })
export class BakeryIdentityMember {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  bakeryId: string;

  @ManyToOne(() => Bakery, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'bakeryId' })
  bakery: Bakery;

  @Column({ length: 64 })
  identityOrganizationId: string;

  @Column({ length: 64 })
  identityUserId: string;

  @Column({ length: 160 })
  email: string;

  @Column({ length: 64 })
  role: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  invitedByIdentityUserId: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  lastSyncedAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
