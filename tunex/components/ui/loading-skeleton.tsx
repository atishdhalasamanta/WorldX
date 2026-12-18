
export function MusicCardSkeleton() {
  return (
    <div className="group">
      <div className="relative aspect-square rounded-2xl overflow-hidden bg-[#0f021a]/50 mb-3">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0f021a]/80 to-violet-950/80 animate-pulse" />
        <div className="absolute bottom-3 left-3 right-3 space-y-2">
          <div className="h-3 bg-[#0f021a]/50 rounded animate-pulse" />
          <div className="h-2 bg-[#0f021a]/30 rounded animate-pulse w-2/3" />
        </div>
      </div>
      <div className="h-4 bg-[#0f021a]/50 rounded animate-pulse mb-1.5 w-3/4" />
      <div className="h-3 bg-[#0f021a]/30 rounded animate-pulse w-1/2" />
    </div>
  );
}

export function VideoCardSkeleton() {
  return (
    <div className="group">
      <div className="relative aspect-video rounded-2xl overflow-hidden bg-[#0f021a]/50 mb-3">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0f021a]/80 to-violet-950/80 animate-pulse" />
        <div className="absolute bottom-3 left-3 right-3 space-y-2">
          <div className="h-3 bg-[#0f021a]/50 rounded animate-pulse" />
          <div className="h-2 bg-[#0f021a]/30 rounded animate-pulse w-2/3" />
        </div>
      </div>
      <div className="h-4 bg-[#0f021a]/50 rounded animate-pulse mb-1.5 w-3/4" />
      <div className="h-3 bg-[#0f021a]/30 rounded animate-pulse w-1/2" />
    </div>
  );
}

export function ArtistCardSkeleton() {
  return (
    <div className="group">
      <div className="relative aspect-square rounded-2xl overflow-hidden bg-[#0f021a]/50 mb-3">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0f021a]/80 to-violet-950/80 animate-pulse" />
      </div>
      <div className="h-4 bg-[#0f021a]/50 rounded animate-pulse mb-1.5 w-3/4" />
      <div className="h-3 bg-[#0f021a]/30 rounded animate-pulse w-1/2" />
    </div>
  );
}

export function AlbumCardSkeleton() {
  return (
    <div className="group">
      <div className="relative aspect-square rounded-2xl overflow-hidden bg-[#0f021a]/50 mb-3">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0f021a]/80 to-violet-950/80 animate-pulse" />
      </div>
      <div className="h-4 bg-[#0f021a]/50 rounded animate-pulse mb-1.5 w-3/4" />
      <div className="h-3 bg-[#0f021a]/30 rounded animate-pulse w-1/2" />
    </div>
  );
}

export function MovieCardSkeleton() {
  return (
    <div className="group">
      <div className="relative aspect-[2/3] rounded-2xl overflow-hidden bg-[#0f021a]/50 mb-3">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0f021a]/80 to-violet-950/80 animate-pulse" />
        <div className="absolute bottom-3 left-3 right-3 space-y-2">
          <div className="h-3 bg-[#0f021a]/50 rounded animate-pulse" />
          <div className="h-2 bg-[#0f021a]/30 rounded animate-pulse w-2/3" />
        </div>
      </div>
      <div className="h-4 bg-[#0f021a]/50 rounded animate-pulse mb-1.5 w-3/4" />
      <div className="h-3 bg-[#0f021a]/30 rounded animate-pulse w-1/2" />
    </div>
  );
}

export function PlaylistCardSkeleton() {
  return (
    <div className="group">
      <div className="relative aspect-square rounded-2xl overflow-hidden bg-[#0f021a]/50 mb-3">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0f021a]/80 to-violet-950/80 animate-pulse" />
      </div>
      <div className="h-4 bg-[#0f021a]/50 rounded animate-pulse mb-1.5 w-3/4" />
      <div className="h-3 bg-[#0f021a]/30 rounded animate-pulse w-1/2" />
    </div>
  );
}

export function FusionCardSkeleton() {
  return (
    <div className="group">
      <div className="relative aspect-square rounded-2xl overflow-hidden bg-[#0f021a]/50 mb-3">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0f021a]/80 to-violet-950/80 animate-pulse" />
        <div className="absolute bottom-3 left-3 right-3 space-y-2">
          <div className="h-3 bg-[#0f021a]/50 rounded animate-pulse" />
          <div className="h-2 bg-[#0f021a]/30 rounded animate-pulse w-2/3" />
        </div>
      </div>
      <div className="h-4 bg-[#0f021a]/50 rounded animate-pulse mb-1.5 w-3/4" />
      <div className="h-3 bg-[#0f021a]/30 rounded animate-pulse w-1/2" />
    </div>
  );
}

export function PlayerSkeleton() {
  return (
    <div className="fixed inset-0 z-[100] flex flex-col overflow-hidden bg-[#0a0508]">
      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="h-8 w-24 bg-[#0f021a]/50 rounded-full animate-pulse" />
          <div className="h-8 w-8 bg-[#0f021a]/50 rounded-full animate-pulse" />
        </div>
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          <div className="flex flex-col items-center justify-center px-4 py-4 sm:px-6 lg:w-1/3 lg:shrink-0">
            <div className="w-full max-w-sm aspect-square rounded-[32px] bg-[#0f021a]/50 animate-pulse" />
          </div>
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-4 sm:px-6 lg:px-8 scrollbar-hidden">
            <div className="w-full max-w-2xl space-y-6">
              <div className="h-6 bg-[#0f021a]/50 rounded animate-pulse w-48 mx-auto" />
              <div className="h-10 bg-[#0f021a]/50 rounded animate-pulse w-3/4 mx-auto" />
              <div className="h-4 bg-[#0f021a]/30 rounded animate-pulse w-1/2 mx-auto" />
              <div className="h-2 bg-[#0f021a]/50 rounded-full animate-pulse" />
              <div className="flex items-center justify-center gap-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-10 w-10 bg-[#0f021a]/50 rounded-full animate-pulse" />
                ))}
              </div>
            </div>
          </div>
          <div className="hidden lg:flex lg:w-1/3 lg:shrink-0 lg:flex-col lg:border-l lg:border-violet-500/20">
            <div className="flex items-center justify-between border-b border-violet-500/20 px-5 py-4">
              <div className="h-5 bg-[#0f021a]/50 rounded animate-pulse w-16" />
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-hidden">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center gap-3 rounded-xl p-2">
                  <div className="size-10 bg-[#0f021a]/50 rounded-lg animate-pulse shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-[#0f021a]/50 rounded animate-pulse w-3/4" />
                    <div className="h-2 bg-[#0f021a]/30 rounded animate-pulse w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ReportSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-6 bg-[#0f021a]/50 rounded animate-pulse w-32" />
      <div className="space-y-2">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-24 bg-[#0f021a]/50 rounded-xl animate-pulse" />
        ))}
      </div>
    </div>
  );
}

export function QueueSkeleton() {
  return (
    <div className="space-y-2">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-xl p-2">
          <div className="size-10 bg-[#0f021a]/50 rounded-lg animate-pulse shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-3 bg-[#0f021a]/50 rounded animate-pulse w-3/4" />
            <div className="h-2 bg-[#0f021a]/30 rounded animate-pulse w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}
