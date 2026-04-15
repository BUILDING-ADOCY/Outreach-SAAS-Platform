import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditModule } from '../audit/audit.module';
import { QueueModule } from '../../infrastructure/queue/queue.module';
import { ExternalMapping } from './entities/external-mapping.entity';
import { PosConnection } from './entities/pos-connection.entity';
import { SyncJob } from './entities/sync-job.entity';
import { PosController } from './pos.controller';
import { PosService } from './pos.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([PosConnection, ExternalMapping, SyncJob]),
    QueueModule,
    AuditModule,
  ],
  controllers: [PosController],
  providers: [PosService],
  exports: [PosService],
})
export class PosModule {}
