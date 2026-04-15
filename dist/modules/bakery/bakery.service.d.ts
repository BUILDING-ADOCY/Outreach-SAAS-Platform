import { Repository } from 'typeorm';
import { BakerySettings } from './entities/bakery-settings.entity';
import { Bakery } from './entities/bakery.entity';
import { UpdateBakeryProfileDto } from './dto/update-bakery-profile.dto';
import { UpdateBakerySettingsDto } from './dto/update-bakery-settings.dto';
export declare class BakeryService {
    private readonly bakeryRepository;
    private readonly bakerySettingsRepository;
    constructor(bakeryRepository: Repository<Bakery>, bakerySettingsRepository: Repository<BakerySettings>);
    getBakeryProfile(bakeryId: string): Promise<Bakery>;
    updateBakeryProfile(bakeryId: string, updateDto: UpdateBakeryProfileDto): Promise<Bakery>;
    getBakerySettings(bakeryId: string): Promise<BakerySettings>;
    updateBakerySettings(bakeryId: string, updateDto: UpdateBakerySettingsDto): Promise<BakerySettings>;
    private slugify;
}
