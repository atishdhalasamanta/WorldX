export const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/80 active:scale-95 disabled:pointer-events-none disabled:opacity-50";
export const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-secondary px-4 py-2 text-sm font-semibold text-secondary-foreground transition-all hover:bg-secondary/80 active:scale-95 disabled:pointer-events-none disabled:opacity-50";
export const ghostButton =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-primary-text transition-all hover:bg-white/5 active:scale-95 disabled:pointer-events-none disabled:opacity-50";
export const destructiveButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-destructive/10 px-4 py-2 text-sm font-semibold text-destructive transition-all hover:bg-destructive/20 active:scale-95 disabled:pointer-events-none disabled:opacity-50";
export const iconButton =
  "inline-flex size-9 items-center justify-center rounded-xl text-primary-text transition-all hover:bg-white/5 hover:text-primary active:scale-95 disabled:pointer-events-none disabled:opacity-50";
export const playerButton =
  "inline-flex size-12 items-center justify-center rounded-full text-primary-text transition-all hover:bg-violet-500/15 hover:scale-105 active:scale-95 disabled:pointer-events-none disabled:opacity-50";
export const uploadButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-violet-500/30 bg-violet-500/5 px-4 py-3 text-sm font-medium text-violet-200/90 transition-all hover:border-violet-400/50 hover:bg-violet-500/10 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";
export const downloadButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500/20 to-violet-500/20 px-4 py-2 text-sm font-semibold text-cyan-300 transition-all hover:from-cyan-500/30 hover:to-violet-500/30 active:scale-95 disabled:pointer-events-none disabled:opacity-50";

export const card =
  "rounded-2xl border border-violet-500/15 bg-violet-950/50 p-4 backdrop-blur-2xl";
export const cardHover =
  "rounded-2xl border border-violet-500/15 bg-violet-950/50 p-4 backdrop-blur-2xl transition-all hover:border-violet-500/30 hover:bg-violet-500/10";

export const badge =
  "inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-transparent bg-primary/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary transition-all";
export const badgeDestructive =
  "inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-transparent bg-destructive/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-destructive transition-all";

export const input =
  "flex h-9 w-full rounded-xl border border-violet-500/20 bg-black/40 px-3 py-2 text-sm text-primary-text placeholder:text-muted-foreground/50 backdrop-blur-xl transition-all focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50";
export const select =
  "flex h-9 w-full items-center justify-between rounded-xl border border-violet-500/20 bg-black/40 px-3 py-2 text-sm text-primary-text backdrop-blur-xl transition-all focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50";
export const textarea =
  "flex min-h-20 w-full rounded-xl border border-violet-500/20 bg-black/40 px-3 py-2 text-sm text-primary-text placeholder:text-muted-foreground/50 backdrop-blur-xl transition-all focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50";

export const tabs =
  "group/tabs flex gap-2 data-horizontal:flex-col";
export const tabTrigger =
  "relative inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-transparent px-3 py-1.5 text-sm font-medium whitespace-nowrap text-foreground/60 transition-all hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 data-active:bg-violet-500/10 data-active:text-violet-200 data-active:shadow-[0_0_18px_rgba(139,92,246,0.15)] after:absolute after:bg-violet-400 after:opacity-0 after:transition-opacity group-horizontal/tabs:after:inset-x-0 group-horizontal/tabs:after:bottom-[-5px] group-horizontal/tabs:after:h-0.5 data-active:after:opacity-100";
export const tabContent = "flex-1 text-sm outline-none";

export const slider =
  "relative flex w-full touch-none select-none items-center";
export const tooltip =
  "z-50 overflow-hidden rounded-xl border border-violet-500/20 bg-[#17152e]/95 px-3 py-1.5 text-xs font-medium text-primary-text shadow-xl backdrop-blur-2xl";

export const dialog =
  "fixed inset-0 z-50 flex items-center justify-center";
export const sheet =
  "fixed inset-y-0 right-0 z-50 w-full max-w-md border-l border-violet-500/20 bg-[#111A32]/95 shadow-2xl backdrop-blur-3xl";
export const drawer =
  "fixed inset-x-0 bottom-0 z-50 w-full max-w-[420px] rounded-t-[28px] border-t border-violet-500/20 bg-[#111A32]/95 shadow-2xl backdrop-blur-3xl";

export const sonner =
  "toast group-[.toaster]:bg-[#111A32]/95 group-[.toaster]:text-primary-text group-[.toaster]:border-violet-500/20 group-[.toaster]:shadow-xl group-[.toaster]:backdrop-blur-2xl";

export const skeleton =
  "h-4 w-full rounded-lg bg-violet-500/10 animate-pulse";
export const avatar =
  "relative flex size-9 shrink-0 overflow-hidden rounded-full border border-violet-500/20 bg-black/40";

export const alert =
  "flex items-start gap-3 rounded-xl border border-violet-500/15 bg-violet-500/5 p-4 text-sm text-primary-text";
export const alertDialog =
  "fixed inset-0 z-50 flex items-center justify-center";

export const separator =
  "shrink-0 bg-violet-500/15";
export const toggle =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-violet-500/20 bg-black/40 px-3 py-1.5 text-xs font-medium text-violet-200/90 transition-all hover:bg-violet-500/10 hover:text-tx-hover data-active:bg-violet-500/20 data-active:text-violet-300 data-active:shadow-[0_0_18px_rgba(139,92,246,0.15)] disabled:pointer-events-none disabled:opacity-50";
export const toggleGroup =
  "inline-flex items-center gap-1 rounded-xl border border-violet-500/20 bg-black/40 p-1 backdrop-blur-xl";

export const toggleSwitch =
  "peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-violet-500/20 bg-violet-500/15 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 data-checked:bg-violet-500 data-checked:border-violet-400";
export const checkbox =
  "h-4 w-4 shrink-0 rounded-md border border-violet-500/30 bg-black/40 text-violet-400 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 data-checked:bg-violet-500 data-checked:border-violet-400";
export const radioGroup =
  "grid gap-2";

export const collapsible =
  "w-full overflow-hidden rounded-xl border border-violet-500/15 bg-violet-950/50 backdrop-blur-2xl";
export const accordion =
  "w-full rounded-xl border border-violet-500/15 bg-violet-950/50 backdrop-blur-2xl";

export const sidebar =
  "flex h-full w-full flex-col border-r border-violet-500/20 bg-[#111A32]/95 backdrop-blur-3xl";
export const table =
  "w-full caption-bottom text-sm";
export const form =
  "space-y-4";
export const pagination =
  "flex items-center gap-1";
