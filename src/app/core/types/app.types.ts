import type { ActorRef } from 'xstate';
import type { LayoutSlots } from '@/features/layout/types';
import type { FileSlot } from './common.types';
import type { PlayerEvent } from './player.types';
import type { UnhandledAny } from '@/core/types/index';

/**
 * AppContext defines the global application state managed by the app machine.
 */
export interface AppContext {
  /** Array of file slots (can contain null for empty slots) */
  files: Array<FileSlot | null>;
  /** Layout configuration: 1 = 1x1, 2 = 1x2, 3 = 1x3, 4 = 2x2 */
  layout: LayoutSlots;
  /** Whether automatic layout adjustment is enabled */
  autoLayoutEnabled: boolean;
  /** Whether we're in single file mode (only one file uploaded, should duplicate across slots) */
  isSingleFileMode: boolean;
  /** Global playing state - true when all players are playing */
  globalPlaying: boolean;
  /** Global loop setting - true when all players should loop */
  globalLoop: boolean;
  /** Global playback speed */
  globalSpeed: number;
  /** Global zoom level in percentage */
  globalZoom: number;
  /** Map of player actor references keyed by slot ID (e.g., 'player-1', 'player-2') */
  players: Record<string, ActorRef<UnhandledAny, PlayerEvent>>;
  /** Error message if an error occurred during file loading */
  error: string | null;
}

/**
 * Event type definitions for the app machine.
 */
export type AppEvent =
  | { type: 'LOAD_FILES'; files: File[] }
  | { type: 'ADD_FILE'; file: File; slotIndex?: number }
  | {
      type: 'ASSIGN_ADD_FILE_RESULT';
      files: Array<FileSlot | null>;
      players: Record<string, ActorRef<any, PlayerEvent>>;
    }
  | { type: 'ASSIGN_ERROR'; error: string }
  | { type: 'PLAY_ALL' }
  | { type: 'PAUSE_ALL' }
  | { type: 'STOP_ALL' }
  | { type: 'SEEK_ALL'; frame: number }
  | { type: 'SEEK_BY_ALL'; frames: number }
  | { type: 'SET_SPEED'; speed: number }
  | { type: 'SET_LOOP_ALL'; loop: boolean }
  | { type: 'ZOOM_IN' }
  | { type: 'ZOOM_OUT' }
  | { type: 'SET_LAYOUT'; layout: LayoutSlots }
  | { type: 'REPLACE_FILE'; slotIndex: number; file: File }
  | { type: 'REMOVE_FILE'; slotIndex: number }
  | { type: 'SYNC_PLAYERS' };

/**
 * Service response type for the loadFiles service.
 */
export interface LoadFilesServiceResponse {
  /** Array of FileSlot objects (max 4, can contain null for empty slots) */
  files: Array<FileSlot | null>;
  /** Map of player actor references keyed by slot ID */
  players: Record<string, ActorRef<any, PlayerEvent>>;
}
