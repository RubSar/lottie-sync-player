import {
  AppMachineContext,
  type AppMachineContextValue,
} from '@/core/providers/AppMachineProvider';
import { useContext } from 'react';

/**
 * Hook to access the app machine context.
 */
export function useAppMachine(): AppMachineContextValue {
  const context = useContext(AppMachineContext);

  if (!context) {
    throw new Error('useAppMachine must be used within an AppMachineProvider');
  }

  return context;
}
