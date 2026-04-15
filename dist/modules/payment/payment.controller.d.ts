import { CreatePaymentIntentDto } from './dto/create-payment-intent.dto';
import { RefundPaymentDto } from './dto/refund-payment.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { PaymentService } from './payment.service';
export declare class PaymentController {
    private readonly paymentService;
    constructor(paymentService: PaymentService);
    createPaymentIntent(bakeryId: string, dto: CreatePaymentIntentDto): Promise<{
        message: string;
        data: {
            payment: import("./entities/payment.entity").Payment;
            gateway: import("./strategies/payment-strategy.interface").PaymentIntentResult;
        };
    }>;
    verifyPayment(bakeryId: string, dto: VerifyPaymentDto): Promise<{
        message: string;
        data: import("./entities/payment.entity").Payment;
    }>;
    refundPayment(bakeryId: string, dto: RefundPaymentDto): Promise<{
        message: string;
        data: import("./entities/payment.entity").Payment;
    }>;
    listOrderPayments(bakeryId: string, orderId: string): Promise<{
        message: string;
        data: import("./entities/payment.entity").Payment[];
    }>;
}
