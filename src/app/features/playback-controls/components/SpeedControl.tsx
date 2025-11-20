import {
  MIN_SPEED,
  MAX_SPEED,
  SPEED_STEP,
} from '@/features/playback-controls/constants/limits';
import { ControlButton } from '@/features/playback-controls/components/ControlButton';

export interface SpeedControlProps {
  onChange: (speed: number) => void;
  disabled: boolean;
  speed: number;
}

export const SpeedControl = ({
  onChange,
  disabled,
  speed,
}: SpeedControlProps) => {
  const handleSpeedClick = () => {
    const nextSpeed =
      speed >= MAX_SPEED
        ? MIN_SPEED
        : Math.round((speed + SPEED_STEP) * 100) / 100;
    onChange(nextSpeed);
  };
  return (
    <ControlButton
      onClick={handleSpeedClick}
      disabled={disabled}
      aria-label="Change playback speed"
      className="text-[10px]"
    >
      {speed}x
    </ControlButton>
  );
};
