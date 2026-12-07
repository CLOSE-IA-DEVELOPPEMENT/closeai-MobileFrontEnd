import axios from 'axios';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

export const isApiConfigured = Boolean(API_URL);

export const httpClient = axios.create({
  baseURL: API_URL,
  timeout: 15_000,
});


let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}


httpClient.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});