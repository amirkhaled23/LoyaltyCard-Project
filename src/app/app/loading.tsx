export default function AppLoading() {
  return (
    <main className="max-w-[980px] mx-auto px-4 md:px-8 py-6 space-y-5">
      <div className="flex items-center justify-between pb-4 border-b border-[#EAE4DC]">
        <div className="h-7 w-36 rounded-[10px] bg-[#EAE4DC]/80 animate-pulse" />
        <div className="h-9 w-20 rounded-full bg-[#EAE4DC]/70 animate-pulse" />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-24 rounded-[18px] bg-white border border-[#EAE4DC] p-4 space-y-2.5"
          >
            <div className="h-3 w-20 rounded bg-[#EAE4DC]/70 animate-pulse" />
            <div className="h-7 w-16 rounded bg-[#EAE4DC]/80 animate-pulse" />
          </div>
        ))}
      </div>

      <div className="h-64 rounded-[20px] bg-white border border-[#EAE4DC] p-5 space-y-4">
        <div className="h-4 w-44 rounded bg-[#EAE4DC]/70 animate-pulse" />
        <div className="h-44 w-full rounded-[14px] bg-[#F3EFEA] animate-pulse" />
      </div>
    </main>
  );
}
