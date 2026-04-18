"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MediaService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const media_entity_1 = require("./entities/media.entity");
const media_storage_interface_1 = require("./media-storage.interface");
let MediaService = class MediaService {
    constructor(mediaRepository, storageAdapter) {
        this.mediaRepository = mediaRepository;
        this.storageAdapter = storageAdapter;
    }
    async createMedia(bakeryId, uploadedBy, dto) {
        return this.mediaRepository.save(this.mediaRepository.create({
            bakeryId,
            uploadedBy,
            fileName: this.storageAdapter.normalizeFileName(dto.fileName),
            originalName: dto.originalName.trim(),
            mimeType: dto.mimeType.trim(),
            size: dto.size,
            url: this.storageAdapter.normalizeUrl(dto.url),
            altText: dto.altText?.trim() ?? null,
        }));
    }
    async uploadMedia(bakeryId, uploadedBy, file, dto, publicBaseUrl) {
        if (!file) {
            throw new common_1.BadRequestException('Media file is required');
        }
        if (!file.mimetype?.startsWith('image/')) {
            throw new common_1.BadRequestException('Only image uploads are supported');
        }
        if (!file.buffer?.length) {
            throw new common_1.BadRequestException('Uploaded media file is empty');
        }
        const storedMedia = await this.storageAdapter.storeUploadedFile({
            bakeryId,
            file,
            publicBaseUrl,
        });
        return this.mediaRepository.save(this.mediaRepository.create({
            bakeryId,
            uploadedBy,
            fileName: storedMedia.fileName,
            originalName: file.originalname.trim() || storedMedia.fileName,
            mimeType: file.mimetype.trim(),
            size: file.size,
            url: storedMedia.url,
            altText: dto.altText?.trim() ?? null,
        }));
    }
    async listMedia(bakeryId, query) {
        const qb = this.mediaRepository
            .createQueryBuilder('media')
            .where('media.bakeryId = :bakeryId', { bakeryId })
            .andWhere('media.deletedAt IS NULL');
        if (query.search) {
            qb.andWhere("(LOWER(media.originalName) LIKE :search OR LOWER(COALESCE(media.altText, '')) LIKE :search OR LOWER(media.mimeType) LIKE :search)", {
                search: `%${query.search.trim().toLowerCase()}%`,
            });
        }
        qb.orderBy('media.createdAt', 'DESC');
        return qb.getMany();
    }
    async getMediaById(bakeryId, mediaId) {
        const media = await this.mediaRepository.findOne({
            where: {
                id: mediaId,
                bakeryId,
            },
        });
        if (!media) {
            throw new common_1.NotFoundException('Media asset not found');
        }
        return media;
    }
    async updateMedia(bakeryId, mediaId, dto) {
        const media = await this.getMediaById(bakeryId, mediaId);
        if (dto.altText !== undefined) {
            media.altText = dto.altText.trim();
        }
        return this.mediaRepository.save(media);
    }
    async removeMedia(bakeryId, mediaId) {
        const media = await this.getMediaById(bakeryId, mediaId);
        await this.storageAdapter.removeStoredFile(media.url);
        await this.mediaRepository.softDelete({
            id: mediaId,
            bakeryId,
        });
    }
};
exports.MediaService = MediaService;
exports.MediaService = MediaService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(media_entity_1.Media)),
    __param(1, (0, common_1.Inject)(media_storage_interface_1.MEDIA_STORAGE_ADAPTER)),
    __metadata("design:paramtypes", [typeorm_2.Repository, Object])
], MediaService);
