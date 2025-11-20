import { useSelector } from '@xstate/react';
import { type AppMachineState } from '@/core/providers/AppMachineProvider';
import { useAppMachine } from '@/core/hooks/useAppMachine';

/**
 * Hook to select a specific value from the app machine state.
 * This is reactive and will re-render the component when the selected value changes.
 */
export function useAppMachineSelector<T>(
  selector: (state: AppMachineState) => T,
): T {
  const { service } = useAppMachine();
  return useSelector(service, selector);
}
