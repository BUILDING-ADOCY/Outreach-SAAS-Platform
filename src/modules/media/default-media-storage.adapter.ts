import { Injectable } from '@nestjs/common';
import { MediaStorageAdapter } from './media-storage.interface';

@Injectable()
export class DefaultMediaStorageAdapter implements MediaStorageAdapter {
  normalizeFileName(fileName: string): string {
    return fileName.trim().replace(/\s+/g, '-').toLowerCase();
  }

  normalizeUrl(url: string): string {
    return url.trim();
  }
}
