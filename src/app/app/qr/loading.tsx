export default function Loading() {
  return (
    <main className="min-h-dvh px-4 py-6 sm:px-5 md:px-8 max-w-[620px] mx-auto space-y-5">
      <div className="flex items-center justify-between pb-3 border-b border-[#EAE4DC]">
        <div className="h-6 w-28 rounded-[8px] bg-[#EAE4DC]/80 animate-pulse" />
        <div className="h-8 w-16 rounded-full bg-[#EAE4DC]/70 animate-pulse" />
      </div>
      <div className="rounded-[18px] bg-white border border-[#EAE4DC] p-4 space-y-3">
        <div className="h-1.5 w-full rounded-full bg-[#EAE4DC]/80 animate-pulse" />
        <div className="h-24 w-full rounded-[12px] bg-[#F3EFEA] animate-pulse" />
        <div className="mx-auto h-[240px] w-[240px] rounded-[12px] bg-[#EAE4DC]/60 animate-pulse" />
      </div>
      <div className="rounded-[18px] bg-white border border-[#EAE4DC] p-4 space-y-3">
        <div className="h-11 w-full rounded-[12px] bg-[#EAE4DC]/70 animate-pulse" />
      </div>
    </main>
  );
}
