import { Component, ErrorInfo, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred while starting Nebula Drift.',
    };
  }

  public componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Error is surfaced cleanly in the fallback UI instead of leaving a blank screen.
  }

  public render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen w-full items-center justify-center bg-[#050814] p-6 text-[#EEF4FF]">
          <section
            role="alert"
            className="w-full max-w-md rounded-2xl border border-amber-300/25 bg-[#081024]/95 p-6 text-center shadow-[0_24px_64px_rgba(2,6,18,0.8)]"
          >
            <h1 className="font-display text-xl font-semibold text-[#F2F7FF]">
              Unable to Launch Nebula Drift
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#A4B6D3]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex min-h-[42px] items-center justify-center rounded-xl bg-sky-400 px-5 py-2 text-sm font-semibold text-[#041022] transition-colors hover:bg-sky-300 cursor-pointer"
            >
              Reload Page
            </button>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  );
}
