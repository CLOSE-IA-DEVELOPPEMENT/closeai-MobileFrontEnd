export type ArPlace = {
  id: string;
  code: string;
  name: string;
  description: string;
  x: number;
  y: number;
  floor: number;
};

export type ScanHighlight = {
  kind: 'date' | 'time' | 'contact';
  text: string;
  box: { x: number; y: number; w: number; h: number };
};

export type ScanResult = {
  text: string;
  summary: string;
  keyPoints: string[];
  dates: string[];
  answer: string | null;
  image: { width: number; height: number };
  highlights: ScanHighlight[];
  model: string;
};

export type ArMode = 'scan' | 'code' | 'guide' | 'model';
