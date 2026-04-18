import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Job } from 'bullmq';
import { APP_QUEUE_NAMES } from '../../infrastructure/queue/queue.constants';
import { AppQueueService } from '../../infrastructure/queue/queue.service';
import { InventoryParserService } from './services/inventory-parser.service';

type InventoryUploadJob = {
  uploadId: string;
};

@Injectable()
export class InventoryUploadWorkerService implements OnModuleInit {
  constructor(
    private readonly configService: ConfigService,
    private readonly queueService: AppQueueService,
    private readonly inventoryParserService: InventoryParserService,
  ) {}

  onModuleInit(): void {
    if (!this.configService.get<boolean>('queue.workersEnabled', true)) {
      return;
    }

    this.queueService.createWorker(
      APP_QUEUE_NAMES.INVENTORY_UPLOADS,
      async (job: Job<InventoryUploadJob>) => {
        await this.inventoryParserService.parseUpload(job.data.uploadId);
      },
      2,
    );
  }
}
