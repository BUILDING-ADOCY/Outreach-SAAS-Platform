import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { context, SpanStatusCode, trace, Tracer } from '@opentelemetry/api';
import {
  Counter,
  Gauge,
  Histogram,
  Registry,
  collectDefaultMetrics,
} from 'prom-client';
import { AppQueueService } from '../../infrastructure/queue/queue.service';

@Injectable()
export class ObservabilityService {
  readonly registry = new Registry();
  readonly tracer: Tracer;
  private readonly metricsEnabled: boolean;
  private readonly requestDurationHistogram: Histogram<string> | null;
  private readonly requestCounter: Counter<string> | null;
  private readonly idempotencyCounter: Counter<string> | null;
  private readonly webhookCounter: Counter<string> | null;
  private readonly orderFailureCounter: Counter<string> | null;
  private readonly queueDepthGauge: Gauge<string> | null;

  constructor(
    private readonly configService: ConfigService,
    private readonly queueService: AppQueueService,
  ) {
    this.metricsEnabled = this.configService.get<boolean>(
      'observability.metricsEnabled',
      true,
    );
    this.registry.setDefaultLabels({
      service:
        this.configService.get<string>(
          'observability.serviceName',
          'bakestake-backend',
        ) ?? 'bakestake-backend',
    });
    if (this.metricsEnabled) {
      collectDefaultMetrics({ register: this.registry });
    }

    this.requestDurationHistogram = this.metricsEnabled
      ? new Histogram({
          name: 'bakestack_http_request_duration_ms',
          help: 'HTTP request duration in milliseconds',
          labelNames: ['method', 'route', 'status_code'],
          buckets: [10, 25, 50, 100, 250, 500, 1000, 2500, 5000],
          registers: [this.registry],
        })
      : null;
    this.requestCounter = this.metricsEnabled
      ? new Counter({
          name: 'bakestack_http_requests_total',
          help: 'Total HTTP requests',
          labelNames: ['method', 'route', 'status_code'],
          registers: [this.registry],
        })
      : null;
    this.idempotencyCounter = this.metricsEnabled
      ? new Counter({
          name: 'bakestack_idempotency_events_total',
          help: 'Idempotency outcomes by scope',
          labelNames: ['scope', 'outcome'],
          registers: [this.registry],
        })
      : null;
    this.webhookCounter = this.metricsEnabled
      ? new Counter({
          name: 'bakestack_payment_webhook_events_total',
          help: 'Payment webhook processing outcomes',
          labelNames: ['provider', 'event_type', 'outcome'],
          registers: [this.registry],
        })
      : null;
    this.orderFailureCounter = this.metricsEnabled
      ? new Counter({
          name: 'bakestack_order_creation_failures_total',
          help: 'Order creation failures grouped by channel',
          labelNames: ['channel'],
          registers: [this.registry],
        })
      : null;
    this.queueDepthGauge = this.metricsEnabled
      ? new Gauge({
          name: 'bakestack_queue_depth',
          help: 'Current queue depth by queue and state',
          labelNames: ['queue', 'state'],
          registers: [this.registry],
        })
      : null;

    this.tracer = trace.getTracer(
      this.configService.get<string>(
        'observability.serviceName',
        'bakestake-backend',
      ) ?? 'bakestake-backend',
    );
  }

  recordHttpRequest(input: {
    method: string;
    route: string;
    statusCode: number;
    durationMs: number;
  }): void {
    if (
      !this.metricsEnabled ||
      !this.requestCounter ||
      !this.requestDurationHistogram
    ) {
      return;
    }

    this.requestCounter.inc({
      method: input.method,
      route: input.route,
      status_code: String(input.statusCode),
    });
    this.requestDurationHistogram.observe(
      {
        method: input.method,
        route: input.route,
        status_code: String(input.statusCode),
      },
      input.durationMs,
    );
  }

  recordIdempotency(scope: string, outcome: 'started' | 'replayed' | 'failed') {
    if (!this.metricsEnabled || !this.idempotencyCounter) {
      return;
    }

    this.idempotencyCounter.inc({ scope, outcome });
  }

  recordWebhook(
    provider: string,
    eventType: string,
    outcome: 'processed' | 'replayed' | 'ignored' | 'failed',
  ) {
    if (!this.metricsEnabled || !this.webhookCounter) {
      return;
    }

    this.webhookCounter.inc({
      provider,
      event_type: eventType,
      outcome,
    });
  }

  recordOrderCreationFailure(channel: 'admin' | 'storefront') {
    if (!this.metricsEnabled || !this.orderFailureCounter) {
      return;
    }

    this.orderFailureCounter.inc({ channel });
  }

  async metrics(): Promise<string> {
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

  isMetricsEnabled(): boolean {
    return this.metricsEnabled;
  }

  async trace<T>(
    name: string,
    attributes: Record<string, string | number | boolean>,
    callback: () => Promise<T>,
  ): Promise<T> {
    const span = this.tracer.startSpan(name, {
      attributes,
    });

    return context.with(trace.setSpan(context.active(), span), async () => {
      try {
        const result = await callback();
        span.setStatus({ code: SpanStatusCode.OK });
        return result;
      } catch (error) {
        if (error instanceof Error) {
          span.recordException(error);
        }
        span.setStatus({
          code: SpanStatusCode.ERROR,
          message: error instanceof Error ? error.message : 'Unknown error',
        });
        throw error;
      } finally {
        span.end();
      }
    });
  }
}
