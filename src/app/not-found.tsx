import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-dvh bg-[#FBF8F4] flex items-center justify-center p-6 text-center">
      <div className="max-w-sm bg-white rounded-[24px] p-8 border border-[#EAE4DC] space-y-4">
        <p className="font-display text-[40px] font-bold text-[#A8532A]">404</p>
        <h1 className="font-display text-[22px] font-bold text-[#1C1917]">
          الصفحة مش موجودة
        </h1>
        <p className="text-[14px] text-[#57534E]">
          اللينك ده مش موجود أو اتنقل لمكان تاني.
        </p>
        <Link
          href="/app"
          className="inline-flex items-center justify-center w-full h-[48px] rounded-[14px] bg-[#A8532A] text-white text-[15px] font-semibold"
        >
          روح للوحة التحكم
        </Link>
      </div>
    </main>
  );
}
