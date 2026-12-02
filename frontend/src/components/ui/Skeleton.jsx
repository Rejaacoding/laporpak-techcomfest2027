/**
 * Skeleton Loader components (docs/design.md §6.5 & §7 CLS < 0.1)
 * Always respects motion-reduce:animate-none.
 */
export function Skeleton({ className = "", ...props }) {
  return (
    <div
      aria-hidden="true"
      className={`bg-surface-2 animate-pulse motion-reduce:animate-none rounded-xl ${className}`}
      {...props}
    />
  );
}

export function TicketCardSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat laporan"
      className="bg-surface border border-line rounded-2xl p-4 flex flex-col gap-3"
    >
      <Skeleton className="h-[180px] w-full rounded-xl" />
      <div className="space-y-1.5">
        <Skeleton className="h-5 w-4/5" />
        <Skeleton className="h-4 w-3/5" />
      </div>
      <div className="flex items-center justify-between gap-2 pt-2">
        <Skeleton className="h-6 w-28 rounded-lg" />
        <Skeleton className="h-6 w-24 rounded-lg" />
      </div>
    </div>
  );
}

export function HomeShellSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat beranda LaporPAK!"
      className="max-w-7xl w-full mx-auto px-4 md:px-6 lg:px-8 pt-20 md:pt-24 flex flex-col gap-6"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
        <div className="lg:col-span-7 flex flex-col gap-3">
          <Skeleton className="h-9 w-4/5" />
          <Skeleton className="h-4 w-full max-w-xl" />
          <div className="flex gap-2.5 pt-1">
            <Skeleton className="h-11 w-40 rounded-xl" />
            <Skeleton className="h-11 w-36 rounded-xl" />
          </div>
        </div>
        <div className="lg:col-span-5 flex flex-col gap-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <Skeleton className="h-16 w-full rounded-2xl" />
            <Skeleton className="h-16 w-full rounded-2xl" />
          </div>
          <Skeleton className="h-16 w-full rounded-2xl" />
        </div>
      </div>
      <MapSkeleton className="h-[300px] md:h-[420px]" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <TicketCardSkeleton />
        <TicketCardSkeleton />
        <TicketCardSkeleton />
      </div>
    </div>
  );
}

export function ProfilSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat profil akun"
      className="max-w-2xl w-full mx-auto px-4 md:px-6 py-6 md:py-10"
    >
      <div className="bg-surface border border-line rounded-2xl p-5 md:p-6 flex flex-col gap-5">
        <div className="flex items-center gap-3.5">
          <Skeleton className="size-12 rounded-full shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-4 w-56" />
          </div>
        </div>
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
        </div>
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
    </div>
  );
}

export function MapSkeleton({ className = "h-72 md:h-96" }) {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat peta wilayah"
      className={`relative w-full overflow-hidden rounded-2xl border border-line bg-surface ${className}`}
    >
      <Skeleton className="h-full w-full rounded-none" />
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="rounded-full bg-surface/90 border border-line px-4 py-2 text-sm font-medium text-fg-muted">
          Memuat peta Surabaya & Sidoarjo...
        </span>
      </div>
    </div>
  );
}

export function PageShellSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat halaman LaporPAK!"
      className="min-h-dvh bg-bg text-fg flex flex-col"
    >
      <div className="h-14 md:h-16 w-full border-b border-line bg-surface px-4 md:px-6 flex items-center justify-between">
        <Skeleton className="h-8 w-28 rounded-lg" />
        <Skeleton className="hidden md:block h-9 w-72 rounded-full" />
        <Skeleton className="h-9 w-28 rounded-full" />
      </div>
      <div className="max-w-5xl w-full mx-auto px-4 md:px-6 py-6 md:py-10 flex flex-col gap-5">
        <div className="space-y-2">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TicketCardSkeleton />
          <TicketCardSkeleton />
        </div>
      </div>
    </div>
  );
}
