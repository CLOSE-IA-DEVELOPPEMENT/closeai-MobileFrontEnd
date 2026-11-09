import axios from 'axios';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

export const isApiConfigured = Boolean(API_URL);

export const httpClient = axios.create({
  baseURL: API_URL,
  timeout: 15_000,
});

// TODO (avec le backend) : un intercepteur qui ajoute l'en-tête Authorization
// avec le jeton de session lu dans expo-secure-store.