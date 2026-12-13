import NotificationsPageClient from "@/components/notifications/NotificationsPageClient";
import { createPageMetadata } from "@/lib/site-config";

export const metadata = createPageMetadata({
  title: "Powiadomienia",
  description: "Komunikaty klubu o treningach, zawodach i wiadomościach.",
  path: "/powiadomienia",
  noIndex: true,
});

export default function PowiadomieniaPage() {
  return <NotificationsPageClient />;
}
