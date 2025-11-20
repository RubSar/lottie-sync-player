import { type ChangeEvent, type DragEvent, useCallback, useState } from 'react';
import clsx from 'clsx';
import {
  getFileExtension,
  getValidExtensions,
} from '@/features/uploader/utils/fileValidation';
import { FALLBACK_EXTENSION, UPLOADER_MAX_COUNT } from '@/core/config/uploader';

interface FileUploaderProps {
  onFileLoad: (files: File[]) => void;
  multiple?: boolean;
  maxCount?: number;
  accepts?: string;
}

export const FileUploader = ({
  onFileLoad,
  maxCount = UPLOADER_MAX_COUNT,
  accepts = FALLBACK_EXTENSION,
  multiple = true,
}: FileUploaderProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = useCallback(
    (files: FileList | File[]) => {
      const fileArray = Array.from(files);

      const validFiles: File[] = [];
      const errors: string[] = [];
      const validExtensions = getValidExtensions(accepts);

      // Process up to maxCount files
      const maxFiles = maxCount;
      const filesToProcess = fileArray.slice(0, maxFiles);

      filesToProcess.forEach((file) => {
        const fileExtension = getFileExtension(file.name);
        if (validExtensions.includes(fileExtension)) {
          validFiles.push(file);
        } else {
          const expectedExtensions = validExtensions.join(', ');
          errors.push(
            `${file.name} is not a valid file. Expected: ${expectedExtensions}`,
          );
        }
      });

      if (fileArray.length > maxFiles) {
        errors.push(
          `Only the first ${maxFiles} files will be processed. ${fileArray.length - maxFiles} file(s) ignored.`,
        );
      }

      if (errors.length > 0) {
        setError(errors.join('\n'));
      } else {
        setError(null);
      }
      onFileLoad(validFiles);
    },
    [onFileLoad, accepts, maxCount],
  );

  const handleFileChange = (ev: ChangeEvent<HTMLInputElement>) => {
    const files = ev.target.files;
    if (files && files.length > 0) {
      handleFiles(files);
    }
    // Reset input so the same file can be selected again
    ev.target.value = '';
  };

  const handleDragOver = (ev: DragEvent<HTMLDivElement>) => {
    ev.preventDefault();
    ev.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (ev: DragEvent<HTMLDivElement>) => {
    ev.preventDefault();
    ev.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (ev: DragEvent<HTMLDivElement>) => {
    ev.preventDefault();
    ev.stopPropagation();
    setIsDragging(false);

    const files = ev.dataTransfer.files;
    if (files && files.length > 0) {
      handleFiles(files);
    }
  };

  return (
    <>
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={clsx(
          'border-2 border-dashed rounded-lg p-8 text-center transition-colors hover:border-gray-400 cursor-pointer',
          {
            'border-blue-500 bg-blue-50': isDragging,
            'border-gray-300 bg-gray-50': !isDragging,
          },
        )}
      >
        <input
          type="file"
          accept={accepts}
          onChange={handleFileChange}
          className="hidden"
          id="lottie-file-input"
          multiple={multiple}
        />
        <label htmlFor="lottie-file-input" className="cursor-pointer">
          <div className="flex flex-col items-center space-y-2">
            <svg
              className="text-gray-400 w-[60px]"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
            <p className="text-gray-600 font-medium">
              {isDragging
                ? `Drop your ${accepts} files here`
                : 'Click to upload or drag and drop'}
            </p>
            <p className="text-sm text-gray-500">
              {accepts} files
              {maxCount === 1 ? '' : ` (up to ${maxCount} files)`}
            </p>
          </div>
        </label>
      </div>
      {error && (
        <div className="mt-2 text-sm text-red-600 bg-red-50 p-2 rounded">
          {error}
        </div>
      )}
    </>
  );
};
