import React from 'react';

/**
 * Catches unexpected React render errors so users see a recovery action instead of a blank screen.
 */
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering error.',
    };
  }

  handleRecover = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((reg) => reg.unregister()));
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      }
    } catch {
      // Ignore cleanup errors and reload anyway
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen w-full items-center justify-center bg-sb-bg px-4 text-sb-text">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-card">
            <h1 className="text-lg font-extrabold text-sb-navy">SignalBridge View Recovery</h1>
            <p className="mt-2 text-sm text-sb-muted">
              A view failed to render cleanly ({this.state.errorMessage}). Clear cached UI assets and reload.
            </p>
            <button
              type="button"
              onClick={this.handleRecover}
              className="mt-5 inline-flex items-center justify-center rounded-xl bg-sb-blue px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
            >
              Reload SignalBridge
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
