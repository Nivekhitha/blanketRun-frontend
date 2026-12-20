import { AuthGate } from './AuthGate';
import { DispatchWorkspace } from './components/DispatchWorkspace';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { ToastProvider } from './components/ui/Toast';

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthGate>
          {({ user, signOut }) => (
            <DispatchWorkspace user={user} onSignOut={signOut} />
          )}
        </AuthGate>
      </ToastProvider>
    </ErrorBoundary>
  );
}
