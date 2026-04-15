import { AuthenticatedHttpRequest } from '../../common/interfaces/http-transport.interface';

export function extractIdentityTokens(
  request: AuthenticatedHttpRequest,
  sessionCookieName = 'bk_session',
): {
  sessionToken: string;
  csrfToken?: string;
} {
  const cookieHeader = request.headers.cookie;
  const normalizedCookieHeader = Array.isArray(cookieHeader)
    ? cookieHeader.join(';')
    : (cookieHeader ?? '');
  const cookies = new Map<string, string>(
    normalizedCookieHeader
      .split(';')
      .map((entry: string) => entry.trim())
      .filter(Boolean)
      .map((entry: string) => {
        const [name, ...rest] = entry.split('=');
        return [name, rest.join('=')];
      }),
  );
  const csrfHeader = request.headers['x-csrf-token'];

  return {
    sessionToken: cookies.get(sessionCookieName) ?? '',
    csrfToken:
      typeof csrfHeader === 'string'
        ? csrfHeader
        : Array.isArray(csrfHeader)
          ? csrfHeader[0]
          : undefined,
  };
}
