import { DataSource, Repository } from 'typeorm';
import { BakerySettings } from '../bakery/entities/bakery-settings.entity';
import { Order } from '../order/entities/order.entity';
import { CreatePaymentIntentDto } from './dto/create-payment-intent.dto';
import { RefundPaymentDto } from './dto/refund-payment.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { Payment } from './entities/payment.entity';
import { RazorpayStrategy } from './strategies/razorpay.strategy';
import { SquareStrategy } from './strategies/square.strategy';
import { StripeStrategy } from './strategies/stripe.strategy';
export declare class PaymentService {
    private readonly dataSource;
    private readonly paymentRepository;
    private readonly orderRepository;
    private readonly bakerySettingsRepository;
    private readonly strategies;
    constructor(dataSource: DataSource, paymentRepository: Repository<Payment>, orderRepository: Repository<Order>, bakerySettingsRepository: Repository<BakerySettings>, stripeStrategy: StripeStrategy, squareStrategy: SquareStrategy, razorpayStrategy: RazorpayStrategy);
    createPaymentIntent(bakeryId: string, dto: CreatePaymentIntentDto): Promise<{
        payment: Payment;
        gateway: import("./strategies/payment-strategy.interface").PaymentIntentResult;
    }>;
    verifyPayment(bakeryId: string, dto: VerifyPaymentDto): Promise<Payment>;
    refundPayment(bakeryId: string, dto: RefundPaymentDto): Promise<Payment>;
    listOrderPayments(bakeryId: string, orderId: string): Promise<Payment[]>;
    private getPaymentById;
    private applyVerification;
    private resolveStrategy;
}
