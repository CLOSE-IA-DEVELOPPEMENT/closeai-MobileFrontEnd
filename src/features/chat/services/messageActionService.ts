import { isOnline } from '@/features/connection/services/connectionStore';
import { hideLocalReport, setLocalReport, setLocalSaved } from '@/features/offline/repositories/chat';
import { enqueueAction } from '@/features/offline/repositories/outbox';
import type { ReportPayload } from '@/features/offline/models/offline.types';
import { notifyOutboxChanged } from '@/features/offline/services/outboxStore';
import { quietly } from '@/features/offline/services/network';
import { httpClient, isApiConfigured } from '@/shared/api/httpClient';
import { isAxiosError } from 'axios';
// Données simulées : développement seulement.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const mock: typeof import('../mocks/conversationMock') | null = __DEV__ ? require('../mocks/conversationMock') : null;

import { createChatError, type ChatError, type MessageReport } from '../models/chat.types';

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

// ---------- Appels bruts (utilisés aussi par l'envoi différé) ----------
// POST /api/messages/:id/save (route facultative du contrat)
export async function sendSave(messageId: string): Promise<void> {
  try {
    await httpClient.post(`/messages/${encodeURIComponent(messageId)}/save`);
  } catch (error) {
    throw toChatError(error);
  }
}

// DELETE /api/messages/:id/save
export async function sendUnsave(messageId: string): Promise<void> {
  try {
    await httpClient.delete(`/messages/${encodeURIComponent(messageId)}/save`);
  } catch (error) {
    throw toChatError(error);
  }
}

// POST /api/messages/:id/report. Le motif et le commentaire sont lus par l'administration.
export async function sendReport(messageId: string, payload?: ReportPayload): Promise<void> {
  try {
    await httpClient.post(`/messages/${encodeURIComponent(messageId)}/report`, payload ?? {});
  } catch (error) {
    throw toChatError(error);
  }
}

// DELETE /api/messages/:id/report : retire un signalement traité de « Mes signalements ».
export async function sendHideReport(messageId: string): Promise<void> {
  try {
    await httpClient.delete(`/messages/${encodeURIComponent(messageId)}/report`);
  } catch (error) {
    throw toChatError(error);
  }
}

// ---------- Fonctions utilisées par l'écran ----------
// Hors ligne (ou réseau coupé en route) : l'action est faite tout de suite sur le téléphone,
// puis envoyée au retour du réseau. Le résultat dit si elle est partie ou si elle attend.
export type ActionResult = { queued: boolean };

async function withQueue(
  run: () => Promise<void>,
  queue: () => Promise<void>,
): Promise<ActionResult> {
  if (!isOnline()) {
    await queue();
    return { queued: true };
  }
  try {
    await run();
    return { queued: false };
  } catch (error) {
    if (isChatError(error) && error.kind === 'network') {
      await queue();
      return { queued: true };
    }
    throw error;
  }
}

function isChatError(value: unknown): value is ChatError {
  return typeof value === 'object' && value !== null && 'kind' in value;
}

export async function saveMessage(messageId: string): Promise<ActionResult> {
  if (!isApiConfigured) {
    mock?.setSaved(messageId, true);
    return { queued: false };
  }
  await quietly(setLocalSaved(messageId, true));
  try {
    return await withQueue(
      () => sendSave(messageId),
      async () => {
        await enqueueAction('save', messageId);
        notifyOutboxChanged();
      },
    );
  } catch (error) {
    await quietly(setLocalSaved(messageId, false)); // refus du serveur : on annule le marquage local
    throw error;
  }
}

export async function unsaveMessage(messageId: string): Promise<ActionResult> {
  if (!isApiConfigured) {
    mock?.setSaved(messageId, false);
    return { queued: false };
  }
  await quietly(setLocalSaved(messageId, false));
  try {
    return await withQueue(
      () => sendUnsave(messageId),
      async () => {
        await enqueueAction('unsave', messageId);
        notifyOutboxChanged();
      },
    );
  } catch (error) {
    await quietly(setLocalSaved(messageId, true));
    throw error;
  }
}

// Signalement tel qu'il s'affiche avant la réponse de l'administration.
export const newReport = (payload: ReportPayload): MessageReport => ({
  status: 'pending',
  reason: payload.reason,
  comment: payload.comment || null,
  reportedAt: new Date().toISOString(),
  reply: null,
  handledAt: null,
});

export async function reportMessage(messageId: string, payload: ReportPayload): Promise<ActionResult> {
  if (!isApiConfigured) return { queued: false };
  const result = await withQueue(
    () => sendReport(messageId, payload),
    async () => {
      await enqueueAction('report', messageId, payload);
      notifyOutboxChanged();
    },
  );
  await quietly(setLocalReport(messageId, newReport(payload)));
  return result;
}

export async function hideReport(messageId: string): Promise<ActionResult> {
  await quietly(hideLocalReport(messageId, true));
  try {
    return await withQueue(
      () => sendHideReport(messageId),
      async () => {
        await enqueueAction('hide_report', messageId);
        notifyOutboxChanged();
      },
    );
  } catch (error) {
    await quietly(hideLocalReport(messageId, false)); // refus du serveur : il revient dans la liste
    throw error;
  }
}
