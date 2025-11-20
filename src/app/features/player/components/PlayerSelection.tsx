import { PlayerDropdown } from '@/features/player/components/PlayerDropdown';
import { Button } from '@/ui/Button';

interface PlayerSelectionProps {
  /** Callback when player selection changes */
  onSelectPlayer: (player: string) => void;
  /** Callback when remove button is clicked */
  onRemove: VoidFunction;
  /** Currently selected player name */
  selectedPlayer: string;
}

/**
 * PlayerSelection Component
 *
 * Displays the player dropdown selector and remove button.
 * Used in PlayerSlot to allow users to select the player engine and remove files.
 */
export const PlayerSelection = ({
  selectedPlayer,
  onSelectPlayer,
  onRemove,
}: PlayerSelectionProps) => {
  return (
    <div className="flex items-center gap-2 justify-between">
      <PlayerDropdown
        selectedPlayer={selectedPlayer}
        onSelectPlayer={onSelectPlayer}
      />
      <Button
        onClick={onRemove}
        className="w-8 h-8 text-gray-500 hover:text-gray-700"
        title="Remove animation"
        aria-label="Remove animation"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </Button>
    </div>
  );
};
