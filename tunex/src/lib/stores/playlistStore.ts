import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import type { Playlist, PlaylistSong } from '@/types';

export interface PlaylistStateData {
  playlists: Playlist[];
  currentPlaylist: Playlist | null;
  currentPlaylistSongs: PlaylistSong[];
  isLoading: boolean;
  error: string | null;
  playlistsExpanded: boolean;
}

export interface PlaylistActions {
  // Playlist CRUD
  setPlaylists: (playlists: Playlist[]) => void;
  addPlaylist: (playlist: Playlist) => void;
  updatePlaylist: (id: string, data: Partial<Playlist>) => void;
  removePlaylist: (id: string) => void;
  setCurrentPlaylist: (playlist: Playlist | null) => void;
  
  // Playlist Songs
  setPlaylistSongs: (songs: PlaylistSong[]) => void;
  addSongToPlaylist: (playlistId: string, song: PlaylistSong) => void;
  removeSongFromPlaylist: (playlistId: string, songId: string) => void;
  updateSongPosition: (playlistId: string, songId: string, newPosition: number) => void;
  
  // UI State
  setPlaylistsExpanded: (expanded: boolean) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  
  // Utilities
  fetchUserPlaylists: (userId: string) => Promise<void>;
  fetchPlaylistSongs: (playlistId: string) => Promise<void>;
  createPlaylist: (playlist: Omit<Playlist, 'id' | 'created_at' | 'updated_at'>) => Promise<Playlist | null>;
  deletePlaylist: (playlistId: string) => Promise<void>;
  addSong: (playlistId: string, songId: string, position?: number) => Promise<void>;
  removeSong: (playlistId: string, songId: string) => Promise<void>;
  
  // Reset
  reset: () => void;
}

export type PlaylistState = PlaylistStateData & PlaylistActions;

// -----------------------------------------------------------------------------
// Initial State
// -----------------------------------------------------------------------------

const initialState: PlaylistStateData = {
  playlists: [],
  currentPlaylist: null,
  currentPlaylistSongs: [],
  isLoading: false,
  error: null,
  playlistsExpanded: true,
};

// -----------------------------------------------------------------------------
// Store Definition
// -----------------------------------------------------------------------------

