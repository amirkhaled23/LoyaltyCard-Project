import { redirect } from "next/navigation";

/**
 * The dashboard is gone. A shop that opens /app wants today's number, which
 * Insights answers on one screen, so the root lands there.
 */
export default function DashboardPage() {
  redirect("/app/analytics");
}
