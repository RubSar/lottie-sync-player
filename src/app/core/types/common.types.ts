import type { ParsedLottieFile } from '@/features/uploader/utils/parseLottieFile';

/**
 * FileSlot represents a single file slot in the application.
 * Each slot can contain a parsed Lottie file or be null (empty).
 */
export interface FileSlot {
  /** Unique identifier for this slot */
  id: string;
  /** Parsed Lottie file data, or null if slot is empty */
  parsedFile: ParsedLottieFile | null;
  /** Index of the slot (0-3) */
  index: number;
}

export type Nullable<T> = T | null;
