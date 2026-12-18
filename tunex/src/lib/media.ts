"use client";

export function isAbortError(err: unknown): boolean {
  return (
    !!err &&
    typeof err === "object" &&
    (err as { name?: string }).name === "AbortError"
  );
}

export function safePlay(el: HTMLMediaElement | null | undefined): Promise<void> {
  if (!el) return Promise.resolve();
  return el.play().catch((err: unknown) => {
    if (isAbortError(err)) return;
    throw err;
  });
}
