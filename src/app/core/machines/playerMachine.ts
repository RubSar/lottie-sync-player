import { createMachine, fromPromise, assign } from 'xstate';
import { makePlayerId } from '@/features/player/utils/makeId';
import type { PlayerContext, PlayerEvent, UnhandledAny } from '@/core/types';

// Re-export types for backward compatibility
export type { PlayerContext, PlayerEvent } from '@/core/types';

const createInitialContext = (slotId: number): PlayerContext => ({
  slotId,
  file: null,
  selectedPlayerEngine: 'dotlottie',
  selectedPlayerVersion: 'latest',
  instance: null,
  currentFrame: 0,
  totalFrames: 0,
  speed: 1.0,
  loop: false,
  zoom: 100,
  status: 'idle',
});

export const createPlayerMachine = (slotId: number) =>
  createMachine(
    {
      /** @xstate-layout N4IgpgJg5mDOIC5QAoC2BDAxgCwJYDswBKAOlwgBswBiAGQHkBBAEQH0AxASVoFEBtAAwBdRKAAOAe1i4ALrgn5RIAB6IAjAGYAHAJIaArGv0aA7AIBMarSf0AWADQgAnog0CNJAGwBOW+e9qnvoCJt7mngC+EY5oWHiEpBQS6BAEUNQQCmBk+ABuEgDW2UkpnPiwMuj4mGCCIkggktJyCkqqCJo6eobGZpbWdo4uHQLGJPpatr6WQVr6JiZRMRg4BMQkJan46WAATrsSuyRiFOgyAGaHqBvJEGUVVTV1Sk2y8ooN7Z1qJFYmtloNOYBJ5rBohogTJ4PAJJmFrGpYbZNEsQLFVgkbik0tQAEo8ACy9AAajwONx+MIXlI3q1PupbAIflpPCZAoy3N4QloIQhzGM1NNJvzzFC5qj0fF1rswCknNQAAq0RgATWeDVeLQ+oHaJnMHjU5imWisAlsHP0vM8PhIc1BAm8k201nMEpWUtIMrlisYAFUAMqU+riGlatqIbzaEgCdxaFkgrkaAK8uO6DQaKbmfyeLOAyLRNHutae2UQeX+gAq9AV6pDzXe4YQ0xI5oCCP++kdahT-ltGYC+n0nj8nf0brixZIXrL1EDPAA0rXGqGG-SmxY+12c1p9QDLc5ISDfiYWUPI94bBp88sJ5jp+WeBXWP6FTweMwl5rVzqI8CSFnwnTGMbChK1By8E9h28Ow1D1XxxwxaVSwfJ8GGrT8VzpH8EC0MI9EdZE2WhAJbBMXljHMaMsyTB1YOo2wEI9KdkOoABhAAJRgADkAHEyR4XjOC4oNqXrLCVHUB1dB6Ts1FI9lbHBA8myBPspm0WxrUmIdGMne88UJEkyS4XgMLE7UJJGLlxiMWT5OHRSUx3PR+w0RFQR3QJdMxE50CcHEFT9QMzNpCz2gMTxflgwV9HME1NO0TwrVCW1bAmUE6IMYxvPWXz-O2WcqxrKkNUwsLEFBSKQSNf4MzNNKlOGKFIsUzML05GKctIPKcTnRcSrrULG1in5h2FfwbBBf5kpMPQ4W0YwzzkrrjlOfL0kDJ8XzfD8BuXczG2NPRYQmWCpimOSrXCW15rUTRmpMDQVp6grNtYNDiuDfahrXYIfm8UFHuo6Er0e8ioTmzNTCTYcgWetacQ47i+NYASeKEkTSoOtdKujHNSNa+rjBTQISEjdS2Ti3wr3hvycXxIlSXJUy9q-cT2lx6qCbq81ieU4FKP5GMHTiuMT2e9AAFdYEgRVlTVVmysbUVIsBgFcMHUiel5R60zSgZ5ncUInoLSVJzEKWZYgQr0MV7HsJVrxrHV6C7BsIxeUjWbQXO2FRVd69C1vXLLdlvqQrDNd3JbTM5KTNzEUu5TWUojTIzmCKSIl6Ww8fZ9X3fCPv0swFfgdaHAkvBxk8sG71Lu0xrUe7OrdnPOPqL9nEBZEgoWg-UgkU42kuU+YfjT-VHoBxTXVNosfND62kd4-jBOEzvyr5CG1bjV2tY95TDV7TRYpseY5ksFvZYZozmcxwbI4d7fnd3zX3f3YYTXGYXRgmR1rVhCtPYBxdh0CYGwEy99vqP0soiayMkSJEXNI1RApFpJZkZCeZ0hpvBAP2IcAyjNjIUg3o2OB0lbKIIUighAQIYTCxwdYXCMYxyonwBICAcAlBmwSKJH62EAC03ZlICP0GTbwEjJFSIkXqFa5AqB8JgV8fwzIegZn8IYe6vI3LeF+MEGMIoLB+FnjeRCiRbhpEUcXL4nhSY7h0ADE8dhhy8junqLwIRYoGO0KERYc9g4ljlFYruTZzRRSBACHMXIj6ewMGpSM7hPDuG5LTdawTN6aS0FRDMbkFi4XNCPJqqk4znU7OmNkOl-FmOOIvdJh0yLKT1LNEpvgymmCMIHHh6xgGHDqWuXwuj-D+FMJYNysUP6oMeuMDBQIjDCmHKwqIQA */
      id: makePlayerId(slotId),
      initial: 'idle',
      context: createInitialContext(slotId),
      states: {
        idle: {
          entry: ['cleanupInstance', 'clearFile', 'setStatusIdle'],
          on: {
            LOAD_FILE: {
              target: 'loading',
              actions: 'assignFile',
            },
          },
        },

        loading: {
          // DotLottie and LottieWeb: instances provided via SET_INSTANCE event from React components
          invoke: {
            id: 'loadInstance',
            src: fromPromise(async ({ input }: { input: PlayerContext }) => {
              if (!input.file?.parsedFile) {
                throw new Error('No file to load');
              }

              const { selectedPlayerEngine } = input;

              // DotLottie and LottieWeb instances are provided via SET_INSTANCE event from React
              // Return unresolved promise to allow SET_INSTANCE to transition to ready
              if (
                selectedPlayerEngine === 'dotlottie' ||
                selectedPlayerEngine === 'lottie-web'
              ) {
                return new Promise(() => {});
              }

              switch (selectedPlayerEngine) {
                case 'skottie': {
                  // TODO: Implement actual Skottie WASM player when available
                  console.warn(
                    'Skottie player is not yet implemented, using stub',
                  );

                  return {
                    play: () => {
                      console.log('Skottie play (stub)');
                    },
                    pause: () => {
                      console.log('Skottie pause (stub)');
                    },
                    stop: () => {
                      console.log('Skottie stop (stub)');
                    },
                    setSpeed: (s: number) => {
                      console.log(`Skottie setSpeed (stub): ${s}`);
                    },
                    setLoop: (l: boolean) => {
                      console.log(`Skottie setLoop (stub): ${l}`);
                    },
                    seek: (frame: number) => {
                      console.log(`Skottie seek (stub): ${frame}`);
                    },
                    getCurrentFrame: () => 0,
                    _type: 'skottie',
                  };
                }

                default:
                  throw new Error(
                    `Unknown player engine: ${selectedPlayerEngine}`,
                  );
              }
            }),
            input: ({ context }) => context,
            onDone: {
              target: 'ready',
              actions: [
                assign({
                  instance: ({ event }) => event.output,
                }),
              ],
            },
            onError: {
              target: 'error',
            },
          },
          on: {
            SET_INSTANCE: {
              target: 'ready',
              actions: ['attachInstanceListeners', 'assignInstance'],
            },
            REMOVE_FILE: {
              target: 'idle',
            },
          },
        },

        ready: {
          entry: ['setStatusStopped'],
          on: {
            SET_INSTANCE: {
              // Handle instance if it arrives late (after transition to ready)
              actions: ['attachInstanceListeners', 'assignInstance'],
            },
            PLAY: {
              target: 'playing',
              actions: 'playInstance',
            },
            PAUSE: {
              actions: 'setStatusPaused',
            },
            STOP: {
              target: 'ready',
              actions: ['stopInstance', 'setStatusStopped'],
            },
            SEEK: {
              actions: ['updateSeekFrame', 'seekInstanceImpl'],
            },
            SET_SPEED: {
              actions: ['updateSpeed', 'applySpeedToInstance'],
            },
            SET_LOOP: {
              actions: ['updateLoop', 'applyLoopToInstance'],
            },
            SET_ZOOM: {
              actions: ['updateZoom', 'applyZoomToInstance'],
            },
            SYNC_WITH_FIRST_PLAYER: {
              actions: ['syncWithFirstPlayer'],
            },
            UPDATE_STATUS: {
              actions: 'updateStatus',
            },
            UPDATE_FRAMES: {
              actions: 'updateFrames',
            },
            CHANGE_ENGINE: {
              target: 'loading',
              actions: ['updatePlayerEngine', 'cleanupInstance'],
            },
            REMOVE_FILE: {
              target: 'idle',
            },
          },
        },

        playing: {
          entry: ['playInstance', 'setStatusPlaying'],
          on: {
            PAUSE: {
              target: 'paused',
              actions: 'pauseInstance',
            },
            STOP: {
              target: 'ready',
              actions: ['stopInstance', 'setStatusStopped'],
            },
            UPDATE_STATUS: {
              actions: 'updateStatus',
            },
            SEEK: {
              actions: ['updateSeekFrame', 'seekInstanceImpl'],
            },
            SET_SPEED: {
              actions: ['updateSpeed', 'applySpeedToInstance'],
            },
            SET_LOOP: {
              actions: ['updateLoop', 'applyLoopToInstance'],
            },
            SET_ZOOM: {
              actions: ['updateZoom', 'applyZoomToInstance'],
            },
            SYNC_WITH_FIRST_PLAYER: {
              actions: ['syncWithFirstPlayer'],
            },
            UPDATE_FRAMES: {
              actions: 'updateFrames',
            },
            CHANGE_ENGINE: {
              target: 'loading',
              actions: ['updatePlayerEngine', 'cleanupInstance'],
            },
            REMOVE_FILE: {
              target: 'idle',
            },
          },
        },

        paused: {
          entry: ['pauseInstance', 'setStatusPaused'],
          on: {
            PLAY: {
              target: 'playing',
              actions: 'playInstance',
            },
            STOP: {
              target: 'ready',
              actions: ['stopInstance', 'setStatusStopped'],
            },
            UPDATE_STATUS: {
              actions: 'updateStatus',
            },
            SEEK: {
              actions: ['updateSeekFrame', 'seekInstanceImpl'],
            },
            SET_SPEED: {
              actions: ['updateSpeed', 'applySpeedToInstance'],
            },
            SET_LOOP: {
              actions: ['updateLoop', 'applyLoopToInstance'],
            },
            SET_ZOOM: {
              actions: ['updateZoom', 'applyZoomToInstance'],
            },
            SYNC_WITH_FIRST_PLAYER: {
              actions: ['syncWithFirstPlayer'],
            },
            UPDATE_FRAMES: {
              actions: 'updateFrames',
            },
            CHANGE_ENGINE: {
              target: 'loading',
              actions: ['updatePlayerEngine', 'cleanupInstance'],
            },
            REMOVE_FILE: {
              target: 'idle',
            },
          },
        },

        error: {
          entry: ['setStatusError'],
          on: {
            LOAD_FILE: {
              target: 'loading',
              actions: 'assignFile',
            },
            REMOVE_FILE: {
              target: 'idle',
            },
          },
        },
      },
    },
    {
      actions: {
        assignFile: assign({
          file: ({ event }) => {
            if (event.type === 'LOAD_FILE') {
              return event.file;
            }
            return null;
          },
        }),

        updatePlayerEngine: assign({
          selectedPlayerEngine: ({ event }) => {
            if (event.type === 'CHANGE_ENGINE') {
              return event.engine;
            }
            return 'dotlottie';
          },
          selectedPlayerVersion: ({ event }) => {
            if (event.type === 'CHANGE_ENGINE' && event.version) {
              return event.version;
            }
            return 'latest';
          },
        }),

        playInstance: ({ context }: { context: PlayerContext }) => {
          if (context.instance && typeof context.instance.play === 'function') {
            try {
              context.instance.play();
            } catch (error) {
              console.error(
                `Error playing instance for slot ${context.slotId}:`,
                error,
              );
            }
          }
        },

        pauseInstance: ({ context }: { context: PlayerContext }) => {
          if (
            context.instance &&
            typeof context.instance.pause === 'function'
          ) {
            try {
              context.instance.pause();
            } catch (error) {
              console.error(
                `Error pausing instance for slot ${context.slotId}:`,
                error,
              );
            }
          }
        },

        stopInstance: ({ context }: { context: PlayerContext }) => {
          if (context.instance) {
            try {
              if (typeof context.instance.stop === 'function') {
                context.instance.stop();
                if (typeof context.instance.seek === 'function') {
                  context.instance.seek(0);
                }
              } else if (typeof context.instance.seek === 'function') {
                context.instance.seek(0);
              }
            } catch (error) {
              console.error(
                `Error stopping instance for slot ${context.slotId}:`,
                error,
              );
            }
          }
        },

        updateSeekFrame: assign({
          currentFrame: ({ event }) => {
            if (event.type === 'SEEK') {
              return event.frame;
            }
            return 0;
          },
        }),

        seekInstanceImpl: ({
          context,
          event,
        }: {
          context: PlayerContext;
          event: PlayerEvent;
        }) => {
          if (event.type !== 'SEEK' || !context.instance) return;

          try {
            if (typeof context.instance.seek === 'function') {
              context.instance.seek(event.frame);
            }
          } catch (error) {
            console.error(
              `Error seeking instance for slot ${context.slotId}:`,
              error,
            );
          }
        },

        updateSpeed: assign({
          speed: ({ event }) => {
            if (event.type === 'SET_SPEED') {
              return event.speed;
            }
            return 1.0;
          },
        }),

        // Preserves playback state when changing speed during playback
        applySpeedToInstance: ({
          context,
          self,
        }: {
          context: PlayerContext;
          self: UnhandledAny;
        }) => {
          if (!context.instance) return;

          try {
            const currentState = self.getSnapshot();
            const wasPlaying = currentState?.value === 'playing';
            const instance = context.instance;

            if (typeof instance.setSpeed === 'function') {
              instance.setSpeed(context.speed);
            }

            // Resume playback after speed change to prevent stopping
            // Use requestAnimationFrame and double-check state to handle race conditions
            if (wasPlaying && typeof instance.play === 'function') {
              requestAnimationFrame(() => {
                const snapshot = self.getSnapshot();
                if (snapshot?.value === 'playing' && instance) {
                  try {
                    instance.play();
                  } catch (error) {
                    console.error(
                      `Error resuming playback after speed change for slot ${context.slotId}:`,
                      error,
                    );
                  }
                }
              });
            }
          } catch (error) {
            console.error(
              `Error setting speed for slot ${context.slotId}:`,
              error,
            );
          }
        },

        updateLoop: assign({
          loop: ({ event }) => {
            if (event.type === 'SET_LOOP') {
              return event.loop;
            }
            return false;
          },
        }),

        // Preserves playback state when changing loop during playback
        applyLoopToInstance: ({
          context,
          self,
        }: {
          context: PlayerContext;
          self: UnhandledAny;
        }) => {
          if (!context.instance) return;

          try {
            const currentState = self.getSnapshot();
            const wasPlaying = currentState?.value === 'playing';
            const instance = context.instance;

            if (typeof instance.setLoop === 'function') {
              instance.setLoop(context.loop);
            }

            // Resume playback after loop change to prevent stopping
            if (wasPlaying && typeof instance.play === 'function') {
              requestAnimationFrame(() => {
                const snapshot = self.getSnapshot();
                if (snapshot?.value === 'playing' && instance) {
                  try {
                    instance.play();
                  } catch (error) {
                    console.error(
                      `Error resuming playback after loop change for slot ${context.slotId}:`,
                      error,
                    );
                  }
                }
              });
            }
            // LottieWeb loop cannot be changed dynamically after initialization
          } catch (error) {
            console.error(
              `Error setting loop for slot ${context.slotId}:`,
              error,
            );
          }
        },

        updateZoom: assign({
          zoom: ({ event }) => {
            if (event.type === 'SET_ZOOM') {
              return event.zoom;
            }
            return 100;
          },
        }),

        // Note: Zoom stored in context for UI to use (not applied to instance)
        applyZoomToInstance: ({ context }: { context: PlayerContext }) => {
          if (!context.instance) return;
          try {
            console.log(
              `Zoom set to ${context.zoom}% for slot ${context.slotId}`,
            );
          } catch (error) {
            console.error(
              `Error setting zoom for slot ${context.slotId}:`,
              error,
            );
          }
        },

        cleanupInstance: ({ context }: { context: PlayerContext }) => {
          if (!context.instance) return;

          try {
            if (typeof context.instance.stop === 'function') {
              context.instance.stop();
            }

            const cleanup = context.instance._cleanup;
            if (typeof cleanup === 'function') {
              cleanup();
            }

            const instanceType = context.instance._type;
            const rawInstance = (context.instance as UnhandledAny)._instance;

            if (instanceType === 'dotlottie' && rawInstance) {
              if (typeof rawInstance.destroy === 'function') {
                rawInstance.destroy();
              }
              const canvas = (rawInstance as UnhandledAny)._canvas;
              if (canvas && canvas.parentNode) {
                canvas.parentNode.removeChild(canvas);
              }
            } else if (instanceType === 'lottie-web' && rawInstance) {
              if (typeof rawInstance.destroy === 'function') {
                rawInstance.destroy();
              }
              const container = (rawInstance as UnhandledAny)._container;
              if (container && container.parentNode) {
                container.parentNode.removeChild(container);
              }
            }
          } catch (error) {
            console.error(
              `Error cleaning up instance for slot ${context.slotId}:`,
              error,
            );
          }
        },

        updateFrames: assign({
          currentFrame: ({ event, context }) => {
            if (
              event.type === 'UPDATE_FRAMES' &&
              event.currentFrame !== undefined
            ) {
              return event.currentFrame;
            }
            return context.currentFrame;
          },
          totalFrames: ({ event, context }) => {
            if (
              event.type === 'UPDATE_FRAMES' &&
              event.totalFrames !== undefined
            ) {
              return event.totalFrames;
            }
            return context.totalFrames;
          },
        }),

        updateStatus: assign({
          status: ({ event }) => {
            if (event.type === 'UPDATE_STATUS') {
              return event.status;
            }
            return 'idle';
          },
        }),

        setStatusIdle: assign({ status: 'idle' as const }),
        setStatusPlaying: assign({ status: 'playing' as const }),
        setStatusPaused: assign({ status: 'paused' as const }),
        setStatusStopped: assign({ status: 'stopped' as const }),
        setStatusError: assign({ status: 'error' as const }),

        // Attaches throttled event listeners to DotLottie or lottie-web instance
        attachInstanceListeners: ({
          context: _context,
          event,
          self,
        }: {
          context: PlayerContext;
          event: PlayerEvent;
          self: UnhandledAny;
        }) => {
          if (event.type !== 'SET_INSTANCE' || !event.instance) {
            console.warn(
              'attachInstanceListeners: Invalid event or missing instance',
            );
            return;
          }

          const instance = event.instance;
          const instanceType = (instance as UnhandledAny)._type;

          // Avoid duplicate listeners
          if ((instance as UnhandledAny)._xstateListenersAttached) {
            console.warn('Listeners already attached, skipping');
            return;
          }

          const THROTTLE_MS = 100;
          let lastUpdateTime = 0;

          // Handle lottie-web instances
          if (instanceType === 'lottie-web') {
            const lottieInstance = instance._instance;

            // Throttled frame updates (normalize by subtracting firstFrame)
            const enterFrameHandler = () => {
              const now = Date.now();
              if (now - lastUpdateTime >= THROTTLE_MS) {
                const normalizedFrame =
                  lottieInstance.currentFrame - lottieInstance.firstFrame;
                self.send({
                  type: 'UPDATE_FRAMES',
                  currentFrame: normalizedFrame,
                });
                lastUpdateTime = now;
              }
            };

            // Get loop from state machine context (not closure) for up-to-date value
            const completeHandler = () => {
              const currentState = self.getSnapshot();
              const currentLoop = currentState?.context?.loop ?? false;
              if (!currentLoop) {
                self.send({ type: 'PAUSE' });
                lottieInstance.pause();
              }
            };

            // Send total frames on load
            const dataReadyHandler = () => {
              const totalFrames =
                lottieInstance.totalFrames - lottieInstance.firstFrame ||
                lottieInstance.totalFrames;
              self.send({
                type: 'UPDATE_FRAMES',
                totalFrames,
                currentFrame: 0,
              });
            };

            lottieInstance.addEventListener('enterFrame', enterFrameHandler);
            lottieInstance.addEventListener('complete', completeHandler);
            lottieInstance.addEventListener('data_ready', dataReadyHandler);

            const cleanup = () => {
              // Check if lottieInstance still exists before removing listeners
              if (lottieInstance) {
                try {
                  lottieInstance.removeEventListener(
                    'enterFrame',
                    enterFrameHandler,
                  );
                  lottieInstance.removeEventListener(
                    'complete',
                    completeHandler,
                  );
                  lottieInstance.removeEventListener(
                    'data_ready',
                    dataReadyHandler,
                  );
                } catch (error) {
                  // Instance may already be destroyed, ignore errors
                  console.warn(
                    `Error removing lottie-web listeners for slot ${_context.slotId}:`,
                    error,
                  );
                }
              }
              (instance as UnhandledAny)._xstateListenersAttached = false;
            };

            (instance as UnhandledAny)._xstateListenersAttached = true;
            (instance as UnhandledAny)._cleanup = cleanup;

            // Send initial total frames if available
            if (lottieInstance.totalFrames) {
              const totalFrames =
                lottieInstance.totalFrames - lottieInstance.firstFrame ||
                lottieInstance.totalFrames;
              self.send({
                type: 'UPDATE_FRAMES',
                totalFrames,
                currentFrame: 0,
              });
            }
          } else {
            // Handle DotLottie instances (existing logic)
            const dotLottieInstance = instance;

            const frameHandler = (ev: UnhandledAny) => {
              const now = Date.now();
              if (now - lastUpdateTime >= THROTTLE_MS) {
                const frame =
                  ev.currentFrame ?? dotLottieInstance.currentFrame ?? 0;
                self.send({ type: 'UPDATE_FRAMES', currentFrame: frame });
                lastUpdateTime = now;
              }
            };

            const loadHandler = () => {
              const totalFrames = dotLottieInstance.totalFrames || 0;
              self.send({
                type: 'UPDATE_FRAMES',
                totalFrames,
                currentFrame: 0,
              });
            };

            const playHandler = () => {
              self.send({ type: 'UPDATE_STATUS', status: 'playing' });
            };
            const pauseHandler = () => {
              self.send({ type: 'UPDATE_STATUS', status: 'paused' });
            };
            const stopHandler = () => {
              self.send({ type: 'UPDATE_STATUS', status: 'stopped' });
            };
            // Get loop from state machine context (not closure) for up-to-date value
            const completeHandler = () => {
              const currentState = self.getSnapshot();
              const currentLoop = currentState?.context?.loop ?? false;
              if (!currentLoop) {
                self.send({ type: 'PAUSE' });
                dotLottieInstance.pause();
              }
            };

            dotLottieInstance.addEventListener('frame', frameHandler);
            dotLottieInstance.addEventListener('play', playHandler);
            dotLottieInstance.addEventListener('pause', pauseHandler);
            dotLottieInstance.addEventListener('stop', stopHandler);
            dotLottieInstance.addEventListener('complete', completeHandler);
            dotLottieInstance.addEventListener('load', loadHandler);

            const cleanup = () => {
              // Check if dotLottieInstance still exists before removing listeners
              if (dotLottieInstance) {
                try {
                  dotLottieInstance.removeEventListener('frame', frameHandler);
                  dotLottieInstance.removeEventListener('play', playHandler);
                  dotLottieInstance.removeEventListener('pause', pauseHandler);
                  dotLottieInstance.removeEventListener('stop', stopHandler);
                  dotLottieInstance.removeEventListener(
                    'complete',
                    completeHandler,
                  );
                  dotLottieInstance.removeEventListener('load', loadHandler);
                } catch (error) {
                  // Instance may already be destroyed, ignore errors
                  console.warn(
                    `Error removing DotLottie listeners for slot ${_context.slotId}:`,
                    error,
                  );
                }
              }
              (dotLottieInstance as UnhandledAny)._xstateListenersAttached =
                false;
            };

            (dotLottieInstance as UnhandledAny)._xstateListenersAttached = true;
            (instance as UnhandledAny)._cleanup = cleanup;
          }
        },

        // Creates wrapper interface for DotLottie instance to match standard interface
        // For lottie-web, the instance is already wrapped by the component
        assignInstance: assign({
          instance: ({ event, context }) => {
            if (event.type !== 'SET_INSTANCE' || !event.instance) {
              return context.instance;
            }

            const instance = event.instance;
            const instanceType = (instance as UnhandledAny)._type;

            // If instance is already wrapped (from lottie-web component), return as-is
            if (instanceType === 'lottie-web') {
              return instance;
            }

            // Otherwise, wrap DotLottie instance
            const dotLottieInstance = instance;

            return {
              play: () => dotLottieInstance.play(),
              pause: () => dotLottieInstance.pause(),
              stop: () => dotLottieInstance.stop(),
              setSpeed: (s: number) => {
                if (typeof dotLottieInstance.setSpeed === 'function') {
                  dotLottieInstance.setSpeed(s);
                }
              },
              setLoop: (l: boolean) => {
                if (typeof dotLottieInstance.setLoop === 'function') {
                  dotLottieInstance.setLoop(l);
                }
              },
              seek: (frame: number) => {
                if (typeof dotLottieInstance.setFrame === 'function') {
                  dotLottieInstance.setFrame(Math.floor(frame));
                }
              },
              getCurrentFrame: () => {
                return dotLottieInstance.currentFrame || 0;
              },
              getTotalFrames: () => {
                return dotLottieInstance.totalFrames || 0;
              },
              getFrameRate: () => {
                return dotLottieInstance.frameRate || 60;
              },
              _instance: dotLottieInstance,
              _type: 'dotlottie',
              _cleanup: (event.instance as UnhandledAny)._cleanup,
            };
          },
          totalFrames: ({ event, context }) => {
            if (event.type !== 'SET_INSTANCE' || !event.instance) {
              return context.totalFrames;
            }

            const instance = event.instance;
            const instanceType = instance._type;

            // For lottie-web, use getTotalFrames method
            if (instanceType === 'lottie-web') {
              if (typeof instance.getTotalFrames === 'function') {
                return instance.getTotalFrames();
              }
              return context.totalFrames;
            }

            // For DotLottie, use totalFrames property
            return instance.totalFrames || 0;
          },
        }),

        // Syncs with first player in single file mode (first player is reference)
        syncWithFirstPlayer: ({
          context,
          event,
          self,
        }: {
          context: PlayerContext;
          event: PlayerEvent;
          self: UnhandledAny;
        }) => {
          if (event.type !== 'SYNC_WITH_FIRST_PLAYER' || !context.instance) {
            return;
          }

          const { referenceFrame, speed, loop, zoom, isPlaying } = event;

          // First player (slotId === 0) is reference - don't sync its frame
          if (context.slotId !== 0 && referenceFrame !== undefined) {
            if (Math.abs((context.currentFrame || 0) - referenceFrame) > 0.5) {
              if (typeof context.instance.seek === 'function') {
                context.instance.seek(referenceFrame);
              }
              self.send({ type: 'SEEK', frame: referenceFrame });
            }
          }

          if (Math.abs((context.speed || 1) - speed) > 0.01) {
            self.send({ type: 'SET_SPEED', speed });
          }
          if (context.loop !== loop) {
            self.send({ type: 'SET_LOOP', loop });
          }
          if (context.zoom !== zoom) {
            self.send({ type: 'SET_ZOOM', zoom });
          }

          const currentState = self.getSnapshot()?.value;
          if (isPlaying && currentState !== 'playing') {
            if (currentState === 'ready' || currentState === 'paused') {
              self.send({ type: 'PLAY' });
            }
          } else if (!isPlaying && currentState === 'playing') {
            self.send({ type: 'PAUSE' });
          }
        },

        clearFile: assign({
          file: () => null,
        }),
      },

      guards: {},
    },
  );
