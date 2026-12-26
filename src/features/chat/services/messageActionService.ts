import { httpClient, isApiConfigured } from '@/shared/api/httpClient';
import { isAxiosError } from 'axios';
// Données simulées : développement seulement.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const mock: typeof import('../mocks/conversationMock') | null = __DEV__ ? require('../mocks/conversationMock') : null;

import { createChatError, type ChatError } from '../models/chat.types';

function toChatError(error: unknown): ChatError {
  if (isAxiosError(error)) {
    if (!error.response) return createChatError('network');
    const status = error.response.status;
    const code = typeof error.response.data?.code === 'string' ? error.response.data.code : undefined;
    if (status === 401) return createChatError('unauthenticated', code);
    if (status === 403) return createChatError('forbidden', code);
    if (status === 404) return createChatError('not_found', code);
    if (status === 503) return createChatError('unavailable', code);
  }
  return createChatError('unknown');
}

// POST /api/messages/:id/save (route facultative du contrat)
export async function saveMessage(messageId: string): Promise<void> {
  if (!isApiConfigured) {
    mock?.setSaved(messageId, true);
    return;
  }
  try {
    await httpClient.post(`/messages/${encodeURIComponent(messageId)}/save`);
  } catch (error) {
    throw toChatError(error);
  }
}

// DELETE /api/messages/:id/save
export async function unsaveMessage(messageId: string): Promise<void> {
  if (!isApiConfigured) {
    mock?.setSaved(messageId, false);
    return;
  }
  try {
    await httpClient.delete(`/messages/${encodeURIComponent(messageId)}/save`);
  } catch (error) {
    throw toChatError(error);
  }
}

// POST /api/messages/:id/report : signale une réponse (le corps exact reste à confirmer avec le backend).
export async function reportMessage(messageId: string): Promise<void> {
  if (!isApiConfigured) return;
  try {
    await httpClient.post(`/messages/${encodeURIComponent(messageId)}/report`, {});
  } catch (error) {
    throw toChatError(error);
  }
}
