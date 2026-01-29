
export interface GeneratedImage {
  id: string;
  url?: string; // Base64 data URL (optional for pending items)
  prompt: string;
  title?: string; // Short display title for the page
  style: string;
  createdAt: number;
  status?: 'pending' | 'generating' | 'success' | 'error';
  errorMessage?: string;
  retries?: number; // Track automatic retry attempts
}

export enum ArtStyle {
  SIMPLE = 'Simple & Cartoonish (Kids)',
  DETAILED = 'Realistic & Detailed (Adults)',
  MANDALA = 'Mandala & Patterned',
  ANIME = 'Anime Line Art',
}

export type GenerationStatus = 'idle' | 'loading' | 'success' | 'error';