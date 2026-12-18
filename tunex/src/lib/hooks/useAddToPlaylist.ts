import { useState, useCallback } from 'react';

interface UseAddToPlaylistProps {
  onAdded?: () => void;
}

export function useAddToPlaylist({ onAdded }: UseAddToPlaylistProps = {}) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedSong, setSelectedSong] = useState<{ id: string; title: string } | null>(null);

  const openDialog = useCallback((songId: string, songTitle: string) => {
    setSelectedSong({ id: songId, title: songTitle });
    setIsOpen(true);
  }, []);

  const closeDialog = useCallback(() => {
    setIsOpen(false);
    setSelectedSong(null);
  }, []);

  const handleAdded = useCallback(() => {
    onAdded?.();
    closeDialog();
  }, [onAdded, closeDialog]);

  return {
    isOpen,
    selectedSong,
    openDialog,
    closeDialog,
    handleAdded,
  };
}