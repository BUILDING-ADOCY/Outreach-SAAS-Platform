import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThanOrEqual, Repository } from 'typeorm';
import { LeadActivityType } from '../../common/enums/lead-activity-type.enum';
import { LeadPriority } from '../../common/enums/lead-priority.enum';
import { LeadProposalStatus } from '../../common/enums/lead-proposal-status.enum';
import { LeadSource } from '../../common/enums/lead-source.enum';
import { LeadStatus } from '../../common/enums/lead-status.enum';
import { CreateLeadActivityDto } from './dto/create-lead-activity.dto';
import { CreateLeadDto } from './dto/create-lead.dto';
import { CreateLeadProposalDto } from './dto/create-lead-proposal.dto';
import { ListLeadsDto } from './dto/list-leads.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';
import { UpdateLeadProposalDto } from './dto/update-lead-proposal.dto';
import { LeadActivity } from './entities/lead-activity.entity';
import { LeadProposal } from './entities/lead-proposal.entity';
import { Lead } from './entities/lead.entity';

@Injectable()
export class OutreachService {
  constructor(
    @InjectRepository(Lead)
    private readonly leadRepository: Repository<Lead>,
    @InjectRepository(LeadActivity)
    private readonly leadActivityRepository: Repository<LeadActivity>,
    @InjectRepository(LeadProposal)
    private readonly leadProposalRepository: Repository<LeadProposal>,
  ) {}

  async getDashboard(bakeryId: string) {
    const now = new Date();
    const baseWhere = {
      bakeryId,
    };

    const [
      totalLeads,
      contacted,
      replied,
      qualified,
      proposalSent,
      won,
      lost,
      followUpDue,
    ] = await Promise.all([
      this.leadRepository.count({ where: baseWhere }),
      this.leadRepository.count({
        where: {
          ...baseWhere,
          status: LeadStatus.CONTACTED,
        },
      }),
      this.leadRepository.count({
        where: {
          ...baseWhere,
          status: LeadStatus.REPLIED,
        },
      }),
      this.leadRepository.count({
        where: {
          ...baseWhere,
          status: LeadStatus.QUALIFIED,
        },
      }),
      this.leadRepository.count({
        where: {
          ...baseWhere,
          status: LeadStatus.PROPOSAL_SENT,
        },
      }),
      this.leadRepository.count({
        where: {
          ...baseWhere,
          status: LeadStatus.WON,
        },
      }),
      this.leadRepository.count({
        where: {
          ...baseWhere,
          status: LeadStatus.LOST,
        },
      }),
      this.leadRepository.count({
        where: {
          ...baseWhere,
          nextFollowUpAt: LessThanOrEqual(now),
        },
      }),
    ]);

    return {
      totalLeads,
      contacted,
      replied,
      qualified,
      proposalSent,
      won,
      lost,
      followUpDue,
    };
  }

  async listLeads(bakeryId: string, query: ListLeadsDto): Promise<Lead[]> {
    const qb = this.leadRepository
      .createQueryBuilder('lead')
      .leftJoinAndSelect(
        'lead.proposals',
        'proposal',
        'proposal.deletedAt IS NULL',
      )
      .where('lead.bakeryId = :bakeryId', { bakeryId })
      .andWhere('lead.deletedAt IS NULL');

    if (query.status) {
      qb.andWhere('lead.status = :status', {
        status: query.status,
      });
    }

    if (query.priority) {
      qb.andWhere('lead.priority = :priority', {
        priority: query.priority,
      });
    }

    if (query.source) {
      qb.andWhere('lead.source = :source', {
        source: query.source,
      });
    }

    if (query.followUpDue) {
      qb.andWhere('lead.nextFollowUpAt IS NOT NULL');
      qb.andWhere('lead.nextFollowUpAt <= :now', {
        now: new Date().toISOString(),
      });
    }

    if (query.search) {
      qb.andWhere(
        `(LOWER(lead.bakeryName) LIKE :search OR LOWER(COALESCE(lead.contactName, '')) LIKE :search OR LOWER(COALESCE(lead.email, '')) LIKE :search OR LOWER(COALESCE(lead.phone, '')) LIKE :search OR LOWER(COALESCE(lead.city, '')) LIKE :search OR LOWER(COALESCE(lead.state, '')) LIKE :search)`,
        {
          search: `%${query.search.trim().toLowerCase()}%`,
        },
      );
    }

    qb.orderBy('lead.nextFollowUpAt', 'ASC', 'NULLS LAST')
      .addOrderBy('lead.lastActivityAt', 'DESC', 'NULLS LAST')
      .addOrderBy('lead.createdAt', 'DESC');

    return qb.getMany();
  }

