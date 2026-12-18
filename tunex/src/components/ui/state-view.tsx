"use client";

import * as React from "react";
import { LoadingState, type LoadingStateProps } from "./loading-state";
import { EmptyState } from "./empty-state";
import { ErrorState, type ErrorStateProps } from "./error-state";
import { SuccessState } from "./success-state";

export type ViewState = "loading" | "empty" | "error" | "success" | "content";

export interface StateViewProps {
  state: ViewState;
  loading?: LoadingStateProps;
  empty?: {
    icon?: React.ComponentType<{ className?: string }>;
    title?: string;
    description?: string;
    action?: React.ReactNode;
  };
  error?: ErrorStateProps;
  success?: {
    title?: string;
    description?: string;
    action?: React.ReactNode;
  };
  children: React.ReactNode;
  className?: string;
}

export function StateView({
  state,
  loading,
  empty,
  error,
  success,
  children,
  className,
}: StateViewProps) {
  if (state === "loading") {
    return <LoadingState className={className} {...loading} />;
  }

  if (state === "error") {
    return (
      <ErrorState
        className={className}
        title={error?.title || "Unable to load content"}
        description={error?.description}
        onRetry={error?.onRetry}
        {...error}
      />
    );
  }

  if (state === "empty") {
    return (
      <EmptyState
        className={className}
        title={empty?.title || "No items found"}
        description={empty?.description}
        action={empty?.action}
      />
    );
  }

  if (state === "success") {
    return (
      <SuccessState
        className={className}
        title={success?.title || "Completed successfully"}
        description={success?.description}
        action={success?.action}
      />
    );
  }

  return <>{children}</>;
}
