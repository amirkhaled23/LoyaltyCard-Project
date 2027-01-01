import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { AppNav } from "@/components/AppNav";
import { getViewer } from "@/lib/supabase/server";
import { getShopSubscription } from "@/lib/billing";
import { isLockedOut } from "@/lib/subscription-gate";
import { getViewerShop } from "@/lib/viewer-shop";
import { triggerDueScheduledMessagesForShop } from "@/lib/scheduled-messages";
import { CARD_LANG_COOKIE, LANG_COOKIE, LanguageProvider, type Language } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const rawLang =
    cookieStore.get(LANG_COOKIE)?.value ||
    cookieStore.get(CARD_LANG_COOKIE)?.value;
  const lang: Language = rawLang === "ar" ? "ar" : "en";

  // Billing is always open: it is where an expired shop pays, so gating it
  // would lock the owner out of the only way back in.
  const pathname = (await headers()).get("x-pathname") || "";
  const alwaysOpen = pathname.startsWith("/app/billing");

  if (!alwaysOpen) {
    // One auth check for the layout and the page together: getViewer is cached
    // per request, so the page's own call is the same call.
    const viewer = await getViewer();
    if (viewer) {
      // The page below asks for the same shop; the cache makes it one read.
      const shop = await getViewerShop(viewer.id);
      if (shop && isLockedOut(getShopSubscription(shop))) {
        redirect("/pay");
      }
      if (shop) {
        const shopId = shop.id;
        after(() => triggerDueScheduledMessagesForShop(shopId));
      }
    }
  }

  return (
    <LanguageProvider initialLang={lang} cookieName={LANG_COOKIE}>
      <div className="min-h-dvh bg-[#FBF8F4]">
        <AppNav />
        {children}
      </div>
    </LanguageProvider>
  );
}
