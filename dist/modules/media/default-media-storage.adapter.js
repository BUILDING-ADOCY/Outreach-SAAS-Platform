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
Object.defineProperty(exports, "__esModule", { value: true });
exports.DefaultMediaStorageAdapter = void 0;
const promises_1 = require("fs/promises");
const path_1 = require("path");
const crypto_1 = require("crypto");
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const media_path_util_1 = require("./media-path.util");
let DefaultMediaStorageAdapter = class DefaultMediaStorageAdapter {
    constructor(configService) {
        this.configService = configService;
    }
    normalizeFileName(fileName) {
        return fileName
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9.-]+/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-|-$/g, '');
    }
    normalizeUrl(url) {
        return url.trim();
    }
    async storeUploadedFile(input) {
        const extension = (0, path_1.extname)(input.file.originalname).toLowerCase() ||
            this.extensionFromMimeType(input.file.mimetype);
        const baseName = this.normalizeFileName((0, path_1.basename)(input.file.originalname, (0, path_1.extname)(input.file.originalname))) || 'asset';
        const storedFileName = `${Date.now()}-${(0, crypto_1.randomUUID)()}-${baseName}${extension}`;
        const relativePath = `${input.bakeryId}/${storedFileName}`;
        const storagePath = (0, path_1.resolve)(this.getUploadDir(), relativePath);
        await (0, promises_1.mkdir)((0, path_1.dirname)(storagePath), { recursive: true });
        await (0, promises_1.writeFile)(storagePath, input.file.buffer);
        const publicPath = `${this.getPublicPath()}/${relativePath}`;
        return {
            fileName: storedFileName,
            url: this.buildPublicUrl(publicPath, input.publicBaseUrl),
        };
    }
    async removeStoredFile(url) {
        const relativePath = this.getRelativeStoredPath(url);
        if (!relativePath) {
            return;
        }
        const uploadDir = this.getUploadDir();
        const absolutePath = (0, path_1.resolve)(uploadDir, relativePath);
        if (absolutePath !== uploadDir &&
            !absolutePath.startsWith(`${uploadDir}${path_1.sep}`)) {
            return;
        }
        await (0, promises_1.rm)(absolutePath, {
            force: true,
        });
    }
    getUploadDir() {
        return (0, path_1.resolve)(process.cwd(), this.configService.get('app.media.uploadDir', 'storage/media'));
    }
    getPublicPath() {
        return (0, media_path_util_1.normalizeMediaPublicPath)(this.configService.get('app.media.publicPath', '/uploads'));
    }
    buildPublicUrl(publicPath, requestBaseUrl) {
        const configuredBaseUrl = this.configService.get('app.publicAppUrl', null);
        const baseUrl = (0, media_path_util_1.trimTrailingSlash)(configuredBaseUrl?.trim() || requestBaseUrl?.trim() || '');
        return baseUrl ? `${baseUrl}${publicPath}` : publicPath;
    }
    getRelativeStoredPath(url) {
        const publicPath = this.getPublicPath();
        const pathname = this.extractPathname(url);
        if (!pathname.startsWith(`${publicPath}/`)) {
            return null;
        }
        return decodeURIComponent(pathname.slice(publicPath.length + 1));
    }
    extractPathname(url) {
        if (/^https?:\/\//i.test(url)) {
            try {
                return new URL(url).pathname;
            }
            catch {
                return url;
            }
        }
        return url.startsWith('/') ? url : `/${url}`;
    }
    extensionFromMimeType(mimeType) {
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
};
exports.DefaultMediaStorageAdapter = DefaultMediaStorageAdapter;
exports.DefaultMediaStorageAdapter = DefaultMediaStorageAdapter = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], DefaultMediaStorageAdapter);
