export const DEFAULT_MEDIA_PUBLIC_PATH = '/uploads';

export const normalizeMediaPublicPath = (
  value: string | null | undefined,
): string => {
  const normalized = (value ?? '').trim();

  if (!normalized || normalized === '/') {
    return DEFAULT_MEDIA_PUBLIC_PATH;
  }

  return `/${normalized.replace(/^\/+|\/+$/g, '')}`;
};

export const trimTrailingSlash = (value: string): string =>
  value.replace(/\/+$/g, '');
