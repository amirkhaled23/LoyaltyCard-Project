export default function Loading() {
  return (
    <main className="min-h-dvh px-4 py-6 sm:px-5 md:px-8 max-w-[1040px] mx-auto space-y-5">
      <div className="flex items-center justify-between pb-3 border-b border-[#EAE4DC]">
        <div className="h-6 w-28 rounded-[8px] bg-[#EAE4DC]/80 animate-pulse" />
        <div className="h-8 w-16 rounded-full bg-[#EAE4DC]/70 animate-pulse" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-[18px] bg-white border border-[#EAE4DC] p-4 space-y-2.5">
            <div className="h-3 w-20 rounded bg-[#EAE4DC]/70 animate-pulse" />
            <div className="h-7 w-16 rounded bg-[#EAE4DC]/80 animate-pulse" />
          </div>
        ))}
      </div>
      <div className="rounded-[18px] bg-white border border-[#EAE4DC] p-4 space-y-3">
        <div className="h-4 w-44 rounded bg-[#EAE4DC]/70 animate-pulse" />
        <div className="h-44 w-full rounded-[14px] bg-[#F3EFEA] animate-pulse" />
      </div>
    </main>
  );
}