export const usePlaylistStore = create<PlaylistState>()(
  devtools(
    persist(
      (set) => ({
        ...initialState,

        // Playlist CRUD
        setPlaylists: (playlists) => set({ playlists }),
        
        addPlaylist: (playlist) => set((state) => ({
          playlists: [playlist, ...state.playlists]
        })),
        
        updatePlaylist: (id, data) => set((state) => ({
          playlists: state.playlists.map(p => 
            p.id === id ? { ...p, ...data, updated_at: new Date().toISOString() } : p
          ),
          currentPlaylist: state.currentPlaylist?.id === id 
            ? { ...state.currentPlaylist, ...data, updated_at: new Date().toISOString() }
            : state.currentPlaylist
        })),
        
        removePlaylist: (id) => set((state) => ({
          playlists: state.playlists.filter(p => p.id !== id),
          currentPlaylist: state.currentPlaylist?.id === id ? null : state.currentPlaylist,
          currentPlaylistSongs: state.currentPlaylist?.id === id ? [] : state.currentPlaylistSongs
        })),
        
        setCurrentPlaylist: (playlist) => set({ currentPlaylist: playlist }),

        // Playlist Songs
        setPlaylistSongs: (songs) => set({ currentPlaylistSongs: songs }),
        
        addSongToPlaylist: (playlistId, song) => set((state) => {
          if (state.currentPlaylist?.id === playlistId) {
            return {
              currentPlaylistSongs: [...state.currentPlaylistSongs, song].sort((a, b) => a.position - b.position)
            };
          }
          return state;
        }),
        
        removeSongFromPlaylist: (playlistId, songId) => set((state) => {
          if (state.currentPlaylist?.id === playlistId) {
            return {
              currentPlaylistSongs: state.currentPlaylistSongs.filter(s => s.song_id !== songId)
            };
          }
          return state;
        }),
        
        updateSongPosition: (playlistId, songId, newPosition) => set((state) => {
          if (state.currentPlaylist?.id === playlistId) {
            return {
              currentPlaylistSongs: state.currentPlaylistSongs.map(s =>
                s.song_id === songId ? { ...s, position: newPosition } : s
              ).sort((a, b) => a.position - b.position)
            };
          }
          return state;
        }),

        // UI State
        setPlaylistsExpanded: (expanded) => set({ playlistsExpanded: expanded }),
        setLoading: (loading) => set({ isLoading: loading }),
        setError: (error) => set({ error }),

        // Utilities (to be implemented with API calls)
        fetchUserPlaylists: async () => {
          set({ isLoading: true, error: null });
          try {
            const response = await fetch(`/api/playlists`);
            if (!response.ok) throw new Error('Failed to fetch playlists');
            const data = await response.json();
            const list = data.data?.userPlaylists || data.userPlaylists || [];
            set({ playlists: list, isLoading: false });
          } catch (error) {
            set({
              error: error instanceof Error ? error.message : 'Failed to fetch playlists',
              isLoading: false
            });
          }
        },

        fetchPlaylistSongs: async (playlistId) => {
          set({ isLoading: true, error: null });
          try {
            const response = await fetch(`/api/playlists/${playlistId}/songs`);
            if (!response.ok) throw new Error('Failed to fetch playlist songs');
            const data = await response.json();
            set({ currentPlaylistSongs: data.data || [], isLoading: false });
          } catch (error) {
            set({ 
              error: error instanceof Error ? error.message : 'Failed to fetch playlist songs',
              isLoading: false 
            });
          }
        },

        createPlaylist: async (playlist) => {
          set({ isLoading: true, error: null });
          try {
            const formData = new FormData();
            formData.append('title', playlist.title);
            if (playlist.description) formData.append('description', playlist.description);
            formData.append('visibility', playlist.visibility);
            
            const response = await fetch('/api/playlists', {
              method: 'POST',
              body: formData,
              credentials: 'include',
            });
            if (!response.ok) throw new Error('Failed to create playlist');
            const data = await response.json();
            const newPlaylist = data.data;
            set((state) => ({
              playlists: [newPlaylist, ...state.playlists],
              isLoading: false
            }));
            return newPlaylist;
          } catch (error) {
            set({ 
              error: error instanceof Error ? error.message : 'Failed to create playlist',
              isLoading: false 
            });
            return null;
          }
        },

        deletePlaylist: async (playlistId) => {
          set({ isLoading: true, error: null });
          try {
            const response = await fetch(`/api/playlists/${playlistId}`, {
              method: 'DELETE'
            });
            if (!response.ok) throw new Error('Failed to delete playlist');
            set((state) => ({
              playlists: state.playlists.filter(p => p.id !== playlistId),
              currentPlaylist: state.currentPlaylist?.id === playlistId ? null : state.currentPlaylist,
              currentPlaylistSongs: state.currentPlaylist?.id === playlistId ? [] : state.currentPlaylistSongs,
              isLoading: false
            }));
          } catch (error) {
            set({ 
              error: error instanceof Error ? error.message : 'Failed to delete playlist',
              isLoading: false 
            });
          }
        },

        addSong: async (playlistId, songId, position) => {
          try {
            const response = await fetch(`/api/playlists/${playlistId}/songs`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ song_id: songId, position })
            });
            if (!response.ok) throw new Error('Failed to add song to playlist');
            const data = await response.json();
            const playlistSong = data.data?.playlistSong || data.data;
            if (playlistSong) {
              set((state) => {
                if (state.currentPlaylist?.id === playlistId) {
                  return {
                    currentPlaylistSongs: [...state.currentPlaylistSongs, playlistSong].sort((a, b) => a.position - b.position)
                  };
                }
                return state;
              });
            }
          } catch (error) {
            set({ 
              error: error instanceof Error ? error.message : 'Failed to add song to playlist'
            });
          }
        },

        removeSong: async (playlistId, songId) => {
          try {
            const response = await fetch(`/api/playlists/${playlistId}/songs`, {
              method: 'DELETE',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ song_id: songId })
            });
            if (!response.ok) throw new Error('Failed to remove song from playlist');
            set((state) => {
              if (state.currentPlaylist?.id === playlistId) {
                return {
                  currentPlaylistSongs: state.currentPlaylistSongs.filter(s => s.song_id !== songId)
                };
              }
              return state;
            });
          } catch (error) {
            set({ 
              error: error instanceof Error ? error.message : 'Failed to remove song from playlist'
            });
          }
        },

        // Reset
        reset: () => set(initialState),
      }),
      {
        name: 'playlist-storage',
        partialize: (state) => ({
          playlistsExpanded: state.playlistsExpanded,
        }),
      }
    ),
    { name: 'PlaylistStore' }
  )
);