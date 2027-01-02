export type ActivityKind = 'document' | 'search' | 'scan' | 'qr';
export type HistoryKind = 'conversation' | ActivityKind;

export type ActivityTarget =
  | { type: 'document'; documentId: string; spaceId: string; name: string; fileKind: 'pdf' | 'image' }
  | { type: 'search'; query: string }
  | { type: 'scan'; summary: string; keyPoints: string[]; dates: string[] }
  | { type: 'qr'; payload: string };

// Une ligne de l'historique : conversation (venue des conversations) ou activité locale.
export type HistoryItem = {
  id: string;
  kind: HistoryKind;
  title: string;
  subtitle: string | null;
  at: string; // date ISO
  target: ActivityTarget | { type: 'conversation'; conversationId: string; spaceId: string | null };
};

export type HistoryFilter = 'all' | HistoryKind;
