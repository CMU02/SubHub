import PrivacyPolicy, { privacyMetadata } from "@/components/PrivacyPolicy";

export const metadata = privacyMetadata("ja");

export default function Page() {
  return <PrivacyPolicy locale="ja" />;
}
