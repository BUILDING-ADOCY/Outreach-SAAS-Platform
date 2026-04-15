import { PaymentProvider } from '../../../common/enums/payment-provider.enum';
import { PaymentStatus } from '../../../common/enums/payment-status.enum';
import { Bakery } from '../../bakery/entities/bakery.entity';
import { Order } from '../../order/entities/order.entity';
export declare class Payment {
    id: string;
    bakeryId: string;
    bakery: Bakery;
    orderId: string;
    order: Order;
    provider: PaymentProvider;
    providerPaymentId: string | null;
    amount: number;
    currency: string;
    status: PaymentStatus;
    metadata: Record<string, unknown> | null;
    paidAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
}
