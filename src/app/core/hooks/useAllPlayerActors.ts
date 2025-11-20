import type { AppContext } from '@/core/types';
import { useAppMachineSelector } from '@/core/hooks/useAppMachineSelector';

/**
 * Hook to access all player actors.
 */
export function useAllPlayerActors(): AppContext['players'] {
  return useAppMachineSelector((state) => state.context.players);
}
