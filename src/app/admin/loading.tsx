export default function AdminLoading() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="fixed top-0 right-0 left-0 z-[80] h-1 overflow-hidden bg-[#EFE6F7]">
        <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#5B1A7E] via-[#FF7A00] to-[#FFB800]" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="h-28 rounded-3xl bg-white shadow-xs" />
        <div className="h-28 rounded-3xl bg-white shadow-xs" />
        <div className="h-28 rounded-3xl bg-white shadow-xs" />
        <div className="h-28 rounded-3xl bg-white shadow-xs" />
      </div>
      <div className="h-64 rounded-3xl bg-white shadow-xs" />
    </div>
  );
}
