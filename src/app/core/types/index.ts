/**
 * Core application types
 *
 * This module exports all core types used throughout the application,
 * including state machine types and shared application types.
 */

// Common types
export type { FileSlot } from './common.types';

// App machine types
export type {
  AppContext,
  AppEvent,
  LoadFilesServiceResponse,
} from './app.types';

// Player machine types
export type { PlayerContext, PlayerEvent } from './player.types';

/* eslint-disable  @typescript-eslint/no-explicit-any */
export type UnhandledAny = any;
