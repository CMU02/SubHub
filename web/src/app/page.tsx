// 사이트 첫 화면: 앱 소개 한 줄과 개인정보처리방침 링크만 둠 (스토어에 등록할 URL은 /privacy)
import Link from "next/link";

const LINKS = [
  { href: "/privacy", label: "개인정보처리방침" },
  { href: "/privacy/en", label: "Privacy Policy" },
  { href: "/privacy/ja", label: "プライバシーポリシー" },
];

export default function Home() {
  return (
    <div className="flex flex-1 justify-center bg-background text-foreground">
      <main className="w-full max-w-2xl px-5 py-16 break-keep">
        <h1 className="text-3xl font-bold tracking-tight">SubHub</h1>
        <p className="mt-3 text-zinc-600 dark:text-zinc-400">구독을 한눈에 관리하는 앱</p>
        <ul className="mt-10 space-y-3">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="underline underline-offset-4">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
