import { MediaStorageAdapter } from './media-storage.interface';
export declare class DefaultMediaStorageAdapter implements MediaStorageAdapter {
    normalizeFileName(fileName: string): string;
    normalizeUrl(url: string): string;
}
