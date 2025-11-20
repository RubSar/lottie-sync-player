import { getVersionsForPlayer } from '@/app/features/player/utils/playerVersions';
import { Select } from '@/app/ui/Select';

interface VersionDropdownProps {
  selectedPlayer: string;
  selectedVersion: string;
  onSelectVersion: (version: string) => void;
}

export const VersionDropdown = ({
  selectedPlayer,
  selectedVersion,
  onSelectVersion,
}: VersionDropdownProps) => {
  const versions = getVersionsForPlayer(selectedPlayer);

  const options = versions.map((version) => ({
    value: version,
    label: version,
  }));

  return (
    <Select
      value={selectedVersion}
      onChange={onSelectVersion}
      options={options}
      disabled={versions.length === 0}
      emptyMessage="No versions available"
      id="version-select"
      ariaLabel="Version Select"
    />
  );
};
