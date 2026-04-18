"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.trimTrailingSlash = exports.normalizeMediaPublicPath = exports.DEFAULT_MEDIA_PUBLIC_PATH = void 0;
exports.DEFAULT_MEDIA_PUBLIC_PATH = '/uploads';
const normalizeMediaPublicPath = (value) => {
    const normalized = (value ?? '').trim();
    if (!normalized || normalized === '/') {
        return exports.DEFAULT_MEDIA_PUBLIC_PATH;
    }
    return `/${normalized.replace(/^\/+|\/+$/g, '')}`;
};
exports.normalizeMediaPublicPath = normalizeMediaPublicPath;
const trimTrailingSlash = (value) => value.replace(/\/+$/g, '');
exports.trimTrailingSlash = trimTrailingSlash;
