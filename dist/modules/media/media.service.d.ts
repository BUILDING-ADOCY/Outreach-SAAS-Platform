import { Repository } from 'typeorm';
import { CreateMediaDto } from './dto/create-media.dto';
import { QueryMediaDto } from './dto/query-media.dto';
import { UpdateMediaDto } from './dto/update-media.dto';
import { Media } from './entities/media.entity';
import { MediaStorageAdapter } from './media-storage.interface';
export declare class MediaService {
    private readonly mediaRepository;
    private readonly storageAdapter;
    constructor(mediaRepository: Repository<Media>, storageAdapter: MediaStorageAdapter);
    createMedia(bakeryId: string, uploadedBy: string, dto: CreateMediaDto): Promise<Media>;
    listMedia(bakeryId: string, query: QueryMediaDto): Promise<Media[]>;
    getMediaById(bakeryId: string, mediaId: string): Promise<Media>;
    updateMedia(bakeryId: string, mediaId: string, dto: UpdateMediaDto): Promise<Media>;
    removeMedia(bakeryId: string, mediaId: string): Promise<void>;
}
