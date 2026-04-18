import type { Express } from 'express';
import { mkdir, rm, writeFile } from 'fs/promises';
import { basename, dirname, extname, resolve, sep } from 'path';
import { randomUUID } from 'crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MediaStorageAdapter } from './media-storage.interface';
import { normalizeMediaPublicPath, trimTrailingSlash } from './media-path.util';

@Injectable()
export class DefaultMediaStorageAdapter implements MediaStorageAdapter {
  constructor(private readonly configService: ConfigService) {}

  normalizeFileName(fileName: string): string {
    return fileName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9.-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }

  normalizeUrl(url: string): string {
    return url.trim();
  }

  async storeUploadedFile(input: {
    bakeryId: string;
    file: Express.Multer.File;
    publicBaseUrl?: string | null;
  }): Promise<{
    fileName: string;
    url: string;
  }> {
    const extension =
      extname(input.file.originalname).toLowerCase() ||
      this.extensionFromMimeType(input.file.mimetype);
    const baseName =
      this.normalizeFileName(
        basename(input.file.originalname, extname(input.file.originalname)),
      ) || 'asset';
    const storedFileName = `${Date.now()}-${randomUUID()}-${baseName}${extension}`;
    const relativePath = `${input.bakeryId}/${storedFileName}`;
    const storagePath = resolve(this.getUploadDir(), relativePath);

    await mkdir(dirname(storagePath), { recursive: true });
    await writeFile(storagePath, input.file.buffer);

    const publicPath = `${this.getPublicPath()}/${relativePath}`;

    return {
      fileName: storedFileName,
      url: this.buildPublicUrl(publicPath, input.publicBaseUrl),
    };
  }

  async removeStoredFile(url: string): Promise<void> {
    const relativePath = this.getRelativeStoredPath(url);

    if (!relativePath) {
      return;
    }

    const uploadDir = this.getUploadDir();
    const absolutePath = resolve(uploadDir, relativePath);

    if (
      absolutePath !== uploadDir &&
      !absolutePath.startsWith(`${uploadDir}${sep}`)
    ) {
      return;
    }

    await rm(absolutePath, {
      force: true,
    });
  }

  private getUploadDir(): string {
    return resolve(
      process.cwd(),
      this.configService.get<string>('app.media.uploadDir', 'storage/media'),
    );
  }

  private getPublicPath(): string {
    return normalizeMediaPublicPath(
      this.configService.get<string>('app.media.publicPath', '/uploads'),
    );
  }

  private buildPublicUrl(
    publicPath: string,
    requestBaseUrl?: string | null,
  ): string {
    const configuredBaseUrl = this.configService.get<string | null>(
      'app.publicAppUrl',
      null,
    );
    const baseUrl = trimTrailingSlash(
      configuredBaseUrl?.trim() || requestBaseUrl?.trim() || '',
    );

    return baseUrl ? `${baseUrl}${publicPath}` : publicPath;
  }

  private getRelativeStoredPath(url: string): string | null {
    const publicPath = this.getPublicPath();
    const pathname = this.extractPathname(url);

    if (!pathname.startsWith(`${publicPath}/`)) {
      return null;
    }

    return decodeURIComponent(pathname.slice(publicPath.length + 1));
  }

  private extractPathname(url: string): string {
    if (/^https?:\/\//i.test(url)) {
      try {
        return new URL(url).pathname;
      } catch {
        return url;
      }
    }

    return url.startsWith('/') ? url : `/${url}`;
  }

  private extensionFromMimeType(mimeType: string): string {
    switch (mimeType) {
      case 'image/jpeg':
        return '.jpg';
      case 'image/png':
        return '.png';
      case 'image/webp':
        return '.webp';
      case 'image/gif':
        return '.gif';
      case 'image/svg+xml':
        return '.svg';
      case 'image/avif':
        return '.avif';
      default:
        return '';
    }
  }
}
