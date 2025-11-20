# State Machine Documentation

This directory contains statechart definitions and documentation for the Lottie Sync Player application's state machines.

## Files

- `appMachine.stately.json` - Main application state machine
- `playerMachine.stately.json` - Individual player state machine
- `README.md` - This file

## State Machine Overview

The application uses a hierarchical actor model with two main state machines:

1. **App Machine** - Orchestrates the overall application state, file management, and global controls
2. **Player Machine** - Manages individual player instances (one per slot, up to 4 slots)

---

## App Machine (`appMachine`)

### State Diagram

```
┌─────┐
│idle │
└──┬──┘
   │ LOAD_FILES
   ▼
┌─────────────┐
│loadingFiles │◄──┐
└──────┬──────┘   │
       │          │
       │ onDone   │ onError
       ▼          │
   ┌───────┐      │
   │ ready │      │
   └───┬───┘      │
       │          │
       │ PLAY_ALL │
       ▼          │
   ┌────────┐    │
   │playing │    │
   └───┬────┘    │
       │         │
       │ PAUSE_ALL│
       ▼         │
   ┌────────┐   │
   │ paused │   │
   └────────┘   │
                │
                ▼
            ┌───────┐
            │ error │
            └───────┘
```

### States

- **`idle`** - Initial state, waiting for files to be loaded
- **`loadingFiles`** - Files are being parsed and player actors are being spawned
- **`ready`** - Files loaded, players ready, but not playing
- **`playing`** - All players are currently playing
- **`paused`** - All players are paused
- **`error`** - An error occurred (e.g., file parsing failed)

### Key Transitions

- `idle` → `loadingFiles`: When `LOAD_FILES` event is received
- `loadingFiles` → `ready`: When file parsing succeeds
- `loadingFiles` → `error`: When file parsing fails
- `ready` ↔ `playing` ↔ `paused`: Based on `PLAY_ALL`, `PAUSE_ALL`, `STOP_ALL` events

### Context

The app machine context includes:

- `files`: Array of 4 file slots (can be null)
- `layout`: Layout configuration (1|2|3|4)
- `globalPlaying`: Whether all players are playing
- `globalSpeed`: Global playback speed
- `players`: Record of player actor refs (keyed by 'player-1' through 'player-4')
- `history`: Array of state snapshots for undo
- `redoStack`: Array of state snapshots for redo
- `error`: Error message if in error state

---

## Player Machine (`playerMachine`)

### State Diagram

```
┌─────┐
│idle │
└──┬──┘
   │ LOAD_FILE
   ▼
┌─────────┐
│loading  │
└────┬────┘
     │
     │ onDone
     ▼
  ┌───────┐
  │ ready │
  └───┬───┘
      │
      │ PLAY
      ▼
  ┌────────┐
  │playing │
  └───┬────┘
      │
      │ PAUSE
      ▼
  ┌────────┐
  │ paused │
  └────────┘
```

### States

- **`idle`** - No file loaded, no player instance
- **`loading`** - File loaded, player instance being initialized
- **`ready`** - Player instance ready, but not playing
- **`playing`** - Player is currently playing
- **`paused`** - Player is paused
- **`error`** - An error occurred during loading

### Key Transitions

- `idle` → `loading`: When `LOAD_FILE` event is received
- `loading` → `ready`: When player instance initialization succeeds
- `loading` → `error`: When player instance initialization fails
- `ready` ↔ `playing` ↔ `paused`: Based on `PLAY`, `PAUSE`, `STOP` events

### Context

Each player machine context includes:

- `slotId`: Slot identifier (0-3)
- `file`: FileSlot data or null
- `selectedPlayerEngine`: 'dotlottie' | 'lottie-web' | 'skottie'
- `selectedPlayerVersion`: Version string
- `instance`: Reference to the actual player instance
- `currentTime`: Current playback time
- `duration`: Total animation duration
- `speed`: Playback speed multiplier
- `loop`: Whether animation should loop

---

## Actor Spawning

### How Actors Are Spawned

Player actors are spawned in the `loadingFiles` state of the app machine:

1. **When `LOAD_FILES` event is received:**
   - The `loadFiles` service is invoked
   - For each of the 4 slots (indices 0-3), a player machine is created using `createPlayerMachine(slotId)`
   - Each player machine is wrapped in an actor using `createActor(playerMachine, { id: 'player-{slotId+1}' })`
   - Actors are started with `playerActor.start()`
   - Actor refs are stored in `context.players` with keys: `'player-1'`, `'player-2'`, `'player-3'`, `'player-4'`