  async getLeadById(bakeryId: string, leadId: string): Promise<Lead> {
    const lead = await this.leadRepository.findOne({
      where: {
        id: leadId,
        bakeryId,
      },
      relations: {
        activities: true,
        proposals: true,
      },
    });

    if (!lead) {
      throw new NotFoundException('Lead not found');
    }

    lead.activities = [...lead.activities].sort(
      (left, right) =>
        new Date(right.occurredAt).getTime() -
        new Date(left.occurredAt).getTime(),
    );
    lead.proposals = [...lead.proposals].sort(
      (left, right) =>
        new Date(right.createdAt).getTime() -
        new Date(left.createdAt).getTime(),
    );

    return lead;
  }

  async createLead(
    bakeryId: string,
    actorName: string,
    dto: CreateLeadDto,
  ): Promise<Lead> {
    const lead = await this.leadRepository.save(
      this.leadRepository.create({
        bakeryId,
        bakeryName: dto.bakeryName.trim(),
        contactName: dto.contactName?.trim() ?? null,
        email: dto.email?.trim().toLowerCase() ?? null,
        phone: dto.phone?.trim() ?? null,
        websiteUrl: dto.websiteUrl ?? null,
        socialLinks: dto.socialLinks ?? null,
        city: dto.city?.trim() ?? null,
        state: dto.state?.trim() ?? null,
        country: dto.country?.trim() ?? null,
        digitalStatus: dto.digitalStatus,
        status: dto.status ?? LeadStatus.NEW,
        source: dto.source ?? LeadSource.MANUAL,
        priority: dto.priority ?? LeadPriority.MEDIUM,
        assignedRep: dto.assignedRep?.trim() ?? actorName,
        websiteAuditSummary: dto.websiteAuditSummary?.trim() ?? null,
        opportunityScore: dto.opportunityScore ?? 0,
        tags: dto.tags?.map((tag) => tag.trim()).filter(Boolean) ?? [],
        nextFollowUpAt: dto.nextFollowUpAt
          ? new Date(dto.nextFollowUpAt)
          : null,
        proposalStatus: null,
      }),
    );

    await this.createLeadActivity(bakeryId, lead.id, null, actorName, {
      type: LeadActivityType.NOTE,
      summary: 'Lead created',
      details: 'Initial outreach lead record created from the admin UI.',
    });

    return this.getLeadById(bakeryId, lead.id);
  }

  async updateLead(
    bakeryId: string,
    leadId: string,
    dto: UpdateLeadDto,
  ): Promise<Lead> {
    const lead = await this.getLeadById(bakeryId, leadId);

    if (dto.bakeryName !== undefined) {
      lead.bakeryName = dto.bakeryName.trim();
    }

    if (dto.contactName !== undefined) {
      lead.contactName = dto.contactName?.trim() ?? null;
    }

    if (dto.email !== undefined) {
      lead.email = dto.email?.trim().toLowerCase() ?? null;
    }

    if (dto.phone !== undefined) {
      lead.phone = dto.phone?.trim() ?? null;
    }

    if (dto.websiteUrl !== undefined) {
      lead.websiteUrl = dto.websiteUrl ?? null;
    }

    if (dto.socialLinks !== undefined) {
      lead.socialLinks = dto.socialLinks ?? null;
    }

    if (dto.city !== undefined) {
      lead.city = dto.city?.trim() ?? null;
    }

    if (dto.state !== undefined) {
      lead.state = dto.state?.trim() ?? null;
    }

    if (dto.country !== undefined) {
      lead.country = dto.country?.trim() ?? null;
    }

    if (dto.digitalStatus !== undefined) {
      lead.digitalStatus = dto.digitalStatus;
    }

    if (dto.status !== undefined) {
      lead.status = dto.status;
    }

    if (dto.source !== undefined) {
      lead.source = dto.source;
    }

    if (dto.priority !== undefined) {
      lead.priority = dto.priority;
    }

    if (dto.assignedRep !== undefined) {
      lead.assignedRep = dto.assignedRep?.trim() ?? null;
    }

    if (dto.websiteAuditSummary !== undefined) {
      lead.websiteAuditSummary = dto.websiteAuditSummary?.trim() ?? null;
    }

    if (dto.opportunityScore !== undefined) {
      lead.opportunityScore = dto.opportunityScore;
    }

    if (dto.tags !== undefined) {
      lead.tags = dto.tags.map((tag) => tag.trim()).filter(Boolean);
    }

    if (dto.nextFollowUpAt !== undefined) {
      lead.nextFollowUpAt = dto.nextFollowUpAt
        ? new Date(dto.nextFollowUpAt)
        : null;
    }

    await this.leadRepository.save(lead);
    return this.getLeadById(bakeryId, lead.id);
  }

  async removeLead(bakeryId: string, leadId: string): Promise<void> {
    await this.getLeadById(bakeryId, leadId);
    await Promise.all([
      this.leadActivityRepository.softDelete({
        leadId,
      }),
      this.leadProposalRepository.softDelete({
        leadId,
      }),
      this.leadRepository.softDelete({
        id: leadId,
        bakeryId,
      }),
    ]);
  }

