import clsx from 'clsx';
import {
  MIN_ZOOM,
  MAX_ZOOM,
  ZOOM_STEP,
} from '@/features/playback-controls/constants/limits';
import { ControlButton } from '@/features/playback-controls/components/ControlButton';

export interface ZoomControlProps {
  onZoomOut: (zoom: number) => void;
  onZoomIn: (zoom: number) => void;
  disabled: boolean;
  isGlobal: boolean;
  zoom: number;
}

export const ZoomControl = ({
  onZoomOut,
  onZoomIn,
  disabled,
  zoom,
  isGlobal = false,
}: ZoomControlProps) => {
  const handleZoomOut = () => {
    onZoomOut(Math.max(zoom - ZOOM_STEP, MIN_ZOOM));
  };
  const handleZoomIn = () => {
    onZoomIn(Math.min(zoom + ZOOM_STEP, MAX_ZOOM));
  };

  return (
    <div
      className={clsx('flex items-center gap-1', {
        'absolute right-4 bottom-20 gap-2 flex-col-reverse': !isGlobal,
      })}
    >
      <ControlButton
        onClick={handleZoomOut}
        disabled={disabled || zoom <= MIN_ZOOM}
        title="Zoom Out"
        aria-label="Zoom Out"
      >
        -
      </ControlButton>
      <span className="text-[10px] text-gray-500 min-w-[30px] text-center">
        {zoom}%
      </span>
      <ControlButton
        onClick={handleZoomIn}
        disabled={disabled || zoom >= MAX_ZOOM}
        title="Zoom In"
        aria-label="Zoom In"
      >
        +
      </ControlButton>
    </div>
  );
};
