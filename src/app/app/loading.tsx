/**
 * What a dashboard click shows while the server answers.
 *
 * Without this the old page sat there unchanged until the new one arrived, so a
 * click read as nothing happening. The blocks match the shape of the pages
 * below (a title, a wide card, a row of numbers) so the page does not jump when
 * the real one lands.
 */
export default function AppLoading() {
  return (
    <main className="min-h-dvh px-5 py-6 md:px-8 max-w-[980px] mx-auto space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="h-6 w-36 rounded-full bg-[#EAE4DC]/70 animate-pulse" />
        <div className="h-8 w-20 rounded-full bg-[#EAE4DC]/60 animate-pulse" />
      </div>

      <div className="h-[190px] rounded-[22px] border border-[#EAE4DC] bg-white animate-pulse" />

      <div className="grid gap-4 md:grid-cols-3">
        <div className="h-[92px] rounded-[18px] border border-[#EAE4DC] bg-white animate-pulse" />
        <div className="h-[92px] rounded-[18px] border border-[#EAE4DC] bg-white animate-pulse" />
        <div className="h-[92px] rounded-[18px] border border-[#EAE4DC] bg-white animate-pulse" />
      </div>

      <div className="h-[260px] rounded-[22px] border border-[#EAE4DC] bg-white animate-pulse" />
    </main>
  );
}
