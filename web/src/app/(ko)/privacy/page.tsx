import PrivacyPolicy, { privacyMetadata } from "@/components/PrivacyPolicy";

export const metadata = privacyMetadata("ko");

export default function Page() {
  return <PrivacyPolicy locale="ko" />;
}
