import { BakerySettings } from './bakery-settings.entity';
export declare class Bakery {
    id: string;
    name: string;
    slug: string;
    email: string | null;
    phone: string | null;
    address: string | null;
    city: string | null;
    state: string | null;
    country: string | null;
    postalCode: string | null;
    logoUrl: string | null;
    bannerUrl: string | null;
    isActive: boolean;
    settings: BakerySettings;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
}
