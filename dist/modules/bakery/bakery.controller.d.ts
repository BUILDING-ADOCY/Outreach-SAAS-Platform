import { UpdateBakeryProfileDto } from './dto/update-bakery-profile.dto';
import { UpdateBakerySettingsDto } from './dto/update-bakery-settings.dto';
import { BakeryService } from './bakery.service';
export declare class BakeryController {
    private readonly bakeryService;
    constructor(bakeryService: BakeryService);
    getBakeryProfile(bakeryId: string): Promise<{
        message: string;
        data: import("./entities/bakery.entity").Bakery;
    }>;
    updateBakeryProfile(bakeryId: string, updateDto: UpdateBakeryProfileDto): Promise<{
        message: string;
        data: import("./entities/bakery.entity").Bakery;
    }>;
    getBakerySettings(bakeryId: string): Promise<{
        message: string;
        data: import("./entities/bakery-settings.entity").BakerySettings;
    }>;
    updateBakerySettings(bakeryId: string, updateDto: UpdateBakerySettingsDto): Promise<{
        message: string;
        data: import("./entities/bakery-settings.entity").BakerySettings;
    }>;
}
