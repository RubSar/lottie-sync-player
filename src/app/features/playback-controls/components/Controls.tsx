import { useRef } from 'react';
import clsx from 'clsx';
import { LayoutSelector } from '@/features/layout/components/LayoutSelector';
import { SpeedControl } from '@/features/playback-controls/components/SpeedControl';
import { StopControl } from '@/features/playback-controls/components/StopControl';
import { PlayPauseControl } from '@/features/playback-controls/components/PlayPauseControl';
import { LoopControl } from '@/features/playback-controls/components/LoopControl';
import { ZoomControl } from '@/features/playback-controls/components/ZoomControl';
import { ProgressControl } from '@/features/playback-controls/components/ProgressControl';
import { SeekControl } from '@/features/playback-controls/components/SeekControl';
import type { LayoutGridType } from '@/features/layout/types';

interface ControlsProps {
  // Playback state
  isPlaying: boolean;
  onPlay: VoidFunction;
  onPause: VoidFunction;
  onStop: VoidFunction;
  disabled?: boolean;

  // Seek controls
  totalFrames?: number;
  currentFrame?: number;
  onSeek?: (frame: number) => void;

  // Loop control
  onLoopChange: (loop: boolean) => void;
  loop: boolean;

  // Speed control
  onSpeedChange: (speed: number) => void;
  speed: number;

  // Zoom controls
  onZoomOut: (zoom: number) => void;
  onZoomIn: (zoom: number) => void;
  zoom: number;

  // Layout selector (optional, only for global controls)
  onLayoutChange?: (layout: LayoutGridType) => void;
  layout?: LayoutGridType;
  isGlobal?: boolean;
}

/**
 * Reusable Controls Component
 *
 * Provides consistent playback controls (play/pause/stop, seek, loop, speed, zoom)
 * that can be used in both GlobalControls and PlayerSlot components.
 * Optionally includes layout selector for global controls.
 */
export const Controls = ({
  isPlaying,
  onPlay,
  onPause,
  onStop,
  disabled = false,
  totalFrames = 50,
  currentFrame = 0,
  onSeek,
  loop,
  onLoopChange,
  speed,
  onSpeedChange,
  zoom,
  onZoomIn,
  onZoomOut,
  isGlobal = false,
  layout,
  onLayoutChange,
}: ControlsProps) => {
  // Track if we were playing before seek started
  const wasPlayingRef = useRef(false);

  const handleFrameChange = (newFrame: number) => {
    if (onSeek && totalFrames > 0) {
      // Seek directly to frame
      onSeek(newFrame);
    }
  };

  // Pause when starting to seek (if currently playing)
  const handleSeekStart = () => {
    if (isPlaying) {
      wasPlayingRef.current = true;
      onPause();
    } else {
      wasPlayingRef.current = false;
    }
  };

  // Resume after seeking (if was playing before)
  const handleSeekEnd = () => {
    if (wasPlayingRef.current) {
      onPlay();
      wasPlayingRef.current = false;
    }
  };

  const handleSeek = (seek: number) => {
    // For global controls, this is called with relative frames (positive/negative)
    // Pass it through to onSeek if provided
    if (onSeek) {
      onSeek(seek);
    }
  };

  return (
    <div
      className={clsx(
        'flex items-center justify-between bg-white mt-auto',
        isGlobal
          ? 'gap-16 border-t border-gray-200 p-4 shadow-lg'
          : 'gap-4 p-0 border-0 shadow-none',
      )}
    >
      {/* Layout Selector */}
      {isGlobal && layout && onLayoutChange && (
        <LayoutSelector
          disabled={disabled}
          selectedLayout={layout}
          onLayoutChange={onLayoutChange}
        />
      )}

      <div
        className={clsx('flex items-center gap-2 flex-1', {
          'justify-center': isGlobal,
        })}
      >
        <PlayPauseControl
          disabled={disabled}
          isPlaying={isPlaying}
          onPause={onPause}
          onPlay={onPlay}
        />
        {!isGlobal && onSeek && totalFrames > 0 && (
          <ProgressControl
            max={totalFrames}
            value={currentFrame}
            onChange={handleFrameChange}
            onMouseDown={handleSeekStart}
            onMouseUp={handleSeekEnd}
            onTouchStart={handleSeekStart}
            onTouchEnd={handleSeekEnd}
            disabled={disabled}
          />
        )}
        {isGlobal && <SeekControl disabled={disabled} onChange={handleSeek} />}
      </div>

      <div className="flex items-center justify-center gap-3">
        <StopControl disabled={disabled} onClick={onStop} />

        <LoopControl
          disabled={disabled}
          isLooping={loop}
          onChange={onLoopChange}
        />

        {/* Speed Control */}
        <SpeedControl
          speed={speed}
          disabled={disabled}
          onChange={onSpeedChange}
        />

        {/* Zoom Controls */}
        <ZoomControl
          disabled={disabled}
          zoom={zoom}
          onZoomIn={onZoomIn}
          onZoomOut={onZoomOut}
          isGlobal={isGlobal}
        />
      </div>
    </div>
  );
};
