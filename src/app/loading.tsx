export default function GlobalLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="fixed top-0 right-0 left-0 z-[80] h-1 overflow-hidden bg-[#EFE6F7]">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-[#5B1A7E] via-[#FF7A00] to-[#FFB800]" />
      </div>
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-56 rounded-2xl bg-[#EFE6F7]" />
        <div className="h-4 w-80 max-w-full rounded-xl bg-[#EFE6F7]/70" />
        <div className="grid gap-4 pt-2 sm:grid-cols-2 lg:grid-cols-3">
          <div className="h-44 rounded-3xl bg-white shadow-xs" />
          <div className="h-44 rounded-3xl bg-white shadow-xs" />
          <div className="h-44 rounded-3xl bg-white shadow-xs hidden lg:block" />
        </div>
      </div>
    </div>
  );
}
