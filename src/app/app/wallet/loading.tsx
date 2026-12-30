export default function Loading() {
  return (
    <main className="min-h-dvh px-4 py-6 sm:px-5 md:px-8 max-w-[1040px] mx-auto space-y-5">
      <div className="flex items-center justify-between pb-3 border-b border-[#EAE4DC]">
        <div className="h-6 w-28 rounded-[8px] bg-[#EAE4DC]/80 animate-pulse" />
        <div className="h-8 w-16 rounded-full bg-[#EAE4DC]/70 animate-pulse" />
      </div>
      <div className="grid gap-5 md:grid-cols-[1fr_320px]">
      <div className="rounded-[18px] bg-white border border-[#EAE4DC] p-4 space-y-3">
        <div className="h-4 w-28 rounded bg-[#EAE4DC]/70 animate-pulse" />
        <div className="h-11 w-full rounded-[12px] bg-[#F3EFEA] animate-pulse" />
        <div className="h-4 w-24 rounded bg-[#EAE4DC]/70 animate-pulse" />
        <div className="h-11 w-full rounded-[12px] bg-[#F3EFEA] animate-pulse" />
      </div>
        <div className="h-[420px] rounded-[20px] bg-[#EAE4DC]/50 animate-pulse" />
      </div>
    </main>
  );
}
