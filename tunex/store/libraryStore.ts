import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

/**
 * The available filters for the library view.
 */
export type LibraryFilter =
  | 'playlists'
  | 'albums'
  | 'artists'
  | 'podcasts'
  | 'all';

/**
 * The available sorting options for the library view.
 */
export type LibrarySort =
  | 'recents'
  | 'alphabetical'
  | 'creator'
  | 'date';

/**
 * The view mode for the library.
 */
export type ViewMode = 'list' | 'grid';

/**
 * Represents a single row in the library.
 * This is a flexible type that can represent various kinds of library items.
 */
export interface LibraryRow {
  id: string;
  title: string;
  imageUrl: string;
  subtitle: string;
  href: string;
  kind: 'playlist' | 'album' | 'artist' | 'podcast' | 'track' | 'liked';
  ownedByMe?: boolean;
  owner?: string;
  duration?: number; // in seconds
  createdAt?: string; // ISO date string
  updatedAt?: string; // ISO date string
  pinned?: boolean;
  downloaded?: boolean;
  explicit?: boolean;
  description?: string;
}

/**
 * A snapshot of the library state, typically used for hydrating the store
 * from an external source like an API.
 */
export interface LibrarySnapshot {
  likedTrackIds: string[];
  followedArtistIds: string[];
  savedPlaylistIds: string[];
  savedAlbumIds: string[];
  likedCount: number;
  rows: LibraryRow[];
}

/**
 * The data part of the library store state.
 */
interface LibraryStateData {
  // Library Data
  rows: LibraryRow[];
  filter: LibraryFilter;
  sort: LibrarySort;
  query: string;

  // Selection
  selectedRowId: string | null;
  selectedRowIds: string[];

  // Library Collections
  likedTrackIds: string[];
  followedArtistIds: string[];
  savedPlaylistIds: string[];
  savedAlbumIds: string[];
  pinnedRowIds: string[];
  recentRowIds: string[];

  // UI State
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  viewMode: ViewMode;
  isLoading: boolean;
  error: string | null;

  // Statistics
  likedCount: number;
}

/**
 * The actions part of the library store.
 */
interface LibraryActions {
  // Basic Actions
  setFilter: (filter: LibraryFilter) => void;
  setSort: (sort: LibrarySort) => void;
  setRows: (rows: LibraryRow[]) => void;
  setQuery: (query: string) => void;
  setLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;
  setViewMode: (viewMode: ViewMode) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileNavOpen: (open: boolean) => void;

  // CRUD Actions
  addRow: (row: LibraryRow) => void;
  removeRow: (id: string) => void;
  updateRow: (id: string, data: Partial<LibraryRow>) => void;
  clearRows: () => void;

  // Selection Actions
  setSelectedRow: (id: string | null) => void;
  toggleSelectedRow: (id: string) => void;
  clearSelection: () => void;

  // Library Collection Actions
  toggleLikedTrack: (id: string) => void;
  toggleFollowArtist: (id: string) => void;
  toggleSavedPlaylist: (id: string) => void;
  toggleSavedAlbum: (id: string) => void;
  togglePinnedRow: (id: string) => void;
  addRecentRow: (id: string) => void;
  clearRecentRows: () => void;

  // Data Management
  hydrate: (snapshot: Partial<LibrarySnapshot>) => void;
  reset: () => void;
}

/**
 * The complete state of the library store, including data and actions.
 */
export type LibraryState = LibraryStateData & LibraryActions;

// -----------------------------------------------------------------------------
// Helper Functions
// -----------------------------------------------------------------------------

/**
 * Toggles an item's presence in an array.
 * If the item is present, it's removed. If not, it's added.
 * @param array The array to modify.
 * @param item The item to toggle.
 * @returns A new array with the item toggled.
 */
const toggleItem = <T>(array: T[], item: T): T[] =>
  array.includes(item)
    ? array.filter((i) => i !== item)
    : [...array, item];

