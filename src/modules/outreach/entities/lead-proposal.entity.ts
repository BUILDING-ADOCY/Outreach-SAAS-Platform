import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { LeadPackageTier } from '../../../common/enums/lead-package-tier.enum';
import { LeadProposalStatus } from '../../../common/enums/lead-proposal-status.enum';
import { Lead } from './lead.entity';

@Entity('outreach_lead_proposals')
export class LeadProposal {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  leadId: string;

  @ManyToOne(() => Lead, (lead) => lead.proposals, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'leadId' })
  lead: Lead;

  @Column({
    type: 'enum',
    enum: LeadPackageTier,
  })
  packageTier: LeadPackageTier;

  @Column({
    type: 'enum',
    enum: LeadProposalStatus,
    default: LeadProposalStatus.DRAFT,
  })
  status: LeadProposalStatus;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  price: number | null;

  @Column({ type: 'text', nullable: true })
  summary: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  sentAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  respondedAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date | null;
}
