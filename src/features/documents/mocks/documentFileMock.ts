import { File } from 'expo-file-system';
import {
  createDocumentFileError,
  type DocumentFileRequest,
  type DocumentFileResult,
} from '../models/documentFile.types';



const DELAY_MS = 700;
const PAGES = 5;
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// PDF minimal à N pages (texte ASCII uniquement, positions de la table calculées).
export function buildDemoPdf(pages: number): string {
  const objects: string[] = [];
  const pageIds = Array.from({ length: pages }, (_, i) => 3 + i * 2);
  const fontId = 3 + pages * 2;

  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages} >>`;
  for (let i = 0; i < pages; i += 1) {
    const pageId = pageIds[i];
    const stream = `BT /F1 28 Tf 60 740 Td (Document de demonstration) Tj ET\nBT /F1 56 Tf 60 640 Td (Page ${i + 1}) Tj ET`;
    objects[pageId] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${pageId + 1} 0 R >>`;
    objects[pageId + 1] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  }
  objects[fontId] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';

  let out = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (let id = 1; id <= fontId; id += 1) {
    offsets[id] = out.length;
    out += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }
  const xref = out.length;
  out += `xref\n0 ${fontId + 1}\n0000000000 65535 f \n`;
  for (let id = 1; id <= fontId; id += 1) out += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  out += `trailer\n<< /Size ${fontId + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return out;
}

// Image BMP 24 bits (dégradé bordeaux → orange), sans compression.
export function buildDemoBmp(width: number, height: number): Uint8Array {
  const rowSize = Math.ceil((width * 3) / 4) * 4;
  const dataSize = rowSize * height;
  const bytes = new Uint8Array(54 + dataSize);
  const view = new DataView(bytes.buffer);
  bytes[0] = 0x42;
  bytes[1] = 0x4d;
  view.setUint32(2, bytes.length, true);
  view.setUint32(10, 54, true);
  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, height, true);
  view.setUint16(26, 1, true);
  view.setUint16(28, 24, true);
  view.setUint32(34, dataSize, true);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const t = x / (width - 1);
      const offset = 54 + y * rowSize + x * 3;
      bytes[offset] = Math.round(0x1a + (0x00 - 0x1a) * t); // B
      bytes[offset + 1] = Math.round(0x0d + (0x7c - 0x0d) * t); // G
      bytes[offset + 2] = Math.round(0x6a + (0xf5 - 0x6a) * t); // R
    }
  }
  return bytes;
}

export async function getMockDocumentFile(
  request: DocumentFileRequest,
  destination: File,
  onProgress?: (ratio: number | null) => void,
): Promise<DocumentFileResult> {
  const id = request.documentId.toLowerCase();
  if (process.env.EXPO_PUBLIC_MOCK_REFERENCES_ERROR === 'true') throw createDocumentFileError('network');
  for (const step of [0.25, 0.5, 0.75]) {
    onProgress?.(step);
    await wait(DELAY_MS / 4);
  }
  if (id.includes('forbidden')) throw createDocumentFileError('forbidden');
  if (id.includes('deleted')) throw createDocumentFileError('not_found');
  if (id.includes('large')) throw createDocumentFileError('too_large');

  destination.create({ overwrite: true, intermediates: true });
  if (request.kind === 'pdf') await destination.write(buildDemoPdf(PAGES));
  else await destination.write(buildDemoBmp(240, 160));
  onProgress?.(1);
  return { uri: destination.uri, fromCache: false };
}