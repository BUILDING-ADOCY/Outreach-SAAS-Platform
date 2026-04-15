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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppQueueService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const bullmq_1 = require("bullmq");
const ioredis_1 = __importDefault(require("ioredis"));
const redis_config_1 = require("../../config/redis.config");
const queue_constants_1 = require("./queue.constants");
let AppQueueService = class AppQueueService {
    constructor(redisClient, configService) {
        this.redisClient = redisClient;
        this.configService = configService;
        this.queues = new Map();
        this.workers = [];
    }
    async enqueue(queueName, jobName, payload, options) {
        const queue = this.getQueue(queueName);
        return queue.add(jobName, payload, {
            attempts: this.configService.get('queue.defaultAttempts', 3),
            backoff: {
                type: 'exponential',
                delay: this.configService.get('queue.defaultBackoffMs', 5000),
            },
            removeOnComplete: 1000,
            removeOnFail: false,
            ...options,
        });
    }
    async enqueueDeadLetter(sourceQueue, jobName, payload, errorMessage) {
        if (sourceQueue === queue_constants_1.APP_QUEUE_NAMES.DEAD_LETTER) {
            return;
        }
        await this.enqueue(queue_constants_1.APP_QUEUE_NAMES.DEAD_LETTER, `${sourceQueue}.${jobName}`, {
            sourceQueue,
            jobName,
            payload,
            errorMessage,
            failedAt: new Date().toISOString(),
        }, {
            attempts: 1,
            removeOnComplete: false,
        });
    }
    createWorker(queueName, processor, concurrency = 5) {
        const workerConnection = this.redisClient.duplicate({
            maxRetriesPerRequest: null,
        });
        const worker = new bullmq_1.Worker(queueName, processor, {
            connection: workerConnection,
            concurrency,
        });
        worker.on('failed', async (job, error) => {
            const attempts = job?.opts.attempts ?? 1;
            if (!job || job.attemptsMade < attempts) {
                return;
            }
            await this.enqueueDeadLetter(queueName, job.name, job.data, error.message);
        });
        this.workers.push(worker);
        return worker;
    }
    async getQueueDepths() {
        const names = Object.values(queue_constants_1.APP_QUEUE_NAMES);
        const entries = await Promise.all(names.map(async (name) => {
            const counts = await this.getQueue(name).getJobCounts('active', 'completed', 'delayed', 'failed', 'paused', 'waiting');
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
            ];
        }));
        return Object.fromEntries(entries);
    }
    getQueue(name) {
        const existing = this.queues.get(name);
        if (existing) {
            return existing;
        }
        const queue = new bullmq_1.Queue(name, {
            connection: this.redisClient,
        });
        this.queues.set(name, queue);
        return queue;
    }
    async onModuleDestroy() {
        await Promise.allSettled(this.workers.map(async (worker) => worker.close()));
        await Promise.allSettled(Array.from(this.queues.values()).map(async (queue) => queue.close()));
    }
};
exports.AppQueueService = AppQueueService;
exports.AppQueueService = AppQueueService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(redis_config_1.REDIS_CLIENT)),
    __metadata("design:paramtypes", [ioredis_1.default,
        config_1.ConfigService])
], AppQueueService);
