// Le QR code imprimé depuis le site contient « closeia:equipment:<identifiant> ».
const CODE = /^closeia:equipment:([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i;

export function parseEquipmentCode(data: string): string | null {
  return CODE.exec(data.trim())?.[1].toLowerCase() ?? null;
}
