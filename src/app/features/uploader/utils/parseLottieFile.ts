import JSZip from 'jszip';

/**
 * Interface for parsed Lottie file data
 * Contains only the essential animation data
 */
export interface ParsedLottieFile {
  /** Parsed animation JSON data */
  animationJson: object;
  /** Blob URL for the original file (needed for DotLottie player) */
  blobUrl: string;
  /** Original File object (for reference) */
  file: File;
}

/**
 * Validates that JSON looks like a Lottie animation
 */
function isValidLottieAnimation(json: JSON): boolean {
  if (!json || typeof json !== 'object') {
    return false;
  }
  // Check for common Lottie animation properties
  return (
    'v' in json ||
    'fr' in json ||
    'ip' in json ||
    'op' in json ||
    'layers' in json ||
    'assets' in json
  );
}

/**
 * Parses a .lottie file (ZIP archive) or a .json file and extracts the animation JSON data.
 *
 * @param file - The .lottie or .json file to parse
 * @returns Promise resolving to ParsedLottieFile with animation JSON and blob URL
 */
export const parseLottieFile = async (
  file: File,
): Promise<ParsedLottieFile> => {
  const blobUrl = URL.createObjectURL(file);

  try {
    // Handle plain JSON files
    if (file.name.endsWith('.json')) {
      const text = await file.text();
      const animationJson = JSON.parse(text);

      if (!isValidLottieAnimation(animationJson)) {
        throw new Error(
          'Invalid Lottie JSON file: missing required animation properties',
        );
      }

      return {
        animationJson,
        blobUrl,
        file,
      };
    }

    // Handle .lottie files (ZIP archives)
    const zip = await JSZip.loadAsync(file);
    const allFiles = Object.keys(zip.files);

    // Try common animation file locations first
    const possiblePaths = [
      'animation.json',
      'animations/animation.json',
      'data.json',
      'animations/data.json',
    ];

    let animationFile: JSZip.JSZipObject | null = null;

    for (const path of possiblePaths) {
      const zipFile = zip.file(path);
      if (zipFile) {
        animationFile = zipFile;
        break;
      }
    }

    // If not found in common locations, search for any .json file that looks like a Lottie animation
    if (!animationFile) {
      for (const fileName of allFiles) {
        if (fileName.endsWith('.json') && !fileName.includes('manifest')) {
          const zipFile = zip.file(fileName);
          if (zipFile && !zipFile.dir) {
            try {
              const content = await zipFile.async('string');
              const parsed = JSON.parse(content);
              if (isValidLottieAnimation(parsed)) {
                animationFile = zipFile;
                break;
              }
            } catch {
              // Not a valid Lottie animation, continue searching
            }
          }
        }
      }
    }

    if (!animationFile) {
      throw new Error(
        `Invalid .lottie file: animation JSON not found in archive`,
      );
    }

    // Parse and return the animation JSON
    const animationJson = JSON.parse(await animationFile.async('string'));

    return {
      animationJson,
      blobUrl,
      file,
    };
  } catch (error) {
    // Clean up blob URL on error
    URL.revokeObjectURL(blobUrl);
    if (error instanceof Error) {
      throw new Error(`Failed to parse file: ${error.message}`);
    }
    throw new Error('Failed to parse file: Unknown error');
  }
};
