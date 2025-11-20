import type { ActorRefFrom } from 'xstate';
import { useAppMachineSelector } from '@/core/hooks/useAppMachineSelector';

/**
 * Hook to access a specific player actor by slot ID.
 */
export function usePlayerActor(
  playerId: string,
):
  | ActorRefFrom<
      typeof import('@/app/core/machines/playerMachine').createPlayerMachine
    >
  | undefined {
  return useAppMachineSelector((state) => state.context.players[playerId]);
}
