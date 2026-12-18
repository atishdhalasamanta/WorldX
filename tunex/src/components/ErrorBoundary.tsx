"use client";

import { Component, ReactNode, ErrorInfo } from "react";
import { RefreshCw } from "lucide-react";
import { Logo } from "@/components/shared/Logo";
import { Button } from "@/components/ui/button";

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("[ErrorBoundary] Caught error:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="flex min-h-[220px] items-center justify-center rounded-2xl border border-violet-500/25 bg-[#111A32]/90 backdrop-blur-xl p-8 text-center shadow-xl">
          <div className="flex flex-col items-center gap-4 max-w-md">
            <div className="grid size-16 place-items-center rounded-2xl bg-[#111A32] border border-rose-500/30 text-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.25)] p-2">
              <Logo variant="icon" size={40} glow alt="TuneX Logo" />
            </div>
            <h2 className="text-xl font-bold text-slate-100">Something went wrong</h2>
            <p className="text-xs text-violet-200/70 leading-relaxed">
              {this.state.error?.message || "An unexpected error occurred while rendering this view."}
            </p>
            <Button
              onClick={this.handleReset}
              className="gap-2 border border-violet-500/30 bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-600 text-white font-semibold text-xs rounded-xl shadow-[0_0_15px_rgba(139,92,246,0.35)] hover:brightness-110"
            >
              <RefreshCw className="size-3.5" />
              <span>Try again</span>
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
