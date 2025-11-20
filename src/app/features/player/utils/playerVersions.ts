import { SUPPORTED_VERSIONS } from '@/core/config/player';

export const getVersionsForPlayer = (player: string): string[] => {
  return SUPPORTED_VERSIONS[player] || [];
};

export const getDefaultVersion = (player: string): string => {
  const versions = getVersionsForPlayer(player);
  return versions[0] || '';
};
