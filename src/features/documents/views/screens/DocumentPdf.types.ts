export type DocumentPdfProps = {
  sourceUrl: string;
  progress: number;
  onLoadProgress: (progress: number) => void;
  onLoadComplete: (numberOfPages: number) => void;
  onPageChanged: (page: number) => void;
  onError: () => void;
  loadingLabel: string;
  openLabel: string;
  webHint: string;
};