2. **Actor Lifecycle:**
   - Actors are spawned once per slot and **persist across layout changes**
   - Actors are **NOT** unspawned when transitioning between `ready`, `playing`, and `paused` states
   - Actors remain mounted and can receive events at any time
   - Actors are only cleaned up when:
     - Files are removed (`REMOVE_FILE` event)
     - App is reset to `idle` state

3. **Entry Action in `ready` State:**
   - The `ready` state has an entry action that ensures all 4 player actors are spawned
   - This handles edge cases where `ready` is entered without going through `loadingFiles`
   - Missing actors are spawned on-the-fly

### Example Code

```typescript
// In appMachine's loadFiles service:
for (let i = 0; i < 4; i++) {
  const slotId = `player-${i + 1}`;

  if (!players[slotId]) {
    const playerMachine = createPlayerMachine(i);
    const playerActor = createActor(playerMachine, { id: slotId });
    playerActor.start();
    players[slotId] = playerActor;
  }
}
```

---

## Global Events Broadcasting

### How Global Events Broadcast to Player Actors

The app machine broadcasts events to all spawned player actors for synchronized control:

1. **Broadcasting Mechanism:**
   - Actions iterate over `context.players` (all actor refs)
   - Each actor receives the corresponding event via `actor.send(event)`

2. **Broadcast Actions:**
   - **`startAllPlayers`**: Sends `{ type: 'PLAY' }` to all players
   - **`pauseAllPlayers`**: Sends `{ type: 'PAUSE' }` to all players
   - **`stopAllPlayers`**: Sends `{ type: 'STOP' }` to all players
   - **`seekAllPlayers`**: Sends `{ type: 'SEEK', time: number }` to all players
   - **`broadcastSpeedToPlayers`**: Sends `{ type: 'SET_SPEED', speed: number }` to all players

3. **Event Flow:**

   ```
   User Action → App Machine Event → App Machine Action → Player Actor Events

   Example:
   User clicks "Play All"
   → send({ type: 'PLAY_ALL' })
   → App machine transitions to 'playing'
   → 'startAllPlayers' action executes
   → For each player in context.players:
      player.send({ type: 'PLAY' })
   → Each player machine transitions to 'playing'
   ```

4. **Throttling Considerations:**
   - `SEEK_ALL` events may need throttling for performance
   - Consider percentage-based seeking for animations with different durations
   - See comments in `appMachine.ts` for implementation guidance

### Example Code

```typescript
// In appMachine actions:
startAllPlayers: ({ context }) => {
  Object.values(context.players).forEach((player) => {
    player.send({ type: 'PLAY' } satisfies PlayerEvent);
  });
},

seekAllPlayers: ({ context, event }) => {
  if (event.type === 'SEEK_ALL') {
    Object.values(context.players).forEach((player) => {
      player.send({ type: 'SEEK', time: event.time } satisfies PlayerEvent);
    });
  }
},
```

---

## Undo/Redo Mechanism

### How Undo/Redo Works

The app machine implements a snapshot-based undo/redo system:

1. **Snapshot Structure (`AppStateSnapshot`):**

   ```typescript
   {
     files: Array<FileSlot | null>,
     layout: 1 | 2 | 3 | 4,
     autoLayoutEnabled: boolean,
     globalPlaying: boolean,
     globalLoop: boolean,
     globalSpeed: number,
     playerStates: {
       [playerId: string]: {
         currentTime: number,
         duration: number,
         speed: number,
         loop: boolean
       }
     }
   }
   ```

2. **History Management:**
   - `context.history`: Stack of previous state snapshots
   - `context.redoStack`: Stack of states that were undone (for redo)

3. **When Snapshots Are Created:**
   - Before `LOAD_FILES` (captures empty state)
   - Before `REPLACE_FILE` (captures current file state)
   - Before `REMOVE_FILE` (captures current file state)
   - Before `SET_LAYOUT` (captures current layout)
   - Optionally before `SET_SPEED`, `PLAY_ALL`, `PAUSE_ALL` (if desired)

4. **Undo Process:**
   - `performUndoAssign`: Pops last snapshot from `history`, restores context
   - `restoreUndoPlayerStates`: Sends events to player actors to restore their state
   - Current state is pushed to `redoStack`

