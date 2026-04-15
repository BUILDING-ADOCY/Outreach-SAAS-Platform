import { CreateMediaDto } from './dto/create-media.dto';
import { QueryMediaDto } from './dto/query-media.dto';
import { UpdateMediaDto } from './dto/update-media.dto';
import { MediaService } from './media.service';
export declare class MediaController {
    private readonly mediaService;
    constructor(mediaService: MediaService);
    createMedia(bakeryId: string, uploadedBy: string, dto: CreateMediaDto): Promise<{
        message: string;
        data: import("./entities/media.entity").Media;
    }>;
    listMedia(bakeryId: string, query: QueryMediaDto): Promise<{
        message: string;
        data: import("./entities/media.entity").Media[];
    }>;
    getMedia(bakeryId: string, mediaId: string): Promise<{
        message: string;
        data: import("./entities/media.entity").Media;
    }>;
    updateMedia(bakeryId: string, mediaId: string, dto: UpdateMediaDto): Promise<{
        message: string;
        data: import("./entities/media.entity").Media;
    }>;
    removeMedia(bakeryId: string, mediaId: string): Promise<{
        message: string;
        data: null;
    }>;
}
