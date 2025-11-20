import { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { FileUploader } from '@/features/uploader/components/FileUploader';
import { PlayerSelection } from '@/features/player/components/PlayerSelection';
import {
  usePlayerActor,
  useAppMachineSelector,
  useAppMachine,
} from '@/core/hooks';
import type { ParsedLottieFile } from '@/features/uploader/utils/parseLottieFile';

import type { LayoutSlots } from '@/features/layout/types';
import { MAX_PLAYERS_COUNT } from '@/core/config/env';
import { Controls } from '@/features/playback-controls/components/Controls';
import { makePlayerId } from '@/features/player/utils/makeId';
import { Loading } from '@/ui/Loading';
import { PlayerFileError } from './PlayerFileError';

const LottieWebPlayer = lazy(() =>
  import('@/infrastructure/players/LottieWebPlayer').then((module) => ({
    default: module.LottieWebPlayer,
  })),
);

const DotLottiePlayer = lazy(() =>
  import('@/infrastructure/players/DotLottiePlayer').then((module) => ({
    default: module.DotLottiePlayer,
  })),
);

interface PlayerSlotProps {
  onFileAdd: (files: File[]) => Promise<void>;
  onFileRemove: VoidFunction;
  parsedFile: ParsedLottieFile | null;
  isSingleFileMode?: boolean;
  slotIndex: number;
}

/**
 * PlayerSlot Component
 *
 * Represents a single player section in the multi-player grid.
 * Each slot can have its own file upload, player selection, and player instance.
 * Shows an uploader when empty.
 */
export const PlayerSlot = ({
  onFileRemove,
  onFileAdd,
  parsedFile: propParsedFile,
  slotIndex,
  isSingleFileMode = false,
}: PlayerSlotProps) => {
  const [selectedPlayer, setSelectedPlayer] = useState<string>('DotLottie');

  // Get file from app machine context
  // In single file mode, always use the first file (index 0) for all slots
  // Otherwise, use the file at the slotIndex
  const file = useAppMachineSelector((state) => {
    const fileIndex = isSingleFileMode ? 0 : slotIndex;
    return state.context.files[fileIndex];
  });

  // Get all files to determine if any files are already uploaded
  const allFiles = useAppMachineSelector((state) => state.context.files);
  const hasAnyFiles = allFiles.some((f) => f !== null && f.parsedFile !== null);

  // Get current layout and send function for layout changes
  const layout = useAppMachineSelector((state) => state.context.layout);
  const { send } = useAppMachine();

  // Get player actor
  const playerId = makePlayerId(slotIndex + 1);
  const playerActor = usePlayerActor(playerId);

  // Subscribe to player actor state (must use useEffect to avoid conditional hook calls)
  const [playerState, setPlayerState] = useState<any>(null);

  useEffect(() => {
    if (!playerActor) {
      setPlayerState(null);
      return;
    }

    // Get initial state
    const snapshot = playerActor.getSnapshot();
    if (snapshot) {
      setPlayerState(snapshot);
    }

    // Subscribe to state changes
    const subscription = playerActor.subscribe((state) => {
      setPlayerState(state);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [playerActor]);

  const isNotLoaded = useMemo(() => {
    if (!playerState) return true;
    // Check if player is in a valid state
    const isValidState =
      playerState.value === 'ready' ||
      playerState.value === 'playing' ||
      playerState.value === 'paused';

    if (!isValidState) return true;

    // For DotLottie, instance might not be set immediately even in ready state
    // The instance is set via SET_INSTANCE callback, so we allow controls to work
    // even if instance isn't set yet - the player machine will handle it
    // For other players (lottie-web), instance is set during loading
    return false;
  }, [playerState]);

  // Determine slot state: Empty, Error, or Player
  const isError = playerState?.value === 'error';
  const hasFile = file !== null && file.parsedFile !== null;
  const isEmpty = !hasFile;

  // Get error message if available
  const errorMessage = isError
    ? (playerState?.context as any)?.error || 'Failed to load file'
    : null;

  // Reset player when parsed file changes
  useEffect(() => {
    if (propParsedFile) {
      setSelectedPlayer('DotLottie');
    }
  }, [propParsedFile]);

  // In single file mode, ensure all player actors have the file loaded
  // When layout changes, new slots need to load the file into their player actors
  // Sync is now handled by XState (app machine syncs players when layout changes)
  useEffect(() => {
    if (
      isSingleFileMode &&
      file &&
      file.parsedFile &&
      playerActor &&
      propParsedFile
    ) {
      const playerSnapshot = playerActor.getSnapshot();
      // If player actor doesn't have a file loaded, send LOAD_FILE event
      if (
        !playerSnapshot?.context.file ||
        !playerSnapshot.context.file.parsedFile
      ) {
        playerActor.send({
          type: 'LOAD_FILE',
          file: file,
        });
      }
    }
  }, [isSingleFileMode, file, playerActor, propParsedFile]);

  // Trigger sync when player becomes ready in single file mode
  useEffect(() => {
    if (
      isSingleFileMode &&
      playerState &&
      playerState.value === 'ready' &&
      playerState.context.instance
    ) {
      // Player just became ready with instance - trigger sync
      // Use a small delay to ensure all players have a chance to become ready
      const timeoutId = setTimeout(() => {
        send({ type: 'SYNC_PLAYERS' });
      }, 200);

      return () => clearTimeout(timeoutId);
    }
  }, [
    isSingleFileMode,
    playerState?.value,
    playerState?.context?.instance,
    send,
  ]);

  /**
   * Handles file upload for this slot
   * Validates and calls parent's onFileAdd which will parse the file
   */
  const handleFileLoad = async (files: File[]) => {
    await onFileAdd(files);
  };

  const handlePlayerChange = (player: string) => {
    setSelectedPlayer(player);

    // Map player name to engine type
    const engineMap: Record<string, 'dotlottie' | 'lottie-web' | 'skottie'> = {
      DotLottie: 'dotlottie',
      LottieWeb: 'lottie-web',
      Skottie: 'skottie',
    };

    const engine = engineMap[player];
    if (engine && playerActor) {
      // Send CHANGE_ENGINE event to reset player state and load new engine
      playerActor.send({
        type: 'CHANGE_ENGINE',
        engine,
      });
    }
  };

  /**
   * Handles removing the file from this slot
   * In single file mode:
   * - If multiple slots are showing (layout > 1): reduce layout by 1 (hide slot)
   * - If only one slot is showing (layout === 1): remove the file and return to initial state
   * In normal mode:
   * - Remove the file from the slot
   */
  const handleRemove = () => {
    if (isSingleFileMode) {
      // In single file mode, check current layout
      if (layout > 1) {
        // Multiple slots showing - reduce layout by 1 to hide this slot
        const newLayout = (layout - 1) as LayoutSlots;
        send({ type: 'SET_LAYOUT', layout: newLayout });
      } else {
        // Only one slot showing (layout === 1) - remove the file
        onFileRemove();
      }
    } else {
      // Normal mode - remove the file
      onFileRemove();
    }
  };

  return (
    <div className="h-full flex flex-col bg-white overflow-hidden relative">
      {/* Header with Player Selection - Conditionally rendered when file is loaded */}
      {propParsedFile && (
        <div className="p-3 w-full bg-transparent opacity-50 hover:opacity-100 transition-opacity absolute top-0 left-0 z-10">
          <PlayerSelection
            selectedPlayer={selectedPlayer}
            onSelectPlayer={handlePlayerChange}
            onRemove={handleRemove}
          />
        </div>
      )}

      {/* Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden height-[100%]">
        {isEmpty ? (
          /* State 1: Empty - No file selected */
          <div className="flex-1 flex items-center justify-center p-4">
            <div className="w-full">
              <div className="text-center">
                <FileUploader
                  onFileLoad={handleFileLoad}
                  multiple={!hasAnyFiles}
                  maxCount={hasAnyFiles ? 1 : MAX_PLAYERS_COUNT}
                />
              </div>
            </div>
          </div>
        ) : isError ? (
          /* State 2: Error - Invalid file uploaded */
          <PlayerFileError
            file={file.parsedFile?.file}
            handleRemove={handleRemove}
            errorMessage={errorMessage}
          />
        ) : hasFile && playerState ? (
          /* State 3: Player - Valid file loaded (show state display like PlayerSlotXState) */
          <div className="flex-1 flex flex-col p-4 overflow-auto">
            <Suspense fallback={<Loading>Loading player...</Loading>}>
              {selectedPlayer === 'LottieWeb' && (
                <LottieWebPlayer
                  animationData={file.parsedFile?.animationJson ?? {}}
                  playerId={playerId}
                  isLoaded={!isNotLoaded}
                />
              )}
              {selectedPlayer === 'DotLottie' && (
                <DotLottiePlayer
                  blobUrl={file.parsedFile?.blobUrl ?? ''}
                  isLoaded={!isNotLoaded}
                  playerId={playerId}
                />
              )}
            </Suspense>

            <Controls
              isPlaying={playerState.value === 'playing'}
              onPlay={() => {
                if (playerActor) {
                  playerActor.send({ type: 'PLAY' });
                }
              }}
              onPause={() => {
                if (playerActor) {
                  playerActor.send({ type: 'PAUSE' });
                }
              }}
              onStop={() => {
                if (playerActor) {
                  playerActor.send({ type: 'STOP' });
                }
              }}
              disabled={!playerActor || isNotLoaded}
              totalFrames={(() => {
                // Try to get totalFrames from player instance
                const instance = playerState.context.instance;
                if (instance?.getTotalFrames) {
                  const frames = instance.getTotalFrames();
                  if (frames !== null && frames !== undefined) {
                    return frames;
                  }
                }
                // Fallback: use context totalFrames
                return playerState.context.totalFrames || 50;
              })()}
              currentFrame={(() => {
                // Try to get currentFrame from player instance
                const instance = playerState.context.instance;
                if (instance?.getCurrentFrame) {
                  const frame = instance.getCurrentFrame();
                  if (frame !== null && frame !== undefined) {
                    return frame;
                  }
                }
                // Fallback: use context currentFrame
                return playerState.context.currentFrame || 0;
              })()}
              onSeek={(frame) => {
                if (playerActor) {
                  playerActor.send({ type: 'SEEK', frame });
                }
              }}
              loop={playerState.context.loop}
              onLoopChange={(loop) => {
                if (playerActor) {
                  playerActor.send({ type: 'SET_LOOP', loop });
                }
              }}
              speed={playerState.context.speed}
              onSpeedChange={(newSpeed) => {
                if (playerActor) {
                  playerActor.send({ type: 'SET_SPEED', speed: newSpeed });
                }
              }}
              zoom={playerState.context.zoom}
              onZoomIn={(zoom: number) => {
                if (playerActor) {
                  playerActor.send({
                    type: 'SET_ZOOM',
                    zoom,
                  });
                }
              }}
              onZoomOut={(zoom) => {
                if (playerActor) {
                  playerActor.send({
                    type: 'SET_ZOOM',
                    zoom,
                  });
                }
              }}
            />
          </div>
        ) : (
          <Loading>Loading player actor...</Loading>
        )}
      </div>
    </div>
  );
};