5. **Redo Process:**
   - `performRedoAssign`: Pops last snapshot from `redoStack`, restores context
   - `restoreRedoPlayerStates`: Sends events to player actors to restore their state
   - Current state is pushed back to `history`

6. **Player State Restoration:**
   - After restoring app context, player states are restored by:
     - Sending `SET_SPEED` events to restore speed
     - Sending `SET_LOOP` events to restore loop setting
     - Sending `SEEK` events to restore playback position

### Example Flow

```
1. User loads files → pushHistory() → snapshot saved
2. User changes layout → pushHistory() → snapshot saved
3. User clicks Undo → performUndo() → layout restored, current state → redoStack
4. User clicks Redo → performRedo() → layout restored again, current state → history
```

---

## Services to Expand

### App Machine Services

#### `parseLottieFileService` (in `loadingFiles` state)

**Location:** `appMachine.ts` - `loadingFiles` state `invoke.src`

**Current Implementation:**

- Calls `parseLottieFile(file: File)` for each uploaded file
- Returns `ParsedLottieFile` with `animationJson`, `blobUrl`, and `file`
- Creates `FileSlot` objects with `id`, `parsedFile`, and `index`
- Spawns player actors and sends `LOAD_FILE` events

**To Expand:**

- Add error handling for unsupported file types
- Add progress tracking for multiple file uploads
- Add validation for Lottie JSON structure
- Add support for remote URLs (fetch and parse)

**File:** `src/utils/parseLottieFile.ts`

---

### Player Machine Services

#### `loadPlayerInstanceService` (in `loading` state)

**Location:** `playerMachine.ts` - `loading` state `invoke.src`

**Current Implementation:**

- Placeholder that returns `null`
- Should initialize the actual player instance based on `selectedPlayerEngine`

**To Expand:**

1. **DotLottie Player:**

   ```typescript
   case 'dotlottie':
     // Use @lottiefiles/dotlottie-react
     // Create DotLottie component instance
     // Load from context.file.parsedFile.blobUrl or animationJson
     // Return component ref or player API object
   ```

2. **WebLottie Player:**

   ```typescript
   case 'lottie-web':
     // Use lottie-web library
     // Call lottie.loadAnimation({
     //   container: element,
     //   animationData: context.file.parsedFile.animationJson,
     //   renderer: 'svg' | 'canvas' | 'html',
     // })
     // Return lottie instance
   ```

3. **Skottie Player:**
   ```typescript
   case 'skottie':
     // Use Skottie (Skia-based player)
     // Initialize Skottie player instance
     // Load animation from context.file.parsedFile.animationJson
     // Return Skottie instance
   ```

**Implementation Notes:**

- Attach event listeners for `timeupdate`, `complete`, `loopComplete`
- Send `UPDATE_TIME` events back to app machine if needed
- Handle player-specific initialization options (speed, loop, autoplay)
- Store instance reference in `context.instance` for later use

**File:** `src/app/machines/playerMachine.ts` - `loadInstance` service

---

## State Machine Visualization

### Importing into Stately Studio

1. Open [Stately Studio](https://stately.ai/editor)
2. Import `appMachine.stately.json` or `playerMachine.stately.json`
3. The state machines will be visualized with all states, transitions, and events
4. You can edit and export updated JSON files

### Visual Representation

The JSON files are minimal skeletons. For full visualization with all actions, guards, and services, refer to the TypeScript source files:

- `src/app/machines/appMachine.ts`
- `src/app/machines/playerMachine.ts`

---

## Additional Notes

- **Type Safety:** All events and context are strongly typed in TypeScript
- **Actor Communication:** Player actors communicate with app machine via events
- **State Persistence:** Consider adding persistence layer for `history` and `redoStack` if needed
- **Error Recovery:** Error states can be recovered by sending appropriate events (e.g., `LOAD_FILES` to retry)
- **Performance:** Consider debouncing/throttling `SEEK_ALL` events for smooth performance

---

## Related Files

- **Source Code:**
  - `src/app/machines/appMachine.ts` - App machine implementation
  - `src/app/machines/playerMachine.ts` - Player machine implementation
  - `src/app/providers/AppMachineProvider.tsx` - React integration

- **Utilities:**
  - `src/utils/parseLottieFile.ts` - File parsing utility
  - `src/config/index.ts` - Player configuration

- **Documentation:**
  - `STATE_MANAGEMENT.md` - High-level state management overview
