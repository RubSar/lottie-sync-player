import { FALLBACK_EXTENSION } from '@/core/config/uploader';

// Get file extension from filename (handles cases like "file.lottie Copy")
export const getFileExtension = (filename: string): string => {
  const lastDotIndex = filename.lastIndexOf('.');
  if (lastDotIndex === -1 || lastDotIndex === filename.length - 1) {
    return '';
  }
  // Get everything after the last dot and convert to lowercase
  const extension = filename.substring(lastDotIndex).toLowerCase();

  // handle cases like "file.lottie Copy"
  return extension.split(' ')[0];
};

// Parse accepts prop to get valid extensions
export const getValidExtensions = (acceptString: string): string[] => {
  // Accept can be like ".lottie" or ".lottie,.json" or "audio/*,video/*"
  const parts = acceptString.split(',').map((part) => part.trim());
  const extensions: string[] = [];

  parts.forEach((part) => {
    if (part.startsWith('.')) {
      // Direct extension like ".lottie"
      extensions.push(part.toLowerCase());
    } else if (part.includes('/*')) {
      // MIME type like "audio/*" - we'll handle common cases
      const baseType = part.split('/')[0];
      if (baseType === 'application' || baseType === 'text') {
        // For now, we'll be permissive with MIME types
        // You can extend this if needed
      }
    }
  });

  return extensions.length > 0 ? extensions : [FALLBACK_EXTENSION]; // Default fallback
};
