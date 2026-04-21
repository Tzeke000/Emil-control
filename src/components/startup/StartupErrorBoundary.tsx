import { Component, ErrorInfo, ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class StartupErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    errorMessage: "",
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || "Unknown render error",
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("[startup] error boundary caught render error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-950 p-6 text-slate-100">
          <div className="w-full max-w-2xl rounded-xl border border-red-900/60 bg-slate-900 p-6">
            <h1 className="text-xl font-semibold text-red-300">Startup Error</h1>
            <p className="mt-2 text-sm text-slate-300">
              Emil Mission Control failed during render initialization.
            </p>
            <pre className="mt-4 overflow-auto rounded-md border border-slate-800 bg-slate-950 p-3 text-xs text-red-200">
              {this.state.errorMessage}
            </pre>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
