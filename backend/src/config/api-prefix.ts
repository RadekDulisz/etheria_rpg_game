const DEFAULT_API_PREFIX = 'api';

export function getApiPrefix(): string {
  const configured = process.env.API_PREFIX?.trim() || DEFAULT_API_PREFIX;
  return configured.replace(/^\/+|\/+$/g, '');
}

export function apiPath(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `/${getApiPrefix()}${normalizedPath}`;
}
