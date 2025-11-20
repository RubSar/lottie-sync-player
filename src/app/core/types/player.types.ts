import type { FileSlot } from './common.types';
import type { UnhandledAny } from '@/core/types/index';

/**
 * PlayerContext defines the state for a single player instance.
 * Each player machine manages one slot's playback state and player engine.
 */
export interface PlayerContext {
  /** Slot identifier (0-3) */
  slotId: number;
  /** File slot data containing parsed Lottie file, or null if no file loaded */
  file: FileSlot | null;
  /** Selected player engine type */
  selectedPlayerEngine: 'dotlottie' | 'lottie-web' | 'skottie';
  /** Selected version of the player engine */
  selectedPlayerVersion: string;
  /** Reference to the actual player instance (e.g., DotLottie component ref, lottie-web instance) */
  instance: UnhandledAny | null;
  /** Current frame number */
  currentFrame: number;
  /** Total number of frames in the animation */
  totalFrames: number;
  /** Playback speed multiplier (default: 1.0) */
  speed: number;
  /** Whether the animation should loop */
  loop: boolean;
  /** Zoom level in percentage (default: 100, min: 50, max: 200, step: 25) */
  zoom: number;
  /** Status of the player */
  status: 'idle' | 'playing' | 'paused' | 'stopped' | 'completed' | 'error';
}


/**
 * Experimental: Intended to replace UnhandledAny
 */
// export type PlayerMachine<T> = T & {
//   _cleanup?: VoidFunction;
//   _xstateListenersAttached?: boolean;
//   _type: 'dotlottie' | 'lottie-web';
//   _container: HTMLDivElement;
//   _canvas: HTMLCanvasElement;
//   _instance: T;
// };
//
// export type SupportedPlayerMachines =
//   | PlayerMachine<DotLottie>
//   | PlayerMachine<AnimationItem>;


/**
 * Event type definitions for the player machine.
 */
export type PlayerEvent =
  | { type: 'LOAD_FILE'; file: FileSlot }
  | { type: 'PLAY' }
  | { type: 'PAUSE' }
  | { type: 'STOP' }
  | { type: 'SEEK'; frame: number }
  | { type: 'SET_SPEED'; speed: number }
  | { type: 'SET_LOOP'; loop: boolean }
  | { type: 'SET_ZOOM'; zoom: number }
  | { type: 'UPDATE_FRAMES'; currentFrame?: number; totalFrames?: number }
  | {
      type: 'UPDATE_STATUS';
      status: 'idle' | 'playing' | 'paused' | 'stopped' | 'completed' | 'error';
    }
  | { type: 'SET_INSTANCE'; instance: UnhandledAny | null }
  | {
      type: 'CHANGE_ENGINE';
      engine: 'dotlottie' | 'lottie-web' | 'skottie';
      version?: string;
    }
  | {
      type: 'SYNC_WITH_FIRST_PLAYER';
      referenceFrame: number;
      speed: number;
      loop: boolean;
      zoom: number;
      isPlaying: boolean;
    }
  | { type: 'REMOVE_FILE' };
