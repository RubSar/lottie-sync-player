import { useState, useEffect, useCallback } from 'react';
import {
  DEFAULT_SEEK,
  MAX_SEEK,
  SEEK_STEP,
  MIN_SEEK,
} from '@/features/playback-controls/constants/limits';
import { ControlButton } from '@/features/playback-controls/components/ControlButton';

export interface SeekControlsProps {
  onChange: (seek: number) => void;
  disabled: boolean;
}

const pulseAnimationClassNames =
  'animate-pulse scale-105 ring-2 ring-teal-500 ring-opacity-75';

export const SeekControl = ({ onChange, disabled }: SeekControlsProps) => {
  const [seekValue, setSeekValue] = useState(DEFAULT_SEEK);
  const [animationTrigger, setAnimationTrigger] = useState<
    'left' | 'right' | 'center' | null
  >(null);

  const handleBackward = () => {
    setAnimationTrigger('left');
    onChange(-seekValue);
  };

  const handleForward = () => {
    setAnimationTrigger('right');
    onChange(seekValue);
  };

  const handleSeekChange = useCallback(() => {
    const nextSeek =
      seekValue >= MAX_SEEK
        ? MIN_SEEK
        : Math.round((seekValue + SEEK_STEP) * 100) / 100;
    setAnimationTrigger('center');
    setSeekValue(nextSeek);
  }, [seekValue]);

  useEffect(() => {
    if (disabled) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setAnimationTrigger('left');
        onChange(-seekValue);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setAnimationTrigger('right');
        onChange(seekValue);
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        handleSeekChange();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [disabled, seekValue, onChange, handleSeekChange]);

  // Reset animation after it completes
  useEffect(() => {
    if (animationTrigger) {
      const timer = setTimeout(() => {
        setAnimationTrigger(null);
      }, 300);

      return () => clearTimeout(timer);
    }
  }, [animationTrigger]);

  return (
    <div className="flex items-center justify-center gap-3">
      <ControlButton
        onClick={handleBackward}
        disabled={disabled}
        title="Backward"
        aria-label="Backward"
        className={`transition-all duration-300 ${
          animationTrigger === 'left' ? pulseAnimationClassNames : ''
        }`}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M11 17l-5-5 5-5" />
          <path d="M18 17l-5-5 5-5" />
        </svg>
      </ControlButton>
      <ControlButton
        onClick={handleSeekChange}
        disabled={disabled}
        className={`text-[10px] transition-all duration-300 ${
          animationTrigger === 'center' ? pulseAnimationClassNames : ''
        }`}
        aria-label="Change seek value"
      >
        {seekValue}
      </ControlButton>
      <ControlButton
        onClick={handleForward}
        disabled={disabled}
        title="Forward"
        aria-label="Forward"
        className={`transition-all duration-300 ${
          animationTrigger === 'right' ? pulseAnimationClassNames : ''
        }`}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M13 17l5-5-5-5" />
          <path d="M6 17l5-5-5-5" />
        </svg>
      </ControlButton>
    </div>
  );
};
