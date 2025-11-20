# State Machines Documentation

This document provides detailed documentation for the XState machines used in the Lottie Sync Player application.

## Overview

The application uses a hierarchical actor model with two main state machines:

1. **App Machine** - Orchestrates the overall application state, file management, and global controls
2. **Player Machine** - Manages individual player instances (one per slot, up to 4 slots)

## App Machine (`appMachine.ts`)

### Purpose

The app machine manages:

- File loading and parsing
- Player actor spawning and lifecycle
- Global playback control (play, pause, stop, seek)
- Layout management
- Single file mode synchronization

### State Flow

```
idle -> loadingFiles -> ready -> playing/paused
                      -> error (on failure)
```

### States

- **`idle`** - Initial state, waiting for files to be loaded
- **`loadingFiles`** - Files are being parsed and player actors are being spawned
- **`ready`** - Files loaded, players ready, but not playing
- **`playing`** - All players are currently playing
- **`paused`** - All players are paused
- **`error`** - An error occurred (e.g., file parsing failed)

### Key Features

#### File Parsing Service

The `loadFiles` service:

- Parses up to 4 uploaded files using `parseLottieFile()`
- Creates `FileSlot` objects with parsed file data
- Handles per-file errors gracefully (continues processing other files)
- Spawns player actors for all 4 slots (even if some are empty)

#### Player Actor Lifecycle

- Player actors are spawned once per slot (0-3) and persist across layout changes
- Actors are NOT unspawned when layout changes (they remain mounted)
- Actors are only unspawned when files are removed or app resets
- Each actor has a unique ID: 'player-1', 'player-2', 'player-3', 'player-4'
- Actor refs are stored in `context.players` for easy access

#### Single File Mode

When only one file is loaded:

- `isSingleFileMode` is set to `true`
- The same file is displayed across all visible slots
- All players are synchronized with the first player's frame position
- Global controls (speed, loop, zoom, play state) are synchronized across all players

#### Blob URL Management

- Blob URLs are created when files are parsed
- Blob URLs are revoked when files are removed to prevent memory leaks
- Cleanup happens in `removeFile`, `LOAD_FILES` onDone, and `addSingleFile` actions

### Events

- `LOAD_FILES` - Load and parse multiple files
- `ADD_FILE` - Add a single file to next available slot
- `REMOVE_FILE` - Remove file from specified slot
- `PLAY_ALL` - Start all players
- `PAUSE_ALL` - Pause all players
- `STOP_ALL` - Stop all players
- `SEEK_ALL` - Seek all players to absolute frame
- `SEEK_BY_ALL` - Seek all players by relative frames
- `SET_SPEED` - Set global playback speed
- `SET_LOOP_ALL` - Set global loop setting
- `ZOOM_IN` / `ZOOM_OUT` - Adjust global zoom
- `SET_LAYOUT` - Change layout configuration
- `SYNC_PLAYERS` - Manually trigger player synchronization

## Player Machine (`playerMachine.ts`)

### Purpose

The player machine manages:

- Loading and initializing player instances
- Playback control (play, pause, stop, seek)
- Player engine selection and version management
- Speed and loop settings
- Instance lifecycle management

### State Flow

```
idle -> loading -> ready -> playing/paused
                  -> error (on failure)
```

### States

- **`idle`** - No file loaded, no player instance
- **`loading`** - File is loaded, player instance is being initialized
- **`ready`** - Player instance is loaded and ready to play
- **`playing`** - Player is currently playing
- **`paused`** - Player is paused but ready to resume
- **`error`** - An error occurred (e.g., file loading failed)

### Key Features

#### Instance Management

The `instance` field stores a reference to the actual player instance:

- **DotLottie**: Component ref or player API object (provided via `SET_INSTANCE` event)
- **LottieWeb**: `lottie.loadAnimation()` return value
- **Skottie**: Skottie player instance (stub implementation)

#### Player Engine Initialization

**DotLottie:**

- Instance is provided by React component via `SET_INSTANCE` event
- The loading service returns a promise that never resolves
- Event listeners are attached when instance is received

**LottieWeb:**

- Instance is created in the loading service
- Hidden container element is created for rendering
- Event listeners are attached for frame updates (throttled to 10fps)
- Container is cleaned up when instance is destroyed

**Skottie:**

- Currently a stub implementation
- Will be implemented when WASM player is available

#### Event Listeners

Frame updates are throttled to 10fps (100ms) to avoid overwhelming the state machine with events.

For LottieWeb:

- `enterFrame` event is throttled and normalized (subtracts firstFrame)
- `complete` event checks current loop setting from state machine context (not closure) to ensure up-to-date value

#### Speed and Loop Changes

When speed or loop changes during playback:

- Current playing state is captured
- Setting is applied to instance
- Playback is resumed using `requestAnimationFrame` to ensure setting has taken effect
- State is double-checked before resuming to handle race conditions

#### Cleanup

The `cleanupInstance` action:

- Stops the instance if playing
- Calls cleanup function to remove event listeners
- Destroys instance based on type (DotLottie, LottieWeb)
- Removes DOM elements (canvas for DotLottie, container for LottieWeb)

### Events

- `LOAD_FILE` - Load a file into this player
- `PLAY` - Start playback
- `PAUSE` - Pause playback
- `STOP` - Stop playback and reset to beginning
- `SEEK` - Seek to absolute frame
- `SET_SPEED` - Set playback speed
- `SET_LOOP` - Set loop setting
- `SET_ZOOM` - Set zoom level
- `SET_INSTANCE` - Provide DotLottie instance from React component
- `UPDATE_FRAMES` - Update current/total frames from player events
- `UPDATE_STATUS` - Update player status from player events
- `SYNC_WITH_FIRST_PLAYER` - Sync with first player in single file mode
- `CHANGE_ENGINE` - Change player engine
- `REMOVE_FILE` - Remove file and cleanup

### Edge Cases

1. **DotLottie Promise Never Resolves**: The loading service returns a promise that never resolves for DotLottie, allowing `SET_INSTANCE` event to handle the transition.

2. **LottieWeb Loop Limitation**: Loop setting cannot be changed dynamically after initialization - it's set during `loadAnimation()`.

3. **Frame Normalization**: LottieWeb frames are normalized (subtract firstFrame) to match DotLottie's 0-based frame indexing.

4. **Closure Issues**: Event handlers use `self.getSnapshot()` to get current state instead of closure values to ensure up-to-date context.

5. **Race Conditions**: Speed/loop changes use `requestAnimationFrame` and double-check state before resuming playback.

## Architecture Notes

### Actor Communication

- App machine spawns player actors and stores refs in `context.players`
- App machine sends events to player actors to control playback
- Player actors send events back to themselves via `self.send()` for internal state updates

### Memory Management

- Blob URLs are created when files are parsed and revoked when files are removed
- Player instances are cleaned up when transitioning to idle state
- DOM elements are removed during cleanup
- Event listeners are removed during cleanup

### Error Handling

- File parsing errors are handled per-file (continue processing other files)
- Player initialization errors transition to error state
- Errors are stored in context and can be accessed by UI components
