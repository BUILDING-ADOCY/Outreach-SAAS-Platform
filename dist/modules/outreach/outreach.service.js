"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OutreachService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const lead_activity_type_enum_1 = require("../../common/enums/lead-activity-type.enum");
const lead_priority_enum_1 = require("../../common/enums/lead-priority.enum");
const lead_proposal_status_enum_1 = require("../../common/enums/lead-proposal-status.enum");
const lead_source_enum_1 = require("../../common/enums/lead-source.enum");
const lead_status_enum_1 = require("../../common/enums/lead-status.enum");
const lead_activity_entity_1 = require("./entities/lead-activity.entity");
const lead_proposal_entity_1 = require("./entities/lead-proposal.entity");
const lead_entity_1 = require("./entities/lead.entity");
let OutreachService = class OutreachService {
    constructor(leadRepository, leadActivityRepository, leadProposalRepository) {
        this.leadRepository = leadRepository;
        this.leadActivityRepository = leadActivityRepository;
        this.leadProposalRepository = leadProposalRepository;
    }
    async getDashboard(bakeryId) {
        const now = new Date();
        const baseWhere = {
            bakeryId,
        };
        const [totalLeads, contacted, replied, qualified, proposalSent, won, lost, followUpDue,] = await Promise.all([
            this.leadRepository.count({ where: baseWhere }),
            this.leadRepository.count({
                where: {
                    ...baseWhere,
                    status: lead_status_enum_1.LeadStatus.CONTACTED,
                },
            }),
            this.leadRepository.count({
                where: {
                    ...baseWhere,
                    status: lead_status_enum_1.LeadStatus.REPLIED,
                },
            }),
            this.leadRepository.count({
                where: {
                    ...baseWhere,
                    status: lead_status_enum_1.LeadStatus.QUALIFIED,
                },
            }),
            this.leadRepository.count({
                where: {
                    ...baseWhere,
                    status: lead_status_enum_1.LeadStatus.PROPOSAL_SENT,
                },
            }),
            this.leadRepository.count({
                where: {
                    ...baseWhere,
                    status: lead_status_enum_1.LeadStatus.WON,
                },
            }),
            this.leadRepository.count({
                where: {
                    ...baseWhere,
                    status: lead_status_enum_1.LeadStatus.LOST,
                },
            }),
            this.leadRepository.count({
                where: {
                    ...baseWhere,
                    nextFollowUpAt: (0, typeorm_2.LessThanOrEqual)(now),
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
    async listLeads(bakeryId, query) {
        const qb = this.leadRepository
            .createQueryBuilder('lead')
            .leftJoinAndSelect('lead.proposals', 'proposal', 'proposal.deletedAt IS NULL')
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
            qb.andWhere(`(LOWER(lead.bakeryName) LIKE :search OR LOWER(COALESCE(lead.contactName, '')) LIKE :search OR LOWER(COALESCE(lead.email, '')) LIKE :search OR LOWER(COALESCE(lead.phone, '')) LIKE :search OR LOWER(COALESCE(lead.city, '')) LIKE :search OR LOWER(COALESCE(lead.state, '')) LIKE :search)`, {
                search: `%${query.search.trim().toLowerCase()}%`,
            });
        }
        qb.orderBy('lead.nextFollowUpAt', 'ASC', 'NULLS LAST')
            .addOrderBy('lead.lastActivityAt', 'DESC', 'NULLS LAST')
            .addOrderBy('lead.createdAt', 'DESC');
        return qb.getMany();
    }
    async getLeadById(bakeryId, leadId) {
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
            throw new common_1.NotFoundException('Lead not found');
        }
        lead.activities = [...lead.activities].sort((left, right) => new Date(right.occurredAt).getTime() -
            new Date(left.occurredAt).getTime());
        lead.proposals = [...lead.proposals].sort((left, right) => new Date(right.createdAt).getTime() -
            new Date(left.createdAt).getTime());
        return lead;
    }
    async createLead(bakeryId, actorName, dto) {
        const lead = await this.leadRepository.save(this.leadRepository.create({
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
            status: dto.status ?? lead_status_enum_1.LeadStatus.NEW,
            source: dto.source ?? lead_source_enum_1.LeadSource.MANUAL,
            priority: dto.priority ?? lead_priority_enum_1.LeadPriority.MEDIUM,
            assignedRep: dto.assignedRep?.trim() ?? actorName,
            websiteAuditSummary: dto.websiteAuditSummary?.trim() ?? null,
            opportunityScore: dto.opportunityScore ?? 0,
            tags: dto.tags?.map((tag) => tag.trim()).filter(Boolean) ?? [],
            nextFollowUpAt: dto.nextFollowUpAt
                ? new Date(dto.nextFollowUpAt)
                : null,
            proposalStatus: null,
        }));
        await this.createLeadActivity(bakeryId, lead.id, null, actorName, {
            type: lead_activity_type_enum_1.LeadActivityType.NOTE,
            summary: 'Lead created',
            details: 'Initial outreach lead record created from the admin UI.',
        });
        return this.getLeadById(bakeryId, lead.id);
    }
    async updateLead(bakeryId, leadId, dto) {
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
    async removeLead(bakeryId, leadId) {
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
    async createLeadActivity(bakeryId, leadId, actorUserId, actorName, dto) {
        const lead = await this.getLeadById(bakeryId, leadId);
        const activity = await this.leadActivityRepository.save(this.leadActivityRepository.create({
            leadId: lead.id,
            type: dto.type,
            summary: dto.summary.trim(),
            details: dto.details?.trim() ?? null,
            createdByUserId: actorUserId,
            createdByName: actorName,
            occurredAt: dto.occurredAt ? new Date(dto.occurredAt) : new Date(),
        }));
        lead.lastActivityAt = activity.occurredAt;
        if (dto.type !== lead_activity_type_enum_1.LeadActivityType.NOTE &&
            dto.type !== lead_activity_type_enum_1.LeadActivityType.PROPOSAL_SENT) {
            lead.lastContactedAt = activity.occurredAt;
            if (lead.status === lead_status_enum_1.LeadStatus.NEW) {
                lead.status = lead_status_enum_1.LeadStatus.CONTACTED;
            }
        }
        if (dto.type === lead_activity_type_enum_1.LeadActivityType.PROPOSAL_SENT) {
            lead.status = lead_status_enum_1.LeadStatus.PROPOSAL_SENT;
            lead.proposalStatus = lead_proposal_status_enum_1.LeadProposalStatus.SENT;
            lead.lastContactedAt = activity.occurredAt;
        }
        await this.leadRepository.save(lead);
        return activity;
    }
    async createLeadProposal(bakeryId, leadId, dto) {
        const lead = await this.getLeadById(bakeryId, leadId);
        const status = dto.status ?? lead_proposal_status_enum_1.LeadProposalStatus.DRAFT;
        const proposal = await this.leadProposalRepository.save(this.leadProposalRepository.create({
            leadId: lead.id,
            packageTier: dto.packageTier,
            status,
            price: dto.price ?? null,
            summary: dto.summary?.trim() ?? null,
            sentAt: dto.sentAt
                ? new Date(dto.sentAt)
                : status === lead_proposal_status_enum_1.LeadProposalStatus.SENT
                    ? new Date()
                    : null,
            respondedAt: status === lead_proposal_status_enum_1.LeadProposalStatus.ACCEPTED ||
                status === lead_proposal_status_enum_1.LeadProposalStatus.REJECTED
                ? new Date()
                : null,
        }));
        await this.applyProposalLeadState(lead, proposal.status, proposal.sentAt);
        return proposal;
    }
    async updateLeadProposal(bakeryId, leadId, proposalId, dto) {
        const lead = await this.getLeadById(bakeryId, leadId);
        const proposal = await this.leadProposalRepository.findOne({
            where: {
                id: proposalId,
                leadId,
            },
        });
        if (!proposal) {
            throw new common_1.NotFoundException('Lead proposal not found');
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
        }
        else if (dto.status === lead_proposal_status_enum_1.LeadProposalStatus.ACCEPTED ||
            dto.status === lead_proposal_status_enum_1.LeadProposalStatus.REJECTED) {
            proposal.respondedAt = new Date();
        }
        const savedProposal = await this.leadProposalRepository.save(proposal);
        await this.applyProposalLeadState(lead, savedProposal.status, savedProposal.sentAt);
        return savedProposal;
    }
    async applyProposalLeadState(lead, status, sentAt) {
        lead.proposalStatus = status;
        if (status === lead_proposal_status_enum_1.LeadProposalStatus.SENT) {
            lead.status = lead_status_enum_1.LeadStatus.PROPOSAL_SENT;
            lead.lastActivityAt = sentAt ?? new Date();
            lead.lastContactedAt = sentAt ?? new Date();
        }
        if (status === lead_proposal_status_enum_1.LeadProposalStatus.ACCEPTED) {
            lead.status = lead_status_enum_1.LeadStatus.WON;
            lead.lastActivityAt = new Date();
        }
        if (status === lead_proposal_status_enum_1.LeadProposalStatus.REJECTED &&
            lead.status !== lead_status_enum_1.LeadStatus.WON) {
            lead.status = lead_status_enum_1.LeadStatus.LOST;
            lead.lastActivityAt = new Date();
        }
        await this.leadRepository.save(lead);
    }
};
exports.OutreachService = OutreachService;
exports.OutreachService = OutreachService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(lead_entity_1.Lead)),
    __param(1, (0, typeorm_1.InjectRepository)(lead_activity_entity_1.LeadActivity)),
    __param(2, (0, typeorm_1.InjectRepository)(lead_proposal_entity_1.LeadProposal)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], OutreachService);
