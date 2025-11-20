import { useMemo } from 'react';
import clsx from 'clsx';
import { useAppMachineSelector, useAppMachine } from '@/core/hooks';
import { PlayerSlot } from '@/features/player/components/PlayerSlot';
import { GlobalControls } from '@/features/playback-controls/components/GlobalControls';
import {
  getDisplaySlots,
  getGridColumnClasses,
} from '@/features/layout/utils/layoutUtils';
import { useLayout } from '@/features/layout/hooks/useLayout';
import { useSlotsToRender } from '@/features/layout/hooks/useSlotsToRender';

export const MultiPlayerView = () => {
  const { send } = useAppMachine();
  const layout = useLayout();

  // Check if any files are already loaded (reactive)
  const hasAnyFiles = useAppMachineSelector((state) =>
    state.context.files.some((f) => f !== null && f.parsedFile !== null),
  );
  // Get files from app machine
  const files = useAppMachineSelector((state) => state.context.files);

  // Get isSingleFileMode from app machine
  const isSingleFileMode = useAppMachineSelector(
    (state) => state.context.isSingleFileMode,
  );

  // Convert files to ParsedLottieFile array format for getDisplaySlots
  const parsedFiles = useMemo(() => {
    return files.map((file) => file?.parsedFile || undefined);
  }, [files]);

  // Create display slots array with duplication behavior for 1-file case
  // When fileCount === 1 and layout > 1, duplicates the file to fill all slots
  // This only returns the VISIBLE portion - hidden files are preserved in parsedFiles
  const displaySlots = useMemo(
    () => getDisplaySlots(parsedFiles, layout),
    [parsedFiles, layout],
  );

  const slotsToRender = useSlotsToRender(displaySlots);

  const handleFileAdd = async (files: File[]) => {
    if (!hasAnyFiles) {
      // No files loaded yet - use LOAD_FILES (triggers layout update)
      send({ type: 'LOAD_FILES', files });
    } else {
      // Files already exist - use ADD_FILE for each file (no layout update)
      for (const file of files) {
        send({ type: 'ADD_FILE', file });
      }
    }
  };

  const handleFileRemove = (index: number) => {
    send({ type: 'REMOVE_FILE', slotIndex: index });
  };

  return (
    <div className="h-screen flex flex-col bg-gray-100">
      {/* Grid Container - Full height, no scrolling, only show layout-supported slots */}
      <div className="flex-1 min-h-0 overflow-hidden">
        <div
          className={clsx(
            'grid gap-[2px] h-full',
            getGridColumnClasses(layout),
            {
              // 2x2 layout: 2 rows, each taking half height
              'grid-rows-2': layout === '2x2',
              // 1x1, 1x2, 1x3 layouts: single row, each slot takes full height
              'grid-rows-1': layout !== '2x2',
            },
          )}
        >
          {slotsToRender.map((slotId, index) => {
            // Use displaySlots which only contains visible slots based on layout
            // Hidden files are preserved in parsedFiles but not displayed
            const fileForSlot = displaySlots[index] ?? null;

            return (
              <PlayerSlot
                key={slotId}
                slotIndex={index}
                parsedFile={fileForSlot}
                onFileAdd={handleFileAdd}
                isSingleFileMode={isSingleFileMode}
                onFileRemove={() => {
                  if (isSingleFileMode) {
                    // In single file mode, always remove from index 0
                    handleFileRemove(0);
                  } else {
                    // In normal mode, find the actual file index in the files array
                    // that corresponds to the file being displayed in this slot
                    const fileIndex = files.findIndex(
                      (f) => f?.parsedFile === fileForSlot,
                    );
                    if (fileIndex !== -1) {
                      handleFileRemove(fileIndex);
                    }
                  }
                }}
              />
            );
          })}
        </div>
      </div>

      <GlobalControls />
    </div>
  );
};
