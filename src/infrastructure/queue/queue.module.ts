import { Global, Module } from '@nestjs/common';
import { RedisModule } from '../redis/redis.module';
import { AppQueueService } from './queue.service';

@Global()
@Module({
  imports: [RedisModule],
  providers: [AppQueueService],
  exports: [AppQueueService],
})
export class QueueModule {}
