import { cn } from "@/lib/utils";

export function MusicCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("group rounded-2xl border border-[#263451] bg-[#111A32] p-3.5 space-y-3", className)}>
      <div className="relative aspect-square rounded-xl overflow-hidden bg-[#17213B] border border-[#263451]/50">
        <div className="absolute inset-0 bg-gradient-to-br from-[#17213B] via-[#263451]/40 to-[#17213B] animate-pulse" />
      </div>
      <div className="space-y-2">
        <div className="h-4 bg-[#17213B] rounded-md animate-pulse w-3/4" />
        <div className="h-3 bg-[#17213B]/60 rounded-md animate-pulse w-1/2" />
      </div>
    </div>
  );
}

export function VideoCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("group rounded-2xl border border-[#263451] bg-[#111A32] p-3.5 space-y-3", className)}>
      <div className="relative aspect-video rounded-xl overflow-hidden bg-[#17213B] border border-[#263451]/50">
        <div className="absolute inset-0 bg-gradient-to-br from-[#17213B] via-[#263451]/40 to-[#17213B] animate-pulse" />
      </div>
      <div className="space-y-2">
        <div className="h-4 bg-[#17213B] rounded-md animate-pulse w-3/4" />
        <div className="h-3 bg-[#17213B]/60 rounded-md animate-pulse w-1/2" />
      </div>
    </div>
  );
}

export function ArtistCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("group rounded-2xl border border-[#263451] bg-[#111A32] p-4 text-center space-y-3", className)}>
      <div className="relative aspect-square size-24 mx-auto rounded-full overflow-hidden bg-[#17213B] border border-[#263451]">
        <div className="absolute inset-0 bg-gradient-to-br from-[#17213B] via-[#263451]/40 to-[#17213B] animate-pulse" />
      </div>
      <div className="space-y-2">
        <div className="h-4 bg-[#17213B] rounded-md animate-pulse w-2/3 mx-auto" />
        <div className="h-3 bg-[#17213B]/60 rounded-md animate-pulse w-1/3 mx-auto" />
      </div>
    </div>
  );
}

export function AlbumCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("group rounded-2xl border border-[#263451] bg-[#111A32] p-3.5 space-y-3", className)}>
      <div className="relative aspect-square rounded-xl overflow-hidden bg-[#17213B] border border-[#263451]/50">
        <div className="absolute inset-0 bg-gradient-to-br from-[#17213B] via-[#263451]/40 to-[#17213B] animate-pulse" />
      </div>
      <div className="space-y-2">
        <div className="h-4 bg-[#17213B] rounded-md animate-pulse w-3/4" />
        <div className="h-3 bg-[#17213B]/60 rounded-md animate-pulse w-1/2" />
      </div>
    </div>
  );
}

export function MovieCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("group rounded-2xl border border-[#263451] bg-[#111A32] p-3.5 space-y-3", className)}>
      <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-[#17213B] border border-[#263451]/50">
        <div className="absolute inset-0 bg-gradient-to-br from-[#17213B] via-[#263451]/40 to-[#17213B] animate-pulse" />
      </div>
      <div className="space-y-2">
        <div className="h-4 bg-[#17213B] rounded-md animate-pulse w-3/4" />
        <div className="h-3 bg-[#17213B]/60 rounded-md animate-pulse w-1/2" />
      </div>
    </div>
  );
}

export function PlaylistCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("group rounded-2xl border border-[#263451] bg-[#111A32] p-3.5 space-y-3", className)}>
      <div className="relative aspect-square rounded-xl overflow-hidden bg-[#17213B] border border-[#263451]/50">
        <div className="absolute inset-0 bg-gradient-to-br from-[#17213B] via-[#263451]/40 to-[#17213B] animate-pulse" />
      </div>
      <div className="space-y-2">
        <div className="h-4 bg-[#17213B] rounded-md animate-pulse w-3/4" />
        <div className="h-3 bg-[#17213B]/60 rounded-md animate-pulse w-1/2" />
      </div>
    </div>
  );
}

export function FusionCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("group rounded-2xl border border-[#263451] bg-[#111A32] p-3.5 space-y-3", className)}>
      <div className="relative aspect-square rounded-xl overflow-hidden bg-[#17213B] border border-[#263451]/50">
        <div className="absolute inset-0 bg-gradient-to-br from-[#17213B] via-[#263451]/40 to-[#17213B] animate-pulse" />
      </div>
      <div className="space-y-2">
        <div className="h-4 bg-[#17213B] rounded-md animate-pulse w-3/4" />
        <div className="h-3 bg-[#17213B]/60 rounded-md animate-pulse w-1/2" />
      </div>
    </div>
  );
}

export function PlayerSkeleton() {
  return (
    <div className="fixed inset-0 z-[100] flex flex-col overflow-hidden bg-[#080B16]">
      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#263451] bg-[#0D1426]">
          <div className="h-8 w-24 bg-[#17213B] rounded-xl animate-pulse" />
          <div className="h-8 w-8 bg-[#17213B] rounded-xl animate-pulse" />
        </div>
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          <div className="flex flex-col items-center justify-center px-4 py-4 sm:px-6 lg:w-1/3 lg:shrink-0">
            <div className="w-full max-w-sm aspect-square rounded-3xl bg-[#111A32] border border-[#263451] animate-pulse" />
          </div>
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-4 sm:px-6 lg:px-8">
            <div className="w-full max-w-2xl space-y-6">
              <div className="h-6 bg-[#17213B] rounded-md animate-pulse w-48 mx-auto" />
              <div className="h-10 bg-[#17213B] rounded-md animate-pulse w-3/4 mx-auto" />
              <div className="h-4 bg-[#17213B]/60 rounded-md animate-pulse w-1/2 mx-auto" />
              <div className="h-2 bg-[#17213B] rounded-full animate-pulse" />
              <div className="flex items-center justify-center gap-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="size-10 bg-[#17213B] rounded-full animate-pulse" />
                ))}
              </div>
            </div>
          </div>
          <div className="hidden lg:flex lg:w-1/3 lg:shrink-0 lg:flex-col lg:border-l lg:border-[#263451] bg-[#0D1426]/50">
            <div className="flex items-center justify-between border-b border-[#263451] px-5 py-4">
              <div className="h-5 bg-[#17213B] rounded-md animate-pulse w-16" />
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center gap-3 rounded-xl p-2 bg-[#111A32] border border-[#263451]/50">
                  <div className="size-10 bg-[#17213B] rounded-lg animate-pulse shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-[#17213B] rounded animate-pulse w-3/4" />
                    <div className="h-2 bg-[#17213B]/60 rounded animate-pulse w-1/2" />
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
      <div className="h-6 bg-[#17213B] rounded-md animate-pulse w-32" />
      <div className="space-y-2">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-24 bg-[#111A32] border border-[#263451] rounded-2xl animate-pulse" />
        ))}
      </div>
    </div>
  );
}

export function QueueSkeleton() {
  return (
    <div className="space-y-2">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-xl p-2.5 bg-[#111A32] border border-[#263451]/50">
          <div className="size-10 bg-[#17213B] rounded-lg animate-pulse shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-3 bg-[#17213B] rounded animate-pulse w-3/4" />
            <div className="h-2 bg-[#17213B]/60 rounded animate-pulse w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}
