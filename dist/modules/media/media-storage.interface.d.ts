export interface MediaStorageAdapter {
    normalizeFileName(fileName: string): string;
    normalizeUrl(url: string): string;
}
export declare const MEDIA_STORAGE_ADAPTER = "MEDIA_STORAGE_ADAPTER";
