# Lottie Sync Player

A React application for playing `.lottie` animations in multiple synchronized players. Built with Vite, TypeScript, and XState for robust state management.

## 🚀 Technologies

- **Vite** - Build tool and dev server
- **React 19** - UI framework
- **TypeScript** - Type safety
- **XState** - State management with statecharts
- **Tailwind CSS** - Styling
- **@lottiefiles/dotlottie-react** - DotLottie player (currently supported)
- **jszip** - Lottie file parsing

## 📋 Prerequisites

- Node.js (recommended: v18 or higher)
- npm

## 🏃 How to Run

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the development server:

   ```bash
   npm run dev
   ```

3. Open your browser to the local development URL (typically `http://localhost:5173`)

## 🏗️ How to Build

1. Build for production:

   ```bash
   npm run build
   ```

2. Preview the production build:
   ```bash
   npm run preview
   ```

The build output will be in the `dist/` folder.

## 🎬 Application Behavior

The application allows you to play **one or multiple `.lottie` files** simultaneously with synchronized playback controls. You can upload up to **4 files**, and they are rendered in player slots based on the selected layout. Layouts can be changed dynamically to reorganize how players are displayed.

### Single File Mode

When a **single file is uploaded**, the app enters _Single File Mode_:

- Changing the **layout** duplicates the same player into all layout slots
- All duplicated players share state and stay perfectly synchronized
- Synchronized properties include: speed, play/pause, frame position, loop settings, and zoom level

### Multiple File Mode

When **multiple files** are uploaded, the app enters _Multiple File Mode_:

- Each player displays a **different animation**
- Layout can be changed dynamically to reorganize players
- Files can be added or removed at any time

## 🎮 Player Controls

The application provides three levels of controls:

### Shared Controls (per player)

Available for each individual player:

- **Play / Pause** - Toggle playback
- **Loop** - Enable/disable looping
- **Speed** - Adjust playback speed (0.5x - 3x)
- **Zoom** - Control zoom level (50% - 200%)

### Individual Controls

All shared controls plus:

- **Progress Slider** - Seek to specific frames within that player's animation

### Global Controls

Apply shared controls to **all players** simultaneously:

- All shared controls (play/pause, loop, speed, zoom)
- **Backward** and **Forward** frame navigation buttons
- Note: Per-player progress remains independent when using individual controls

## 📚 Project Structure

The project follows a feature-based architecture with:

- `src/app/core/` - Core state machines, hooks, and configuration
- `src/app/features/` - Feature modules (player, playback-controls, uploader, layout)
- `src/app/infrastructure/` - Player implementations
- `src/app/ui/` - Reusable UI components

## ⚠️ Limitations & Known Issues

### Limitations

- **Skottie Player** - Skottie player is not implemented
- **Version Control** - Version Control is not implemented

### Known Issues

- **GlobalControls Play/Pause Sync Issue** - GlobalControls play/pause button not always sync with individual player in case of one player
- **Lottie-Web Player Duplication Inconsistency** - For lottie-web player Single File mode player duplication is not consistent, (new player may start with the wrong size and status:play/pause)
- **Zoom Control Not Modifying Players** - Zoom Control does not modify Players itself, it only displays synced values between Global and individual controls
- **Playback Progress Difference After Duplication** - When duplicating a player in Single File Mode, there may be a slight playback progress difference (1-2 frames) between duplicated players. This is caused by timeout delays and animation load time differences when initializing multiple player instances.
