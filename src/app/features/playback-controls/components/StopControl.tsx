import { ControlButton } from '@/features/playback-controls/components/ControlButton';

export interface StopButtonProps {
  onClick: VoidFunction;
  disabled: boolean;
}

export const StopControl = ({ disabled, onClick }: StopButtonProps) => {
  return (
    <ControlButton onClick={onClick} disabled={disabled} aria-label="Stop">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <rect x="6" y="6" width="12" height="12" rx="1" />
      </svg>
    </ControlButton>
  );
};
