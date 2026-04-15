import { Bakery } from '../../bakery/entities/bakery.entity';
export declare class Media {
    id: string;
    bakeryId: string;
    bakery: Bakery;
    fileName: string;
    originalName: string;
    mimeType: string;
    size: number;
    url: string;
    altText: string | null;
    uploadedBy: string;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
}
