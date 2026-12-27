import { AppNav } from "@/components/AppNav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-[#FBF8F4]">
      <AppNav />
      {children}
    </div>
  );
}
