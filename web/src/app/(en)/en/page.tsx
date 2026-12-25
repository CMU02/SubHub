import Landing from "@/components/landing/Landing";
import { LANDING } from "@/content/landing";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("home", "en", LANDING.en.meta);

export default function Page() {
  return <Landing locale="en" />;
}
