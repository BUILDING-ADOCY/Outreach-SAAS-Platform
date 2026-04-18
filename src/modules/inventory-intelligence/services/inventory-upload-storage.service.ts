import type { Express } from 'express';
import { createHash, randomUUID } from 'crypto';
import { mkdir, readFile, writeFile } from 'fs/promises';
import { basename, dirname, extname, resolve } from 'path';
import { Injectable } from '@nestjs/common';

@Injectable()
export class InventoryUploadStorageService {
  async storeUploadedFile(input: {
    bakeryId: string;
    file: Express.Multer.File;
  }): Promise<{
    checksum: string;
    originalName: string;
    size: number;
    storagePath: string;
    storedFileName: string;
  }> {
    const extension = extname(input.file.originalname).toLowerCase() || '.bin';
    const baseName =
      this.normalizeFileName(
        basename(input.file.originalname, extname(input.file.originalname)),
      ) || 'inventory-upload';
    const storedFileName = `${Date.now()}-${randomUUID()}-${baseName}${extension}`;
    const absolutePath = resolve(
      this.getUploadDirectory(),
      input.bakeryId,
      storedFileName,
    );

    await mkdir(dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, input.file.buffer);

    return {
      checksum: createHash('sha256').update(input.file.buffer).digest('hex'),
      originalName: input.file.originalname.trim() || storedFileName,
      size: input.file.size,
      storagePath: absolutePath,
      storedFileName,
    };
  }

  async readStoredFile(storagePath: string): Promise<Buffer> {
    return readFile(storagePath);
  }

  private getUploadDirectory(): string {
    return resolve(process.cwd(), 'storage/inventory-uploads');
  }

  private normalizeFileName(value: string): string {
    return value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9.-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }
}
