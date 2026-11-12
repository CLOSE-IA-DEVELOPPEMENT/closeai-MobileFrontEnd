const MONTHS = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
];

// Format attendu dans la maquette : « 31 oct. 2026 ».
export function formatDocumentDate(iso: string): string {
  const date = new Date(iso);
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

// Format attendu dans la maquette : « 840 Ko », « 2,3 Mo ».
export function formatFileSize(bytes: number | null): string {
  if (bytes === null) return '—';
  const kilo = 1024;
  const mega = kilo * kilo;
  if (bytes < mega) return `${Math.max(1, Math.round(bytes / kilo))} Ko`;
  return `${(bytes / mega).toFixed(1).replace('.', ',')} Mo`;
}

export function extensionOf(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  return dot > 0 ? fileName.slice(dot + 1).toLowerCase() : '';
}
