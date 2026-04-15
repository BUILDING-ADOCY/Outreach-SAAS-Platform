import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { DigitalPresenceStatus } from '../../../common/enums/digital-presence-status.enum';
import { LeadPriority } from '../../../common/enums/lead-priority.enum';
import { LeadProposalStatus } from '../../../common/enums/lead-proposal-status.enum';
import { LeadSource } from '../../../common/enums/lead-source.enum';
import { LeadStatus } from '../../../common/enums/lead-status.enum';
import { Bakery } from '../../bakery/entities/bakery.entity';
import { LeadActivity } from './lead-activity.entity';
import { LeadProposal } from './lead-proposal.entity';

@Entity('outreach_leads')
@Index(['bakeryId', 'status'])
@Index(['bakeryId', 'priority'])
export class Lead {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  bakeryId: string;

  @ManyToOne(() => Bakery, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'bakeryId' })
  bakery: Bakery;

  @Column({ length: 160 })
  bakeryName: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  contactName: string | null;

  @Column({ type: 'varchar', length: 160, nullable: true })
  email: string | null;

  @Column({ type: 'varchar', length: 32, nullable: true })
  phone: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  websiteUrl: string | null;

  @Column({ type: 'jsonb', nullable: true })
  socialLinks: Record<string, string> | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  city: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  state: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  country: string | null;

  @Column({
    type: 'enum',
    enum: DigitalPresenceStatus,
    default: DigitalPresenceStatus.NO_WEBSITE,
  })
  digitalStatus: DigitalPresenceStatus;

  @Column({
    type: 'enum',
    enum: LeadStatus,
    default: LeadStatus.NEW,
  })
  status: LeadStatus;

  @Column({
    type: 'enum',
    enum: LeadSource,
    default: LeadSource.MANUAL,
  })
  source: LeadSource;

  @Column({
    type: 'enum',
    enum: LeadPriority,
    default: LeadPriority.MEDIUM,
  })
  priority: LeadPriority;

  @Column({ type: 'varchar', length: 120, nullable: true })
  assignedRep: string | null;

  @Column({ type: 'text', nullable: true })
  websiteAuditSummary: string | null;

  @Column({ type: 'int', default: 0 })
  opportunityScore: number;

  @Column({ type: 'simple-array', nullable: true })
  tags: string[] | null;

  @Column({
    type: 'enum',
    enum: LeadProposalStatus,
    nullable: true,
  })
  proposalStatus: LeadProposalStatus | null;

  @Column({ type: 'timestamptz', nullable: true })
  lastContactedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  lastActivityAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  nextFollowUpAt: Date | null;

  @OneToMany(() => LeadActivity, (activity) => activity.lead)
  activities: LeadActivity[];

  @OneToMany(() => LeadProposal, (proposal) => proposal.lead)
  proposals: LeadProposal[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date | null;
}
