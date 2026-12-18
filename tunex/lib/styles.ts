
import { cn } from "./utils";

export { cn };

export const ui = {
  // ==================================================
  // Typography
  // ==================================================

  sectionHeading:
    "mb-6 text-3xl font-black tracking-tight text-primary-text sm:text-4xl",

  sectionTitle:
    "text-2xl font-bold tracking-tight text-heading sm:text-3xl",

  sectionShowAll:
    "text-sm font-medium text-violet-300 transition-colors hover:text-violet-100",

  authLabel:
    "text-sm font-medium text-violet-200",

  rowTitle:
    "text-lg font-semibold tracking-tight text-heading sm:text-xl",

  rowSubtitle:
    "truncate text-sm text-secondary-text/70",

  playerTitle:
    "truncate text-lg font-semibold text-primary-text",

  playerArtist:
    "truncate text-sm text-secondary-text/70",

  collectionFooter:
    "px-4 pt-10 pb-16 text-sm text-secondary-text/70 sm:px-6",

  // ==================================================
  // Layout
  // ==================================================

  pagePadding:
    "px-4 py-6 md:px-6 lg:px-8",

  cardGrid:
    "grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-5",

  artistGrid:
    "grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-6",

  albumGrid:
    "grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-5",

  playlistGrid:
    "grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-5",

  // ==================================================
  // Cards
  // ==================================================

  card:
    "group rounded-2xl border border-violet-900/40 bg-gradient-to-b from-violet-950/80 to-[#0a0214] p-4 transition-all duration-300 hover:-translate-y-1 hover:border-violet-700 hover:shadow-[0_15px_40px_rgba(124,56,237,.25)]",

  cardImage:
    "aspect-square w-full rounded-xl object-cover transition duration-300 group-hover:scale-105",

  cardContent:
    "mt-4 space-y-1",

  contentCard:
    "group block rounded-2xl border border-violet-900/40 bg-violet-950/40 p-4 backdrop-blur-md transition-all hover:border-violet-700 hover:bg-violet-900/50",

  quickAccessCard:
    "group flex h-16 items-center gap-4 overflow-hidden rounded-2xl border border-violet-900/40 bg-violet-950/50 px-4 transition-all hover:border-violet-700 hover:bg-violet-900/60",

  coverPlaceholder:
    "bg-violet-950",

  coverShadow:
    "shadow-[0_18px_40px_rgba(124,56,237,.35)]",

  // ==================================================
  // Buttons
  // ==================================================

  playButton:
    "flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-r from-violet-500 to-cyan-500 text-primary-foreground shadow-lg transition-all duration-300 hover:scale-110 hover:shadow-violet-500/40 active:scale-95",

  iconButton:
    "rounded-full p-2 text-violet-200 transition hover:bg-violet-900/60 hover:text-primary-foreground",

  // ==================================================
  // Player
  // ==================================================

  progressBar:
    "h-1.5 w-full overflow-hidden rounded-full bg-violet-950",

  playerControls:
    "flex items-center justify-center gap-5",

  volumeSlider:
    "w-28 accent-violet-500",

  nowPlaylistBtn:
    "rounded-full p-2 text-violet-300 transition hover:bg-violet-900 hover:text-primary-foreground",

  heartActive:
    "fill-violet-500 text-violet-500",

  // ==================================================
  // Library
  // ==================================================

  libraryRow:
    "flex items-center gap-4 rounded-xl p-3 transition hover:bg-violet-950/40",

  filterChip:
    "rounded-full px-4 py-2 text-sm font-medium transition-all duration-300",

  filterClearBtn:
    "grid h-9 w-9 place-items-center rounded-full text-violet-300 transition hover:bg-cyan-900 hover:text-primary-foreground",

  librarySearchInput:
    "w-full rounded-full border border-violet-900 bg-violet-950/40 px-4 py-2 text-sm text-primary-text placeholder:text-violet-300/60 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/40",

  // ==================================================
  // Track List
  // ==================================================

  trackRow:
    "group grid grid-cols-[16px_4fr_2fr_minmax(120px,1fr)_60px] items-center gap-4 rounded-xl px-4 py-3 transition hover:bg-violet-950/40",

  trackMetaLink:
    "text-sm text-violet-200/70 transition hover:text-violet-300",

  emptyState:
    "flex flex-col items-center justify-center py-20 text-center text-violet-300/60",
} as const;

/**
 * Filter Chip Styles
 */
export function filterChipClass(active: boolean): string {
  return cn(
    ui.filterChip,
    active
      ? "bg-gradient-to-r from-violet-500 to-cyan-500 text-primary-foreground shadow-lg shadow-violet-500/30"
      : "bg-violet-950/60 text-violet-200 hover:bg-violet-900 hover:text-primary-foreground"
  );
}

/**
 * Rounded shape for cover images based on entity type
 * 
 */

export function coverShapedClass(shape: 'square' | 'rounded' | 'circle'): string {
    if(shape === 'square') {
        return 'aspect-square'
    }
    if(shape === 'rounded') {
        return 'rounded-xl'
    }
    if(shape === 'circle') {
        return 'rounded-full'
    }
    return 'rounded-xl';
}

/**
 * Inline Gradient Background Styles
 */

export function collectionGradientClass(accent: string): string {
  return `bg-gradient-to-r from-${accent} to-cyan-500 text-primary-foreground shadow-lg shadow-violet-500/30`;
}

/**
 * Merge a ui. bundle with extra conditional classes
 */
export function uiClass(
  base: string,
  ...extras: (string | false | null | undefined)[]
) {
  return cn(base, ...extras);
}

