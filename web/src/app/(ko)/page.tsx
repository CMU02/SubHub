import Landing from "@/components/landing/Landing";
import { LANDING } from "@/content/landing";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("home", "ko", LANDING.ko.meta);

export default function Page() {
  return <Landing locale="ko" />;
}
