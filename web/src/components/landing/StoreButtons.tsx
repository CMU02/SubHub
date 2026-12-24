// 스토어 버튼. App Store는 주소(APP_STORE_URL)를 넣기 전까지 눌리지 않는 안내로 보임
import type { ReactNode } from "react";
import { APP_STORE_URL, GOOGLE_PLAY_URL, type LandingCopy } from "@/content/landing";

/** muted: 아직 받을 수 없을 때. 글자와 같은 색으로만 그림 */
function AppStoreIcon({ muted = false }: { muted?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0">
      {muted ? (
        <rect
          x="0.75"
          y="0.75"
          width="22.5"
          height="22.5"
          rx="5"
          fill="none"
          stroke="currentColor"
        />
      ) : (
        <rect width="24" height="24" rx="5.5" fill="#007AFF" />
      )}
      <path
        d="M13.1 5.4 7.6 15m3.3-9.6 5.5 9.6M5 14.9h7.9m3 0H19M6.9 17.2l-.7 1.2m10.9-1.2.7 1.2"
        fill="none"
        stroke={muted ? "currentColor" : "#fff"}
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function GooglePlayIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0">
      <path fill="#4285F4" d="M3.6 1.8C3.2 2.1 3 2.6 3 3.2v17.6c0 .6.2 1.1.6 1.4L13.2 12z" />
      <path fill="#34A853" d="m16.6 8.6-11-6.4c-.7-.4-1.4-.5-2-.4L13.2 12z" />
      <path fill="#EA4335" d="m16.6 15.4-11 6.4c-.7.4-1.4.5-2 .4L13.2 12z" />
      <path fill="#FBBC04" d="m20.6 10.9-4-2.3L13.2 12l3.4 3.4 4-2.3c.9-.5.9-1.7 0-2.2" />
    </svg>
  );
}

const BASE =
  "flex min-h-14 items-center justify-center gap-2.5 rounded-panel px-4 py-3 sm:px-5 text-[16px] font-semibold max-sm:w-full";

function StoreLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      className={`${BASE} bg-ink text-white hover:bg-ink/85 active:bg-ink/85`}
      rel="noopener"
    >
      {children}
    </a>
  );
}

export default function StoreButtons({
  copy,
  onBrand = false,
  className = "",
}: {
  copy: LandingCopy["stores"];
  /** 민트 바탕 위에 놓일 때 */
  onBrand?: boolean;
  className?: string;
}) {
  const appStore = (
    <li key="app-store" className="flex">
      {APP_STORE_URL ? (
        <StoreLink href={APP_STORE_URL}>
          <AppStoreIcon />
          {copy.appStore}
        </StoreLink>
      ) : (
        <p
          className={`${BASE} border ${onBrand ? "border-on-brand/40" : "border-outline text-ink-2"}`}
        >
          <AppStoreIcon muted />
          {copy.appStoreSoon}
        </p>
      )}
    </li>
  );
  const googlePlay = (
    <li key="google-play" className="flex">
      <StoreLink href={GOOGLE_PLAY_URL}>
        <GooglePlayIcon />
        {copy.googlePlay}
      </StoreLink>
    </li>
  );
  return (
    <ul className={`flex flex-wrap gap-3 max-sm:flex-col ${className}`}>
      {/* 지금 받을 수 있는 쪽을 앞에 둠 */}
      {APP_STORE_URL ? [appStore, googlePlay] : [googlePlay, appStore]}
    </ul>
  );
}
