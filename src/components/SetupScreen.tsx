export function SetupScreen({ missing }: { missing: string[] }) {
  return (
    <main className="min-h-dvh flex items-center justify-center p-5 bg-[#FBF8F4]">
      <div className="w-full max-w-md bg-white rounded-[22px] p-6 border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,.06),0_8px_24px_rgba(28,25,23,.06)]">
        <h1 className="font-display text-[22px] font-semibold text-[#1C1917] mb-2">
          الموقع محتاج إعداد بسيط
        </h1>
        <p className="text-[#57534E] text-[15px] mb-4">
          في متغيرات بيئة ناقصة في ملف الإعدادات. ضيف المتغيرات دي واعمل إعادة تشغيل:
        </p>
        <ul className="space-y-2 mb-4" dir="ltr">
          {missing.map((name) => (
            <li
              key={name}
              className="px-3 py-2 rounded-[12px] bg-[#FBF8F4] border border-[#EAE4DC] text-[13px] font-mono text-[#C0362C]"
            >
              {name}
            </li>
          ))}
        </ul>
        <p className="text-[13px] text-[#57534E]">
          راجع ملف <span dir="ltr" className="font-mono">.env.example</span> و{" "}
          <span dir="ltr" className="font-mono">README.md</span> للتفاصيل.
        </p>
      </div>
    </main>
  );
}
