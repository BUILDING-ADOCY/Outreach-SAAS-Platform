"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractIdentityTokens = extractIdentityTokens;
function extractIdentityTokens(request, sessionCookieName = 'bk_session') {
    const cookieHeader = request.headers.cookie;
    const normalizedCookieHeader = Array.isArray(cookieHeader)
        ? cookieHeader.join(';')
        : (cookieHeader ?? '');
    const cookies = new Map(normalizedCookieHeader
        .split(';')
        .map((entry) => entry.trim())
        .filter(Boolean)
        .map((entry) => {
        const [name, ...rest] = entry.split('=');
        return [name, rest.join('=')];
    }));
    const csrfHeader = request.headers['x-csrf-token'];
    return {
        sessionToken: cookies.get(sessionCookieName) ?? '',
        csrfToken: typeof csrfHeader === 'string'
            ? csrfHeader
            : Array.isArray(csrfHeader)
                ? csrfHeader[0]
                : undefined,
    };
}
