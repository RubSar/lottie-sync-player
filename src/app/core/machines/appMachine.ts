import { createMachine, assign, fromPromise, createActor } from 'xstate';
import type { ActorRef } from 'xstate';
import {
  parseLottieFile,
  type ParsedLottieFile,
} from '@/features/uploader/utils/parseLottieFile';
import { createPlayerMachine } from './playerMachine';
import type { LayoutSlots } from '@/features/layout/types';
import { MAX_PLAYERS_COUNT } from '@/core/config/env';
import { makePlayerId } from '@/features/player/utils/makeId';
import type {
  FileSlot,
  AppContext,
  AppEvent,
  LoadFilesServiceResponse,
  PlayerEvent,
  UnhandledAny,
} from '@/core/types';

// Re-export types for backward compatibility
export type {
  FileSlot,
  AppContext,
  AppEvent,
  LoadFilesServiceResponse,
} from '@/core/types';

const initialContext: AppContext = {
  files: [null, null, null, null],
  layout: 1,
  autoLayoutEnabled: true,
  isSingleFileMode: false,
  globalPlaying: false,
  globalLoop: false,
  globalSpeed: 1.0,
  globalZoom: 100,
  players: {},
  error: null,
};

// Syncs all players with first player's frame in single file mode
function performPlayerSync(context: AppContext) {
  if (!context.isSingleFileMode) {
    return;
  }

  const firstPlayerId = makePlayerId(1);
  const firstPlayer = context.players[firstPlayerId];
  let referenceFrame = 0;

  // Get frame from first player instance or context fallback
  if (firstPlayer) {
    const firstPlayerState = firstPlayer.getSnapshot();
    if (
      firstPlayerState &&
      firstPlayerState.value !== 'error' &&
      firstPlayerState.value !== 'idle' &&
      firstPlayerState.value !== 'loading' &&
      firstPlayerState.context.instance
    ) {
      const firstInstance = firstPlayerState.context.instance;
      referenceFrame =
        firstInstance?.getCurrentFrame?.() ??
        firstPlayerState.context.currentFrame ??
        0;
    }
  }

  // First player doesn't sync frame (it's the reference), but syncs settings
  Object.entries(context.players).forEach(([playerId, player]) => {
    const playerState = player.getSnapshot();
    if (
      !playerState ||
      playerState.value === 'error' ||
      playerState.value === 'idle' ||
      playerState.value === 'loading' ||
      !playerState.context.instance
    ) {
      return;
    }

    const frameToSync = playerId === firstPlayerId ? undefined : referenceFrame;

    player.send({
      type: 'SYNC_WITH_FIRST_PLAYER',
      referenceFrame: frameToSync ?? 0,
      speed: context.globalSpeed,
      loop: context.globalLoop,
      zoom: context.globalZoom,
      isPlaying: context.globalPlaying,
    } satisfies PlayerEvent);
  });
}

