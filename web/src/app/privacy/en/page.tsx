import PrivacyPolicy, { privacyMetadata } from "@/components/PrivacyPolicy";

export const metadata = privacyMetadata("en");

export default function Page() {
  return <PrivacyPolicy locale="en" />;
}