  async createLeadActivity(
    bakeryId: string,
    leadId: string,
    actorUserId: string | null,
    actorName: string | null,
    dto: CreateLeadActivityDto,
  ): Promise<LeadActivity> {
    const lead = await this.getLeadById(bakeryId, leadId);

    const activity = await this.leadActivityRepository.save(
      this.leadActivityRepository.create({
        leadId: lead.id,
        type: dto.type,
        summary: dto.summary.trim(),
        details: dto.details?.trim() ?? null,
        createdByUserId: actorUserId,
        createdByName: actorName,
        occurredAt: dto.occurredAt ? new Date(dto.occurredAt) : new Date(),
      }),
    );

    lead.lastActivityAt = activity.occurredAt;

    if (
      dto.type !== LeadActivityType.NOTE &&
      dto.type !== LeadActivityType.PROPOSAL_SENT
    ) {
      lead.lastContactedAt = activity.occurredAt;

      if (lead.status === LeadStatus.NEW) {
        lead.status = LeadStatus.CONTACTED;
      }
    }

    if (dto.type === LeadActivityType.PROPOSAL_SENT) {
      lead.status = LeadStatus.PROPOSAL_SENT;
      lead.proposalStatus = LeadProposalStatus.SENT;
      lead.lastContactedAt = activity.occurredAt;
    }

    await this.leadRepository.save(lead);
    return activity;
  }

  async createLeadProposal(
    bakeryId: string,
    leadId: string,
    dto: CreateLeadProposalDto,
  ): Promise<LeadProposal> {
    const lead = await this.getLeadById(bakeryId, leadId);
    const status = dto.status ?? LeadProposalStatus.DRAFT;

    const proposal = await this.leadProposalRepository.save(
      this.leadProposalRepository.create({
        leadId: lead.id,
        packageTier: dto.packageTier,
        status,
        price: dto.price ?? null,
        summary: dto.summary?.trim() ?? null,
        sentAt: dto.sentAt
          ? new Date(dto.sentAt)
          : status === LeadProposalStatus.SENT
            ? new Date()
            : null,
        respondedAt:
          status === LeadProposalStatus.ACCEPTED ||
          status === LeadProposalStatus.REJECTED
            ? new Date()
            : null,
      }),
    );

    await this.applyProposalLeadState(lead, proposal.status, proposal.sentAt);
    return proposal;
  }

  async updateLeadProposal(
    bakeryId: string,
    leadId: string,
    proposalId: string,
    dto: UpdateLeadProposalDto,
  ): Promise<LeadProposal> {
    const lead = await this.getLeadById(bakeryId, leadId);
    const proposal = await this.leadProposalRepository.findOne({
      where: {
        id: proposalId,
        leadId,
      },
    });

    if (!proposal) {
      throw new NotFoundException('Lead proposal not found');
    }

    if (dto.packageTier !== undefined) {
      proposal.packageTier = dto.packageTier;
    }

    if (dto.status !== undefined) {
      proposal.status = dto.status;
    }

    if (dto.price !== undefined) {
      proposal.price = dto.price;
    }

    if (dto.summary !== undefined) {
      proposal.summary = dto.summary?.trim() ?? null;
    }

    if (dto.sentAt !== undefined) {
      proposal.sentAt = dto.sentAt ? new Date(dto.sentAt) : null;
    }

    if (dto.respondedAt !== undefined) {
      proposal.respondedAt = dto.respondedAt ? new Date(dto.respondedAt) : null;
    } else if (
      dto.status === LeadProposalStatus.ACCEPTED ||
      dto.status === LeadProposalStatus.REJECTED
    ) {
      proposal.respondedAt = new Date();
    }

    const savedProposal = await this.leadProposalRepository.save(proposal);
    await this.applyProposalLeadState(
      lead,
      savedProposal.status,
      savedProposal.sentAt,
    );
    return savedProposal;
  }

  private async applyProposalLeadState(
    lead: Lead,
    status: LeadProposalStatus,
    sentAt: Date | null,
  ): Promise<void> {
    lead.proposalStatus = status;

    if (status === LeadProposalStatus.SENT) {
      lead.status = LeadStatus.PROPOSAL_SENT;
      lead.lastActivityAt = sentAt ?? new Date();
      lead.lastContactedAt = sentAt ?? new Date();
    }

    if (status === LeadProposalStatus.ACCEPTED) {
      lead.status = LeadStatus.WON;
      lead.lastActivityAt = new Date();
    }

    if (
      status === LeadProposalStatus.REJECTED &&
      lead.status !== LeadStatus.WON
    ) {
      lead.status = LeadStatus.LOST;
      lead.lastActivityAt = new Date();
    }

    await this.leadRepository.save(lead);
  }
}