export const appMachine = createMachine(
  {
    id: 'app',
    initial: 'idle',
    context: initialContext,
    states: {
      idle: {
        on: {
          LOAD_FILES: {
            target: 'loadingFiles',
          },
        },
      },

      loadingFiles: {
        invoke: {
          id: 'loadFiles',
          src: fromPromise(
            async ({
              input,
            }: {
              input: { context: AppContext; event: AppEvent };
            }): Promise<LoadFilesServiceResponse> => {
              const { context, event } = input;

              if (event.type !== 'LOAD_FILES') {
                throw new Error('Invalid event type for loadFiles service');
              }

              const filesToParse = event.files.slice(0, 4);
              const parsedFiles: Array<
                | { parsed: ParsedLottieFile; error?: never }
                | { parsed?: never; error: { file: File; message: string } }
              > = [];

              // Continue processing even if some files fail
              for (const file of filesToParse) {
                try {
                  const parsedFile = await parseLottieFile(file);
                  parsedFiles.push({ parsed: parsedFile });
                } catch (error) {
                  const errorMessage =
                    error instanceof Error
                      ? error.message
                      : 'Unknown error occurred';
                  parsedFiles.push({
                    error: {
                      file,
                      message: `Failed to parse file "${file.name}": ${errorMessage}`,
                    },
                  });
                }
              }

              const files: Array<FileSlot | null> = [null, null, null, null];
              const players: Record<
                string,
                ActorRef<UnhandledAny, PlayerEvent>
              > = {
                ...context.players,
              };

              // Spawn actors for all 4 slots (even empty) to persist across layout changes
              for (let i = 0; i < MAX_PLAYERS_COUNT; i++) {
                const slotId = makePlayerId(i + 1);

                if (!players[slotId]) {
                  const playerMachine = createPlayerMachine(i);
                  const playerActor = createActor(playerMachine, {
                    id: slotId,
                  });
                  playerActor.start();
                  players[slotId] = playerActor;
                }

                if (i < parsedFiles.length) {
                  const fileResult = parsedFiles[i];

                  if ('parsed' in fileResult) {
                    files[i] = {
                      id: `slot-${i}`,
                      parsedFile: fileResult.parsed as ParsedLottieFile,
                      index: i,
                    };
                    players[slotId]?.send({
                      type: 'LOAD_FILE',
                      file: files[i]!,
                    });
                  } else if ('error' in fileResult) {
                    // Send file with null parsedFile to trigger player error state
                    const errorFileSlot: FileSlot = {
                      id: `slot-${i}`,
                      parsedFile: null,
                      index: i,
                    };
                    files[i] = errorFileSlot;
                    players[slotId]?.send({
                      type: 'LOAD_FILE',
                      file: errorFileSlot,
                    });
                  }
                }
              }

              return { files, players };
            },
          ),
          input: ({ context, event }) => ({ context, event }),
          onDone: {
            target: 'ready',
            actions: [
              ({ context }: { context: AppContext }) => {
                context.files.forEach((fileSlot) => {
                  if (fileSlot?.parsedFile?.blobUrl) {
                    URL.revokeObjectURL(fileSlot.parsedFile.blobUrl);
                  }
                });
              },
              assign({
                files: ({ event }) => event.output.files,
                players: ({ event }) => event.output.players,
                error: () => null,
                layout: ({ context, event }) => {
                  if (!context.autoLayoutEnabled) {
                    return context.layout;
                  }
                  const fileCount = event.output.files.filter(
                    (f: FileSlot | null) => f !== null,
                  ).length;
                  if (fileCount === 1) return 1;
                  if (fileCount === 2) return 2;
                  if (fileCount === 3) return 3;
                  if (fileCount === 4) return 4;
                  return 1;
                },
              }),
            ],
          },
          onError: {
            target: 'error',
            actions: assign({
              error: ({ event }) => {
                if (event.error instanceof Error) {
                  return event.error.message;
                }
                if (typeof event.error === 'string') {
                  return event.error;
                }
                return 'Failed to load files: Unknown error occurred';
              },
            }),
          },
        },
        on: {
          STOP_ALL: {
            target: 'idle',
          },
        },
      },

      ready: {
        entry: [
          // Ensure actors exist if ready state entered without loadingFiles
          assign(({ context }) => {
            const players = { ...context.players };
            for (let i = 0; i < 4; i++) {
              const slotId = makePlayerId(i + 1);
              if (!players[slotId]) {
                const playerMachine = createPlayerMachine(i);
                const playerActor = createActor(playerMachine, {
                  id: slotId,
                });
                playerActor.start();
                players[slotId] = playerActor;
              }
            }
            return { players };
          }),
          'updateAutoLayout',
          'syncPlayersInSingleFileMode',
        ],
        on: {
          PLAY_ALL: {
            target: 'playing',
            actions: [assign({ globalPlaying: true }), 'startAllPlayers'],
          },
          PAUSE_ALL: {
            target: 'paused',
            actions: [assign({ globalPlaying: false }), 'pauseAllPlayers'],
          },
          STOP_ALL: {
            target: 'ready',
            actions: [assign({ globalPlaying: false }), 'stopAllPlayers'],
          },
          SEEK_ALL: {
            actions: ['seekAllPlayers'],
          },
          SEEK_BY_ALL: {
            actions: ['seekByAllPlayers'],
          },
          SET_SPEED: {
            actions: ['updateGlobalSpeed', 'broadcastSpeedToPlayers'],
          },
          SET_LOOP_ALL: {
            actions: ['updateGlobalLoop', 'broadcastLoopToPlayers'],
          },
          ZOOM_IN: {
            actions: ['updateGlobalZoomIn', 'broadcastZoomToPlayers'],
          },
          ZOOM_OUT: {
            actions: ['updateGlobalZoomOut', 'broadcastZoomToPlayers'],
          },
          SET_LAYOUT: {
            actions: ['updateLayout', 'syncPlayersAfterLayoutChange'],
          },
          REPLACE_FILE: {
            target: 'loadingFiles',
          },
          REMOVE_FILE: {
            actions: ['removeFile', 'updateAutoLayout'],
          },
          LOAD_FILES: {
            target: 'loadingFiles',
          },
          ADD_FILE: {
            actions: ['addSingleFile'],
          },
          ASSIGN_ADD_FILE_RESULT: {
            actions: [
              assign({
                files: ({ event }) => {
                  if (event.type === 'ASSIGN_ADD_FILE_RESULT') {
                    return event.files;
                  }
                  return [];
                },
                players: ({ event }) => {
                  if (event.type === 'ASSIGN_ADD_FILE_RESULT') {
                    return event.players;
                  }
                  return {};
                },
              }),
            ],
          },
          ASSIGN_ERROR: {
            actions: [
              assign({
                error: ({ event }) => {
                  if (event.type === 'ASSIGN_ERROR') {
                    return event.error;
                  }
                  return null;
                },
              }),
            ],
          },
          SYNC_PLAYERS: {
            actions: ['syncPlayersInSingleFileMode'],
          },
        },
      },

      playing: {
        entry: [assign({ globalPlaying: true }), 'ensureAllPlayersPlaying'],
        on: {
          PAUSE_ALL: {
            target: 'paused',
            actions: [assign({ globalPlaying: false }), 'pauseAllPlayers'],
          },
          STOP_ALL: {
            target: 'ready',
            actions: [assign({ globalPlaying: false }), 'stopAllPlayers'],
          },
          SEEK_ALL: {
            actions: 'seekAllPlayers',
          },
          SEEK_BY_ALL: {
            actions: 'seekByAllPlayers',
          },
          SET_SPEED: {
            actions: ['updateGlobalSpeed', 'broadcastSpeedToPlayers'],
          },
          SET_LOOP_ALL: {
            actions: ['updateGlobalLoop', 'broadcastLoopToPlayers'],
          },
          ZOOM_IN: {
            actions: ['updateGlobalZoomIn', 'broadcastZoomToPlayers'],
          },
          ZOOM_OUT: {
            actions: ['updateGlobalZoomOut', 'broadcastZoomToPlayers'],
          },
          SET_LAYOUT: {
            actions: ['updateLayout', 'syncPlayersAfterLayoutChange'],
          },
          REPLACE_FILE: {
            target: 'loadingFiles',
          },
          REMOVE_FILE: {
            target: 'ready',
            actions: ['removeFile'],
          },
          ADD_FILE: {
            actions: ['addSingleFile'],
          },
          ASSIGN_ADD_FILE_RESULT: {
            actions: [
              assign({
                files: ({ event }) => {
                  if (event.type === 'ASSIGN_ADD_FILE_RESULT') {
                    return event.files;
                  }
                  return [];
                },
                players: ({ event }) => {
                  if (event.type === 'ASSIGN_ADD_FILE_RESULT') {
                    return event.players;
                  }
                  return {};
                },
              }),
            ],
          },
          ASSIGN_ERROR: {
            actions: [
              assign({
                error: ({ event }) => {
                  if (event.type === 'ASSIGN_ERROR') {
                    return event.error;
                  }
                  return null;
                },
              }),
            ],
          },
        },
      },

      paused: {
        entry: [assign({ globalPlaying: false }), 'ensureAllPlayersPaused'],
        on: {
          PLAY_ALL: {
            target: 'playing',
            actions: [assign({ globalPlaying: true }), 'startAllPlayers'],
          },
          STOP_ALL: {
            target: 'ready',
            actions: [assign({ globalPlaying: false }), 'stopAllPlayers'],
          },
          SEEK_ALL: {
            actions: 'seekAllPlayers',
          },
          SEEK_BY_ALL: {
            actions: 'seekByAllPlayers',
          },
          SET_SPEED: {
            actions: ['updateGlobalSpeed', 'broadcastSpeedToPlayers'],
          },
          SET_LOOP_ALL: {
            actions: ['updateGlobalLoop', 'broadcastLoopToPlayers'],
          },
          ZOOM_IN: {
            actions: ['updateGlobalZoomIn', 'broadcastZoomToPlayers'],
          },
          ZOOM_OUT: {
            actions: ['updateGlobalZoomOut', 'broadcastZoomToPlayers'],
          },
          SET_LAYOUT: {
            actions: ['updateLayout', 'syncPlayersAfterLayoutChange'],
          },
          REPLACE_FILE: {
            target: 'loadingFiles',
          },
          REMOVE_FILE: {
            target: 'ready',
            actions: ['removeFile'],
          },
          ADD_FILE: {
            actions: ['addSingleFile'],
          },
          ASSIGN_ADD_FILE_RESULT: {
            actions: [
              assign({
                files: ({ event }) => {
                  if (event.type === 'ASSIGN_ADD_FILE_RESULT') {
                    return event.files;
                  }
                  return [];
                },
                players: ({ event }) => {
                  if (event.type === 'ASSIGN_ADD_FILE_RESULT') {
                    return event.players;
                  }
                  return {};
                },
              }),
            ],
          },
          ASSIGN_ERROR: {
            actions: [
              assign({
                error: ({ event }) => {
                  if (event.type === 'ASSIGN_ERROR') {
                    return event.error;
                  }
                  return null;
                },
              }),
            ],
          },
        },
      },

      error: {
        on: {
          LOAD_FILES: {
            target: 'loadingFiles',
            actions: assign({
              error: () => null,
            }),
          },
          STOP_ALL: {
            target: 'idle',
            actions: assign({
              error: () => null,
            }),
          },
        },
      },
    },
  },
  {
    actions: {
      startAllPlayers: ({ context }) => {
        Object.values(context.players).forEach((player) => {
          const playerState = player.getSnapshot();
          if (!playerState) return;
          const stateValue = playerState.value;
          if (
            stateValue !== 'error' &&
            stateValue !== 'idle' &&
            stateValue !== 'loading'
          ) {
            player.send({ type: 'PLAY' } satisfies PlayerEvent);
          }
        });
      },

      pauseAllPlayers: ({ context }) => {
        Object.values(context.players).forEach((player) => {
          const playerState = player.getSnapshot();
          if (playerState && playerState.value !== 'error') {
            player.send({ type: 'PAUSE' } satisfies PlayerEvent);
          }
        });
      },

      stopAllPlayers: ({ context }) => {
        Object.values(context.players).forEach((player) => {
          const playerState = player.getSnapshot();
          if (playerState && playerState.value !== 'error') {
            player.send({ type: 'STOP' } satisfies PlayerEvent);
            player.send({ type: 'SEEK', frame: 0 } satisfies PlayerEvent);
          }
        });
      },

      // Note: For future enhancement - percentage-based seeking when animations have different durations
      seekAllPlayers: ({
        context,
        event,
      }: {
        context: AppContext;
        event: AppEvent;
      }) => {
        if (event.type !== 'SEEK_ALL') return;
        const seekEvent: PlayerEvent = { type: 'SEEK', frame: event.frame };
        Object.values(context.players).forEach(
          (player: ActorRef<UnhandledAny, PlayerEvent>) => {
            const playerState = player.getSnapshot();
            if (playerState && playerState.value !== 'error') {
              player.send(seekEvent);
            }
          },
        );
      },

      // Calculates new frame per player and clamps to their totalFrames
      seekByAllPlayers: ({
        context,
        event,
      }: {
        context: AppContext;
        event: AppEvent;
      }) => {
        if (event.type !== 'SEEK_BY_ALL') return;
        const relativeFrames = event.frames;
        Object.values(context.players).forEach(
          (player: ActorRef<UnhandledAny, PlayerEvent>) => {
            const playerState = player.getSnapshot();
            if (!playerState || playerState.value === 'error') return;

            const instance = playerState.context.instance;
            let currentFrame = 0;
            if (instance?.getCurrentFrame) {
              const frame = instance.getCurrentFrame();
              if (frame !== null && frame !== undefined) {
                currentFrame = frame;
              }
            } else {
              currentFrame = playerState.context.currentFrame || 0;
            }

            let totalFrames = 0;
            if (instance?.getTotalFrames) {
              const frames = instance.getTotalFrames();
              if (frames !== null && frames !== undefined) {
                totalFrames = frames;
              }
            } else {
              totalFrames = playerState.context.totalFrames || 0;
            }

            const newFrame = Math.max(
              0,
              Math.min(totalFrames, Math.round(currentFrame + relativeFrames)),
            );
            player.send({
              type: 'SEEK',
              frame: newFrame,
            } satisfies PlayerEvent);
          },
        );
      },

      updateGlobalSpeed: assign({
        globalSpeed: ({ event }) => {
          if (event.type !== 'SET_SPEED') return 1.0;
          return event.speed;
        },
      }),

      broadcastSpeedToPlayers: ({
        context,
        event,
      }: {
        context: AppContext;
        event: AppEvent;
      }) => {
        if (event.type !== 'SET_SPEED') return;
        const speedEvent: PlayerEvent = {
          type: 'SET_SPEED',
          speed: event.speed,
        };
        Object.values(context.players).forEach(
          (player: ActorRef<UnhandledAny, PlayerEvent>) => {
            const playerState = player.getSnapshot();
            if (playerState && playerState.value !== 'error') {
              player.send(speedEvent);
            }
          },
        );
      },

      updateGlobalLoop: assign({
        globalLoop: ({ event }) => {
          if (event.type !== 'SET_LOOP_ALL') {
            console.warn(
              'updateGlobalLoop called with wrong event type:',
              event.type,
            );
            return false;
          }
          return event.loop;
        },
      }),

      broadcastLoopToPlayers: ({
        context,
        event,
      }: {
        context: AppContext;
        event: AppEvent;
      }) => {
        if (event.type !== 'SET_LOOP_ALL') return;
        const loopEvent: PlayerEvent = {
          type: 'SET_LOOP',
          loop: event.loop,
        };
        Object.values(context.players).forEach(
          (player: ActorRef<UnhandledAny, PlayerEvent>) => {
            const playerState = player.getSnapshot();
            if (playerState && playerState.value !== 'error') {
              player.send(loopEvent);
            }
          },
        );
      },

      updateGlobalZoomIn: assign({
        globalZoom: ({ context }) => {
          return Math.min(context.globalZoom + 25, 200);
        },
      }),

      updateGlobalZoomOut: assign({
        globalZoom: ({ context }) => {
          return Math.max(context.globalZoom - 25, 50);
        },
      }),

      broadcastZoomToPlayers: ({ context }: { context: AppContext }) => {
        const zoomEvent: PlayerEvent = {
          type: 'SET_ZOOM',
          zoom: context.globalZoom,
        };
        Object.values(context.players).forEach(
          (player: ActorRef<UnhandledAny, PlayerEvent>) => {
            const playerState = player.getSnapshot();
            if (playerState && playerState.value !== 'error') {
              player.send(zoomEvent);
            }
          },
        );
      },

      updateLayout: assign({
        layout: ({ event }) => {
          if (event.type === 'SET_LAYOUT') {
            return event.layout;
          }
          return 1;
        },
      }),

      syncPlayersAfterLayoutChange: ({
        context,
        self,
      }: {
        context: AppContext;
        self: UnhandledAny;
      }) => {
        // Delayed retry to sync newly visible players after layout change
        performPlayerSync(context);
        if (context.isSingleFileMode) {
          setTimeout(() => {
            const currentContext = self.getSnapshot()?.context;
            if (currentContext?.isSingleFileMode) {
              performPlayerSync(currentContext);
            }
          }, 500);
        }
      },

      ensureAllPlayersPlaying: ({ context }: { context: AppContext }) => {
        Object.values(context.players).forEach(
          (player: ActorRef<UnhandledAny, PlayerEvent>) => {
            const playerState = player.getSnapshot();
            if (!playerState) return;
            const stateValue = playerState.value;
            if (
              stateValue !== 'error' &&
              stateValue !== 'idle' &&
              stateValue !== 'loading'
            ) {
              player.send({ type: 'PLAY' } satisfies PlayerEvent);
            }
          },
        );
      },

      ensureAllPlayersPaused: ({ context }: { context: AppContext }) => {
        Object.values(context.players).forEach(
          (player: ActorRef<UnhandledAny, PlayerEvent>) => {
            const playerState = player.getSnapshot();
            if (playerState && playerState.value !== 'error') {
              player.send({ type: 'PAUSE' } satisfies PlayerEvent);
            }
          },
        );
      },

      // Preserves layout in normal mode to allow empty slots with upload controls
      updateAutoLayout: assign(({ context }) => {
        const fileCount = context.files.filter((f) => f !== null).length;
        const isSingleFileMode = fileCount === 1;

        if (!context.autoLayoutEnabled) {
          return { isSingleFileMode };
        }

        if (fileCount === 0) {
          return { layout: 1 as LayoutSlots, isSingleFileMode: false };
        }

        // Preserve layout when in normal mode (allows empty slots)
        if (!context.isSingleFileMode) {
          if (fileCount === 1) {
            return { layout: 1 as LayoutSlots, isSingleFileMode: true };
          }
          return { isSingleFileMode: false };
        }

        if (context.isSingleFileMode && isSingleFileMode) {
          if (context.isSingleFileMode === isSingleFileMode) {
            return {};
          }
          return { isSingleFileMode };
        }

        let newLayout: LayoutSlots = 1 as LayoutSlots;
        if (fileCount === 1) newLayout = 1;
        else if (fileCount === 2) newLayout = 2;
        else if (fileCount === 3) newLayout = 3;
        else if (fileCount === 4) newLayout = 4;

        if (
          context.layout === newLayout &&
          context.isSingleFileMode === isSingleFileMode
        ) {
          return {};
        }

        return { layout: newLayout, isSingleFileMode };
      }),

      removeFile: assign(({ context, event }) => {
        if (event.type !== 'REMOVE_FILE') {
          return {};
        }

        const slotIndex = event.slotIndex;
        if (slotIndex < 0 || slotIndex >= 4) {
          console.error(`Invalid slotIndex: ${slotIndex}`);
          return {};
        }

        const fileSlot = context.files[slotIndex];
        if (fileSlot?.parsedFile?.blobUrl) {
          URL.revokeObjectURL(fileSlot.parsedFile.blobUrl);
        }

        const slotId = makePlayerId(slotIndex + 1);
        const playerActor = context.players[slotId];
        if (playerActor) {
          playerActor.send({ type: 'REMOVE_FILE' });
        }

        const updatedFiles = [...context.files];
        updatedFiles[slotIndex] = null;
        return { files: updatedFiles };
      }),

      addSingleFile: async ({
        context,
        event,
        self,
      }: {
        context: AppContext;
        event: AppEvent;
        self: UnhandledAny;
      }) => {
        if (event.type !== 'ADD_FILE') {
          return;
        }

        try {
          let targetSlotIndex: number | null = null;

          if (event.slotIndex !== undefined) {
            if (
              event.slotIndex >= 0 &&
              event.slotIndex < 4 &&
              (!context.files[event.slotIndex] ||
                !context.files[event.slotIndex]?.parsedFile)
            ) {
              targetSlotIndex = event.slotIndex;
            }
          }

          if (targetSlotIndex === null) {
            for (let i = 0; i < 4; i++) {
              if (!context.files[i] || !context.files[i]?.parsedFile) {
                targetSlotIndex = i;
                break;
              }
            }
          }

          if (targetSlotIndex === null) {
            console.error('No available slots for file');
            return;
          }

          const existingFileSlot = context.files[targetSlotIndex];
          if (existingFileSlot?.parsedFile?.blobUrl) {
            URL.revokeObjectURL(existingFileSlot.parsedFile.blobUrl);
          }

          const parsedFile = await parseLottieFile(event.file);
          const slotId = makePlayerId(targetSlotIndex + 1);
          const players = { ...context.players };

          if (!players[slotId]) {
            const playerMachine = createPlayerMachine(targetSlotIndex);
            const playerActor = createActor(playerMachine, {
              id: slotId,
            });
            playerActor.start();
            players[slotId] = playerActor;
          }

          const newFileSlot: FileSlot = {
            id: `slot-${targetSlotIndex}`,
            parsedFile: parsedFile,
            index: targetSlotIndex,
          };

          const updatedFiles = [...context.files];
          updatedFiles[targetSlotIndex] = newFileSlot;

          players[slotId]?.send({
            type: 'LOAD_FILE',
            file: newFileSlot,
          });

          self.send({
            type: 'ASSIGN_ADD_FILE_RESULT',
            files: updatedFiles,
            players: players,
          });
        } catch (error) {
          console.error('Failed to add file:', error);
          self.send({
            type: 'ASSIGN_ERROR',
            error:
              error instanceof Error
                ? error.message
                : 'Failed to add file: Unknown error occurred',
          });
        }
      },

      syncPlayersInSingleFileMode: ({ context }: { context: AppContext }) => {
        performPlayerSync(context);
      },
    },
  },
);
