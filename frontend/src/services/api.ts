import type { ApiErrorResponse, ApiSuccessResponse } from '@/types';

const AUTH_TOKEN_KEY = 'pti_auth_token';

const rawApiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const API_BASE_URL = rawApiUrl.replace(/\/+$/, '');

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string): void {
  try {
    window.localStorage.setItem(AUTH_TOKEN_KEY, token);
  } catch {
    // Ignore storage quota / private mode failures.
  }
}

export function clearStoredToken(): void {
  try {
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // Ignore storage failures.
  }
}

export interface ApiAuthHandlers {
  onUnauthorized?: () => void;
  onForbidden?: (message: string) => void;
}

let authHandlers: ApiAuthHandlers = {};

export function setApiAuthHandlers(handlers: ApiAuthHandlers): void {
  authHandlers = handlers;
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: ApiErrorResponse['error']['details'];

  constructor(
    status: number,
    code: string,
    message: string,
    details?: ApiErrorResponse['error']['details']
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  skipAuth?: boolean;
}

function buildRequestUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { body, headers: customHeaders, skipAuth = false, ...rest } = options;

  const headers = new Headers(customHeaders);
  if (body !== undefined && !(body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (!skipAuth) {
    const token = getStoredToken();
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  let response: Response;
  try {
    response = await fetch(buildRequestUrl(path), {
      ...rest,
      headers,
      body:
        body === undefined
          ? undefined
          : body instanceof FormData
            ? body
            : JSON.stringify(body),
    });
  } catch {
    throw new ApiClientError(
      0,
      'NETWORK_ERROR',
      'Unable to connect to the server. Please check your connection and try again.'
    );
  }

  let parsedBody: ApiSuccessResponse<T> | ApiErrorResponse | null = null;
  try {
    parsedBody = (await response.json()) as ApiSuccessResponse<T> | ApiErrorResponse;
  } catch {
    parsedBody = null;
  }

  if (!response.ok || !parsedBody || !parsedBody.success) {
    const errorCode =
      parsedBody && !parsedBody.success ? parsedBody.error.code : 'REQUEST_FAILED';
    const errorMessage =
      parsedBody && !parsedBody.success
        ? parsedBody.error.message
        : `Request failed with status ${response.status}`;
    const errorDetails =
      parsedBody && !parsedBody.success ? parsedBody.error.details : undefined;

    if (response.status === 401 && !skipAuth) {
      clearStoredToken();
      authHandlers.onUnauthorized?.();
    } else if (response.status === 403 && !skipAuth) {
      authHandlers.onForbidden?.(errorMessage);
    }

    throw new ApiClientError(response.status, errorCode, errorMessage, errorDetails);
  }

  return parsedBody.data;
}

export const api = {
  get: <T>(path: string, options?: ApiRequestOptions) =>
    apiRequest<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
    apiRequest<T>(path, { ...options, method: 'POST', body }),
  put: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
    apiRequest<T>(path, { ...options, method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
    apiRequest<T>(path, { ...options, method: 'PATCH', body }),
  delete: <T>(path: string, options?: ApiRequestOptions) =>
    apiRequest<T>(path, { ...options, method: 'DELETE' }),
};
