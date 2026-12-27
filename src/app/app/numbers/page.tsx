import { redirect } from "next/navigation";

/**
 * Numbers folded into Insights: same job, one page. The counters it used to
 * own are tiles there now.
 */
export default function NumbersPage() {
  redirect("/app/analytics");
}
