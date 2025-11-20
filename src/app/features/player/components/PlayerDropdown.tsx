import { SUPPORTED_PLAYERS } from '@/core/config/player';
import { Select } from '@/ui/Select';

interface PlayerDropdownProps {
  selectedPlayer: string;
  onSelectPlayer: (player: string) => void;
}
const options = SUPPORTED_PLAYERS.map((player) => ({
  value: player.name,
  label: player.name,
  disabled: player.disabled,
  title: player.disabled ? 'Coming soon' : undefined,
}));

export const PlayerDropdown = ({
  selectedPlayer,
  onSelectPlayer,
}: PlayerDropdownProps) => {
  return (
    <Select
      value={selectedPlayer}
      onChange={onSelectPlayer}
      options={options}
      name="player-select"
      ariaLabel="Player Select"
      className="px-2 py-2"
    />
  );
};
