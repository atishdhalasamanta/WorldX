"use client";

import { Music2, Users, Disc, Film, ListMusic, User, Image as ImageIcon, Sparkles } from 'lucide-react';
import type { FallbackType } from '@/types/image';
import { cn } from '@/lib/utils';

interface ImageFallbackProps {
  type: FallbackType;
  className?: string;
}

const fallbackIcons: Record<FallbackType, React.ReactNode> = {
  song: <Music2 className="w-12 h-12" />,
  artist: <Users className="w-12 h-12" />,
  album: <Disc className="w-12 h-12" />,
  movie: <Film className="w-12 h-12" />,
  playlist: <ListMusic className="w-12 h-12" />,
  avatar: <User className="w-12 h-12" />,
  banner: <Sparkles className="w-12 h-12" />,
  generic: <ImageIcon className="w-12 h-12" />,
};

const fallbackGradients: Record<FallbackType, string> = {
  song: 'from-[#1a0a2e] to-[#0f051a]',
  artist: 'from-[#0f0a1a] to-[#1a0d28]',
  album: 'from-[#0a1a1a] to-[#051010]',
  movie: 'from-[#1a0a1a] to-[#0f0510]',
  playlist: 'from-[#0a1a0f] to-[#051a0a]',
  avatar: 'from-[#1a0a1a] to-[#0f0510]',
  banner: 'from-[#1a0f0a] to-[#0f0505]',
  generic: 'from-[#0f0f1a] to-[#111A32]',
};

export function ImageFallback({ type, className }: ImageFallbackProps) {
  return (
    <div className={cn(
      'w-full h-full flex items-center justify-center bg-gradient-to-br',
      fallbackGradients[type],
      className
    )}>
      <div className="text-[#6366F1]/30">
        {fallbackIcons[type]}
      </div>
    </div>
  );
}