// -----------------------------------------------------------------------------
// Initial State
// -----------------------------------------------------------------------------

const initialState: LibraryStateData = {
  // Library Data
  rows: [],
  filter: 'all',
  sort: 'recents',
  query: '',

  // Selection
  selectedRowId: null,
  selectedRowIds: [],

  // Library Collections
  likedTrackIds: [],
  followedArtistIds: [],
  savedPlaylistIds: [],
  savedAlbumIds: [],
  pinnedRowIds: [],
  recentRowIds: [],

  // UI State
  sidebarCollapsed: false,
  mobileNavOpen: false,
  viewMode: 'grid',
  isLoading: false,
  error: null,

  // Statistics
  likedCount: 0,
};

// -----------------------------------------------------------------------------
// Store Definition
// -----------------------------------------------------------------------------

export const useLibraryStore = create<LibraryState>()(
  devtools(
    persist(
      (set) => ({
        ...initialState,

        // Basic Actions
        setFilter: (filter) => set({ filter }),
        setSort: (sort) => set({ sort }),
        setRows: (rows) => set({ rows }),
        setQuery: (query) => set({ query }),
        setLoading: (isLoading) => set({ isLoading }),
        setError: (error) => set({ error }),
        setViewMode: (viewMode) => set({ viewMode }),
        setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
        setMobileNavOpen: (open) => set({ mobileNavOpen: open }),

        // CRUD Actions
        addRow: (row) => set((state) => ({ rows: [...state.rows, row] })),
        removeRow: (id) => set((state) => ({ rows: state.rows.filter((row) => row.id !== id) })),
        updateRow: (id, data) =>
          set((state) => ({
            rows: state.rows.map((row) => (row.id === id ? { ...row, ...data } : row)),
          })),
        clearRows: () => set({ rows: [] }),

        // Selection Actions
        setSelectedRow: (id) => set({ selectedRowId: id, selectedRowIds: id ? [id] : [] }),
        toggleSelectedRow: (id) =>
          set((state) => ({ selectedRowIds: toggleItem(state.selectedRowIds, id) })),
        clearSelection: () => set({ selectedRowId: null, selectedRowIds: [] }),

        // Library Collection Actions
        toggleLikedTrack: (id) =>
          set((state) => {
            const likedTrackIds = toggleItem(state.likedTrackIds, id);
            return {
              likedTrackIds,
              likedCount: likedTrackIds.length,
            };
          }),
        toggleFollowArtist: (id) =>
          set((state) => ({ followedArtistIds: toggleItem(state.followedArtistIds, id) })),
        toggleSavedPlaylist: (id) =>
          set((state) => ({ savedPlaylistIds: toggleItem(state.savedPlaylistIds, id) })),
        toggleSavedAlbum: (id) =>
          set((state) => ({ savedAlbumIds: toggleItem(state.savedAlbumIds, id) })),
        togglePinnedRow: (id) =>
          set((state) => ({ pinnedRowIds: toggleItem(state.pinnedRowIds, id) })),
        addRecentRow: (id) =>
          set((state) => ({
            recentRowIds: [id, ...state.recentRowIds.filter((rowId) => rowId !== id)].slice(0, 100), // Keep last 100
          })),
        clearRecentRows: () => set({ recentRowIds: [] }),

        // Data Management
        hydrate: (snapshot) => set(snapshot),
        reset: () => set(initialState),
      }),
      {
        name: 'library-storage',
        /**
         * A function that returns a subset of the state to be persisted.
         * We only want to persist user preferences, not transient state.
         */
        partialize: (state) => ({
          likedTrackIds: state.likedTrackIds,
          followedArtistIds: state.followedArtistIds,
          savedPlaylistIds: state.savedPlaylistIds,
          savedAlbumIds: state.savedAlbumIds,
          pinnedRowIds: state.pinnedRowIds,
          sidebarCollapsed: state.sidebarCollapsed,
          viewMode: state.viewMode,
        }),
      }
    ),
    { name: 'LibraryStore' }
  )
);