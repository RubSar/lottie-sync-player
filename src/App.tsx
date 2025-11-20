import { AppMachineProvider } from '@/app/core/providers/AppMachineProvider';
import { MultiPlayerView } from '@/app/features/player/components/MultiPlayerView';

function AppContent() {
  return (
    <div className="h-screen flex flex-col">
      <MultiPlayerView />
    </div>
  );
}

/**
 * Main App Component
 * Wraps the app with AppMachineProvider
 */
function App() {
  return (
    <AppMachineProvider>
      <AppContent />
    </AppMachineProvider>
  );
}

export default App;
