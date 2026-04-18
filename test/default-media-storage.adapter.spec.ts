import { existsSync, mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { ConfigService } from '@nestjs/config';
import type { Express } from 'express';
import { DefaultMediaStorageAdapter } from '../src/modules/media/default-media-storage.adapter';

describe('DefaultMediaStorageAdapter', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'bakestack-media-'));
  });

  afterEach(() => {
    rmSync(tempDir, {
      recursive: true,
      force: true,
    });
  });

  it('stores uploaded files with a public URL and removes them safely', async () => {
    const configService = {
      get: jest.fn((key: string, defaultValue?: unknown) => {
        const values: Record<string, unknown> = {
          'app.media.uploadDir': tempDir,
          'app.media.publicPath': '/uploads',
          'app.publicAppUrl': null,
        };

        return values[key] ?? defaultValue;
      }),
    } as unknown as ConfigService;

    const adapter = new DefaultMediaStorageAdapter(configService);
    const stored = await adapter.storeUploadedFile({
      bakeryId: 'bakery_1',
      publicBaseUrl: 'http://localhost:3002',
      file: {
        originalname: 'Hero Banner.PNG',
        mimetype: 'image/png',
        buffer: Buffer.from('image-bytes'),
      } as Express.Multer.File,
    });

    const storedPath = stored.url.replace('http://localhost:3002/uploads/', '');
    const absolutePath = join(tempDir, storedPath);

    expect(stored.fileName).toMatch(/\.png$/);
    expect(stored.url).toMatch(/^http:\/\/localhost:3002\/uploads\/bakery_1\//);
    expect(existsSync(absolutePath)).toBe(true);

    await adapter.removeStoredFile(stored.url);

    expect(existsSync(absolutePath)).toBe(false);
  });
});
