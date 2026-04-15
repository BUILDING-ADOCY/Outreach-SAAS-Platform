import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LeadActivity } from './entities/lead-activity.entity';
import { LeadProposal } from './entities/lead-proposal.entity';
import { Lead } from './entities/lead.entity';
import { OutreachController } from './outreach.controller';
import { OutreachService } from './outreach.service';

@Module({
  imports: [TypeOrmModule.forFeature([Lead, LeadActivity, LeadProposal])],
  controllers: [OutreachController],
  providers: [OutreachService],
  exports: [OutreachService, TypeOrmModule],
})
export class OutreachModule {}
