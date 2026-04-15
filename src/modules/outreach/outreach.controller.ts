import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentBakery } from '../../common/decorators/current-bakery.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { BakeryGuard } from '../../common/guards/bakery.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CreateLeadActivityDto } from './dto/create-lead-activity.dto';
import { CreateLeadDto } from './dto/create-lead.dto';
import { CreateLeadProposalDto } from './dto/create-lead-proposal.dto';
import { ListLeadsDto } from './dto/list-leads.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';
import { UpdateLeadProposalDto } from './dto/update-lead-proposal.dto';
import { OutreachService } from './outreach.service';

@ApiTags('Outreach')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
@Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF)
@Controller('outreach')
export class OutreachController {
  constructor(private readonly outreachService: OutreachService) {}

  @ApiOperation({
    summary: 'Get outreach dashboard metrics',
  })
  @ApiOkResponse({
    description: 'Outreach dashboard metrics fetched successfully.',
  })
  @Get('dashboard')
  async getDashboard(@CurrentBakery() bakeryId: string) {
    return {
      message: 'Outreach dashboard fetched successfully',
      data: await this.outreachService.getDashboard(bakeryId),
    };
  }

  @ApiOperation({
    summary: 'List outreach leads',
  })
  @Get('leads')
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
  })
  @ApiOkResponse({
    description: 'Outreach leads fetched successfully.',
  })
  async listLeads(
    @CurrentBakery() bakeryId: string,
    @Query() query: ListLeadsDto,
  ) {
    return {
      message: 'Outreach leads fetched successfully',
      data: await this.outreachService.listLeads(bakeryId, query),
    };
  }

  @ApiOperation({
    summary: 'Get a lead by id',
  })
  @Get('leads/:id')
  @ApiParam({
    name: 'id',
    description: 'Lead id',
    format: 'uuid',
  })
  @ApiOkResponse({
    description: 'Outreach lead fetched successfully.',
  })
  async getLead(
    @CurrentBakery() bakeryId: string,
    @Param('id') leadId: string,
  ) {
    return {
      message: 'Outreach lead fetched successfully',
      data: await this.outreachService.getLeadById(bakeryId, leadId),
    };
  }

  @ApiOperation({
    summary: 'Create a lead',
  })
  @ApiBody({ type: CreateLeadDto })
  @ApiCreatedResponse({
    description: 'Outreach lead created successfully.',
  })
  @Post('leads')
  async createLead(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('name') actorName: string,
    @Body() dto: CreateLeadDto,
  ) {
    return {
      message: 'Outreach lead created successfully',
      data: await this.outreachService.createLead(bakeryId, actorName, dto),
    };
  }

  @ApiOperation({
    summary: 'Update a lead',
  })
  @ApiBody({ type: UpdateLeadDto })
  @ApiOkResponse({
    description: 'Outreach lead updated successfully.',
  })
  @Patch('leads/:id')
  async updateLead(
    @CurrentBakery() bakeryId: string,
    @Param('id') leadId: string,
    @Body() dto: UpdateLeadDto,
  ) {
    return {
      message: 'Outreach lead updated successfully',
      data: await this.outreachService.updateLead(bakeryId, leadId, dto),
    };
  }

  @ApiOperation({
    summary: 'Delete a lead',
  })
  @ApiOkResponse({
    description: 'Outreach lead deleted successfully.',
  })
  @Delete('leads/:id')
  async removeLead(
    @CurrentBakery() bakeryId: string,
    @Param('id') leadId: string,
  ) {
    await this.outreachService.removeLead(bakeryId, leadId);
    return {
      message: 'Outreach lead deleted successfully',
      data: null,
    };
  }

  @ApiOperation({
    summary: 'Create a lead activity',
  })
  @ApiBody({ type: CreateLeadActivityDto })
  @ApiCreatedResponse({
    description: 'Lead activity created successfully.',
  })
  @Post('leads/:id/activities')
  async createLeadActivity(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('id') actorUserId: string,
    @CurrentUser('name') actorName: string,
    @Param('id') leadId: string,
    @Body() dto: CreateLeadActivityDto,
  ) {
    return {
      message: 'Lead activity created successfully',
      data: await this.outreachService.createLeadActivity(
        bakeryId,
        leadId,
        actorUserId,
        actorName,
        dto,
      ),
    };
  }

  @ApiOperation({
    summary: 'Create a lead proposal',
  })
  @ApiBody({ type: CreateLeadProposalDto })
  @ApiCreatedResponse({
    description: 'Lead proposal created successfully.',
  })
  @Post('leads/:id/proposals')
  async createLeadProposal(
    @CurrentBakery() bakeryId: string,
    @Param('id') leadId: string,
    @Body() dto: CreateLeadProposalDto,
  ) {
    return {
      message: 'Lead proposal created successfully',
      data: await this.outreachService.createLeadProposal(
        bakeryId,
        leadId,
        dto,
      ),
    };
  }

  @ApiOperation({
    summary: 'Update a lead proposal',
  })
  @ApiBody({ type: UpdateLeadProposalDto })
  @ApiOkResponse({
    description: 'Lead proposal updated successfully.',
  })
  @Patch('leads/:leadId/proposals/:proposalId')
  async updateLeadProposal(
    @CurrentBakery() bakeryId: string,
    @Param('leadId') leadId: string,
    @Param('proposalId') proposalId: string,
    @Body() dto: UpdateLeadProposalDto,
  ) {
    return {
      message: 'Lead proposal updated successfully',
      data: await this.outreachService.updateLeadProposal(
        bakeryId,
        leadId,
        proposalId,
        dto,
      ),
    };
  }
}
