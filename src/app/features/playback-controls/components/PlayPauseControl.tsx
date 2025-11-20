import clsx from 'clsx';
import { Button } from '@/ui/Button';

export interface PlayPauseControlProps {
  onPause: VoidFunction;
  onPlay: VoidFunction;
  isPlaying: boolean;
  disabled: boolean;
}

export const PlayPauseControl = ({
  onPause,
  onPlay,
  isPlaying,
  disabled,
}: PlayPauseControlProps) => {
  return (
    <Button
      onClick={() => (isPlaying ? onPause() : onPlay())}
      disabled={disabled}
      className={clsx('w-10 h-10 transition-colors focus:outline-none', {
        'opacity-50 cursor-not-allowed': disabled,
        'hover:opacity-80': !disabled,
      })}
      aria-label={isPlaying ? 'Pause' : 'Play'}
    >
      {isPlaying ? (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="#1f2937">
          <rect x="6" y="4" width="4" height="16" rx="1" />
          <rect x="14" y="4" width="4" height="16" rx="1" />
        </svg>
      ) : (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="#1f2937">
          <path d="M8 5v14l11-7z" />
        </svg>
      )}
    </Button>
  );
};
