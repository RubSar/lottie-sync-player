import { createContext, type ReactNode } from 'react';
import { useActorRef, useSelector } from '@xstate/react';
import type { ActorRefFrom } from 'xstate';
import { appMachine } from '@/core/machines/appMachine';

/**
 * Type for the app machine service (interpreter).
 * This provides type-safe access to the machine's methods and state.
 */
export type AppMachineService = ActorRefFrom<typeof appMachine>;

/**
 * Type for the app machine state snapshot.
 */
export type AppMachineState = ReturnType<AppMachineService['getSnapshot']>;

/**
 * Context value type for the AppMachineProvider.
 * Provides access to the machine service, send function, and current state.
 */
export interface AppMachineContextValue {
  /** The app machine service (interpreter) - use this to access actor refs, subscribe, etc. */
  service: AppMachineService;
  /** Function to send events to the app machine */
  send: AppMachineService['send'];
  /** Current state snapshot - use useSelector for reactive updates instead */
  state: AppMachineState;
}

/**
 * React Context for the app machine.
 * Provides access to the machine service, send function, and state.
 */
export const AppMachineContext = createContext<AppMachineContextValue | null>(
  null,
);

/**
 * Props for the AppMachineProvider component.
 */
interface AppMachineProviderProps {
  children: ReactNode;
}

/**
 * AppMachineProvider - Provides the app machine context to the React component tree.
 */
export function AppMachineProvider({ children }: AppMachineProviderProps) {
  // Create the machine service using useInterpret
  // This manages the machine lifecycle and provides reactive state updates
  const service = useActorRef(appMachine);

  // Get the current state snapshot
  // Note: For reactive updates in components, prefer using useSelector hook
  const state = useSelector(service, (state) => state);

  const value: AppMachineContextValue = {
    service,
    send: service.send.bind(service),
    state,
  };

  return (
    <AppMachineContext.Provider value={value}>
      {children}
    </AppMachineContext.Provider>
  );
}
