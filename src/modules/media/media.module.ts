import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DefaultMediaStorageAdapter } from './default-media-storage.adapter';
import { MEDIA_STORAGE_ADAPTER } from './media-storage.interface';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';
import { Media } from './entities/media.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Media])],
  controllers: [MediaController],
  providers: [
    MediaService,
    DefaultMediaStorageAdapter,
    {
      provide: MEDIA_STORAGE_ADAPTER,
      useExisting: DefaultMediaStorageAdapter,
    },
  ],
  exports: [MediaService, TypeOrmModule],
})
export class MediaModule {}
