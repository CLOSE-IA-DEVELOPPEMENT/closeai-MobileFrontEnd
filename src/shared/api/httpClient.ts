import axios from 'axios';
import Constants from 'expo-constants';
import { observeResponse } from './appStatus';

const APP_VERSION = Constants.expoConfig?.version ?? '';
const API_URL = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');

export const apiBaseUrl = API_URL || null;
export const isApiConfigured = Boolean(API_URL);

export const httpClient = axios.create({
  baseURL: API_URL,
  timeout: 15_000,
});

let accessToken: string | null = null;
let unauthorizedHandler: ((code?: string) => void) | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function setUnauthorizedHandler(handler: ((code?: string) => void) | null) {
  unauthorizedHandler = handler;
}
export function notifyUnauthorized(code?: string) {
  unauthorizedHandler?.(code);
}

httpClient.interceptors.request.use((config) => {
  if (APP_VERSION) config.headers['x-app-version'] = APP_VERSION; // permet au serveur d'exiger une version minimale
  if (accessToken && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

httpClient.interceptors.response.use(
  (response) => {
    observeResponse(response.status, response.data, response.config?.url ?? '', response.headers as Record<string, unknown>);
    return response;
  },
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response) {
      observeResponse(error.response.status, error.response.data, error.config?.url ?? '', error.response.headers as Record<string, unknown>);
    }
    if (axios.isAxiosError(error) && error.response?.status === 401 && accessToken) {
      const url = error.config?.url ?? '';
      const isLoginEndpoint =
        url.includes('/auth/google') || url.includes('/auth/login');
      if (!isLoginEndpoint) {
        const code =
          typeof error.response.data?.code === 'string'
            ? error.response.data.code
            : undefined;
        unauthorizedHandler?.(code);
      }
    }
    return Promise.reject(error);
  },
);
