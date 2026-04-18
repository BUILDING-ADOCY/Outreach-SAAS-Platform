import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Express } from 'express';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateMediaDto } from './dto/create-media.dto';
import { QueryMediaDto } from './dto/query-media.dto';
import { UploadMediaDto } from './dto/upload-media.dto';
import { UpdateMediaDto } from './dto/update-media.dto';
import { Media } from './entities/media.entity';
import {
  MEDIA_STORAGE_ADAPTER,
  MediaStorageAdapter,
} from './media-storage.interface';

@Injectable()
export class MediaService {
  constructor(
    @InjectRepository(Media)
    private readonly mediaRepository: Repository<Media>,
    @Inject(MEDIA_STORAGE_ADAPTER)
    private readonly storageAdapter: MediaStorageAdapter,
  ) {}

  async createMedia(
    bakeryId: string,
    uploadedBy: string,
    dto: CreateMediaDto,
  ): Promise<Media> {
    return this.mediaRepository.save(
      this.mediaRepository.create({
        bakeryId,
        uploadedBy,
        fileName: this.storageAdapter.normalizeFileName(dto.fileName),
        originalName: dto.originalName.trim(),
        mimeType: dto.mimeType.trim(),
        size: dto.size,
        url: this.storageAdapter.normalizeUrl(dto.url),
        altText: dto.altText?.trim() ?? null,
      }),
    );
  }

  async uploadMedia(
    bakeryId: string,
    uploadedBy: string,
    file: Express.Multer.File | undefined,
    dto: UploadMediaDto,
    publicBaseUrl?: string | null,
  ): Promise<Media> {
    if (!file) {
      throw new BadRequestException('Media file is required');
    }

    if (!file.mimetype?.startsWith('image/')) {
      throw new BadRequestException('Only image uploads are supported');
    }

    if (!file.buffer?.length) {
      throw new BadRequestException('Uploaded media file is empty');
    }

    const storedMedia = await this.storageAdapter.storeUploadedFile({
      bakeryId,
      file,
      publicBaseUrl,
    });

    return this.mediaRepository.save(
      this.mediaRepository.create({
        bakeryId,
        uploadedBy,
        fileName: storedMedia.fileName,
        originalName: file.originalname.trim() || storedMedia.fileName,
        mimeType: file.mimetype.trim(),
        size: file.size,
        url: storedMedia.url,
        altText: dto.altText?.trim() ?? null,
      }),
    );
  }

  async listMedia(bakeryId: string, query: QueryMediaDto): Promise<Media[]> {
    const qb = this.mediaRepository
      .createQueryBuilder('media')
      .where('media.bakeryId = :bakeryId', { bakeryId })
      .andWhere('media.deletedAt IS NULL');

    if (query.search) {
      qb.andWhere(
        "(LOWER(media.originalName) LIKE :search OR LOWER(COALESCE(media.altText, '')) LIKE :search OR LOWER(media.mimeType) LIKE :search)",
        {
          search: `%${query.search.trim().toLowerCase()}%`,
        },
      );
    }

    qb.orderBy('media.createdAt', 'DESC');

    return qb.getMany();
  }

  async getMediaById(bakeryId: string, mediaId: string): Promise<Media> {
    const media = await this.mediaRepository.findOne({
      where: {
        id: mediaId,
        bakeryId,
      },
    });

    if (!media) {
      throw new NotFoundException('Media asset not found');
    }

    return media;
  }

  async updateMedia(
    bakeryId: string,
    mediaId: string,
    dto: UpdateMediaDto,
  ): Promise<Media> {
    const media = await this.getMediaById(bakeryId, mediaId);

    if (dto.altText !== undefined) {
      media.altText = dto.altText.trim();
    }

    return this.mediaRepository.save(media);
  }

  async removeMedia(bakeryId: string, mediaId: string): Promise<void> {
    const media = await this.getMediaById(bakeryId, mediaId);
    await this.storageAdapter.removeStoredFile(media.url);
    await this.mediaRepository.softDelete({
      id: mediaId,
      bakeryId,
    });
  }
}
