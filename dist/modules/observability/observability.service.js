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
Object.defineProperty(exports, "__esModule", { value: true });
exports.ObservabilityService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const api_1 = require("@opentelemetry/api");
const prom_client_1 = require("prom-client");
const queue_service_1 = require("../../infrastructure/queue/queue.service");
let ObservabilityService = class ObservabilityService {
    constructor(configService, queueService) {
        this.configService = configService;
        this.queueService = queueService;
        this.registry = new prom_client_1.Registry();
        this.metricsEnabled = this.configService.get('observability.metricsEnabled', true);
        this.registry.setDefaultLabels({
            service: this.configService.get('observability.serviceName', 'bakestake-backend') ?? 'bakestake-backend',
        });
        if (this.metricsEnabled) {
            (0, prom_client_1.collectDefaultMetrics)({ register: this.registry });
        }
        this.requestDurationHistogram = this.metricsEnabled
            ? new prom_client_1.Histogram({
                name: 'bakestack_http_request_duration_ms',
                help: 'HTTP request duration in milliseconds',
                labelNames: ['method', 'route', 'status_code'],
                buckets: [10, 25, 50, 100, 250, 500, 1000, 2500, 5000],
                registers: [this.registry],
            })
            : null;
        this.requestCounter = this.metricsEnabled
            ? new prom_client_1.Counter({
                name: 'bakestack_http_requests_total',
                help: 'Total HTTP requests',
                labelNames: ['method', 'route', 'status_code'],
                registers: [this.registry],
            })
            : null;
        this.idempotencyCounter = this.metricsEnabled
            ? new prom_client_1.Counter({
                name: 'bakestack_idempotency_events_total',
                help: 'Idempotency outcomes by scope',
                labelNames: ['scope', 'outcome'],
                registers: [this.registry],
            })
            : null;
        this.webhookCounter = this.metricsEnabled
            ? new prom_client_1.Counter({
                name: 'bakestack_payment_webhook_events_total',
                help: 'Payment webhook processing outcomes',
                labelNames: ['provider', 'event_type', 'outcome'],
                registers: [this.registry],
            })
            : null;
        this.orderFailureCounter = this.metricsEnabled
            ? new prom_client_1.Counter({
                name: 'bakestack_order_creation_failures_total',
                help: 'Order creation failures grouped by channel',
                labelNames: ['channel'],
                registers: [this.registry],
            })
            : null;
        this.queueDepthGauge = this.metricsEnabled
            ? new prom_client_1.Gauge({
                name: 'bakestack_queue_depth',
                help: 'Current queue depth by queue and state',
                labelNames: ['queue', 'state'],
                registers: [this.registry],
            })
            : null;
        this.tracer = api_1.trace.getTracer(this.configService.get('observability.serviceName', 'bakestake-backend') ?? 'bakestake-backend');
    }
    recordHttpRequest(input) {
        if (!this.metricsEnabled ||
            !this.requestCounter ||
            !this.requestDurationHistogram) {
            return;
        }
        this.requestCounter.inc({
            method: input.method,
            route: input.route,
            status_code: String(input.statusCode),
        });
        this.requestDurationHistogram.observe({
            method: input.method,
            route: input.route,
            status_code: String(input.statusCode),
        }, input.durationMs);
    }
    recordIdempotency(scope, outcome) {
        if (!this.metricsEnabled || !this.idempotencyCounter) {
            return;
        }
        this.idempotencyCounter.inc({ scope, outcome });
    }
    recordWebhook(provider, eventType, outcome) {
        if (!this.metricsEnabled || !this.webhookCounter) {
            return;
        }
        this.webhookCounter.inc({
            provider,
            event_type: eventType,
            outcome,
        });
    }
    recordOrderCreationFailure(channel) {
        if (!this.metricsEnabled || !this.orderFailureCounter) {
            return;
        }
        this.orderFailureCounter.inc({ channel });
    }
    async metrics() {
        if (!this.metricsEnabled || !this.queueDepthGauge) {
            return '';
        }
        const queueDepths = await this.queueService.getQueueDepths();
        for (const [queueName, counts] of Object.entries(queueDepths)) {
            for (const [state, value] of Object.entries(counts)) {
                this.queueDepthGauge.set({ queue: queueName, state }, value);
            }
        }
        return this.registry.metrics();
    }
    isMetricsEnabled() {
        return this.metricsEnabled;
    }
    async trace(name, attributes, callback) {
        const span = this.tracer.startSpan(name, {
            attributes,
        });
        return api_1.context.with(api_1.trace.setSpan(api_1.context.active(), span), async () => {
            try {
                const result = await callback();
                span.setStatus({ code: api_1.SpanStatusCode.OK });
                return result;
            }
            catch (error) {
                if (error instanceof Error) {
                    span.recordException(error);
                }
                span.setStatus({
                    code: api_1.SpanStatusCode.ERROR,
                    message: error instanceof Error ? error.message : 'Unknown error',
                });
                throw error;
            }
            finally {
                span.end();
            }
        });
    }
};
exports.ObservabilityService = ObservabilityService;
exports.ObservabilityService = ObservabilityService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService,
        queue_service_1.AppQueueService])
], ObservabilityService);
