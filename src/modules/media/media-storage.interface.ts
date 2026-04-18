import type { Express } from 'express';

export interface MediaStorageAdapter {
  normalizeFileName(fileName: string): string;
  normalizeUrl(url: string): string;
  storeUploadedFile(input: {
    bakeryId: string;
    file: Express.Multer.File;
    publicBaseUrl?: string | null;
  }): Promise<{
    fileName: string;
    url: string;
  }>;
  removeStoredFile(url: string): Promise<void>;
}

export const MEDIA_STORAGE_ADAPTER = 'MEDIA_STORAGE_ADAPTER';
