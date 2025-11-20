import clsx from 'clsx';

import { ControlButton } from '@/features/playback-controls/components/ControlButton';

export interface LoopControlProps {
  onChange: (loop: boolean) => void;
  isLooping: boolean;
  disabled: boolean;
}

export const LoopControl = ({
  onChange,
  isLooping,
  disabled,
}: LoopControlProps) => {
  return (
    <ControlButton
      onClick={() => onChange(!isLooping)}
      disabled={disabled}
      className={clsx({
        'bg-teal-500 text-white hover:bg-teal-600': isLooping && !disabled,
      })}
      aria-label={isLooping ? 'Disable loop' : 'Enable loop'}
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
        <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
        <path d="M21 3v5h-5" />
        <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
        <path d="M3 21v-5h5" />
      </svg>
    </ControlButton>
  );
};
