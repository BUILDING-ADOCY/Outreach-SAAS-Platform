import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JobsOptions, Processor, Queue, Worker } from 'bullmq';
import Redis from 'ioredis';
import { REDIS_CLIENT } from '../../config/redis.config';
import { APP_QUEUE_NAMES, AppQueueName } from './queue.constants';

type QueueDepthSummary = Record<
  AppQueueName,
  {
    active: number;
    completed: number;
    delayed: number;
    failed: number;
    paused: number;
    waiting: number;
  }
>;

@Injectable()
export class AppQueueService implements OnModuleDestroy {
  private readonly queues = new Map<AppQueueName, Queue>();
  private readonly workers: Worker[] = [];

  constructor(
    @Inject(REDIS_CLIENT)
    private readonly redisClient: Redis,
    private readonly configService: ConfigService,
  ) {}

  async enqueue<T extends Record<string, unknown>>(
    queueName: AppQueueName,
    jobName: string,
    payload: T,
    options?: JobsOptions,
  ) {
    const queue = this.getQueue(queueName);
    return queue.add(jobName, payload, {
      attempts: this.configService.get<number>('queue.defaultAttempts', 3),
      backoff: {
        type: 'exponential',
        delay: this.configService.get<number>('queue.defaultBackoffMs', 5000),
      },
      removeOnComplete: 1000,
      removeOnFail: false,
      ...options,
    });
  }

  async enqueueDeadLetter(
    sourceQueue: string,
    jobName: string,
    payload: Record<string, unknown>,
    errorMessage: string,
  ) {
    if (sourceQueue === APP_QUEUE_NAMES.DEAD_LETTER) {
      return;
    }

    await this.enqueue(
      APP_QUEUE_NAMES.DEAD_LETTER,
      `${sourceQueue}.${jobName}`,
      {
        sourceQueue,
        jobName,
        payload,
        errorMessage,
        failedAt: new Date().toISOString(),
      },
      {
        attempts: 1,
        removeOnComplete: false,
      },
    );
  }

  createWorker<T extends Record<string, unknown>>(
    queueName: AppQueueName,
    processor: Processor<T>,
    concurrency = 5,
  ): Worker<T> {
    const workerConnection = this.redisClient.duplicate({
      maxRetriesPerRequest: null,
    });
    const worker = new Worker(queueName, processor, {
      connection: workerConnection,
      concurrency,
    });

    worker.on('failed', async (job, error) => {
      const attempts = job?.opts.attempts ?? 1;
      if (!job || job.attemptsMade < attempts) {
        return;
      }

      await this.enqueueDeadLetter(
        queueName,
        job.name,
        job.data,
        error.message,
      );
    });

    this.workers.push(worker);
    return worker;
  }

  async getQueueDepths(): Promise<QueueDepthSummary> {
    const names = Object.values(APP_QUEUE_NAMES);
    const entries = await Promise.all(
      names.map(async (name) => {
        const counts = await this.getQueue(name).getJobCounts(
          'active',
          'completed',
          'delayed',
          'failed',
          'paused',
          'waiting',
        );

        return [
          name,
          {
            active: counts.active ?? 0,
            completed: counts.completed ?? 0,
            delayed: counts.delayed ?? 0,
            failed: counts.failed ?? 0,
            paused: counts.paused ?? 0,
            waiting: counts.waiting ?? 0,
          },
        ] as const;
      }),
    );

    return Object.fromEntries(entries) as QueueDepthSummary;
  }

  private getQueue(name: AppQueueName): Queue {
    const existing = this.queues.get(name);
    if (existing) {
      return existing;
    }

    const queue = new Queue(name, {
      connection: this.redisClient,
    });
    this.queues.set(name, queue);
    return queue;
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.allSettled(
      this.workers.map(async (worker) => worker.close()),
    );
    await Promise.allSettled(
      Array.from(this.queues.values()).map(async (queue) => queue.close()),
    );
  }
}
