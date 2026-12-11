import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import { site } from "@/lib/site";
import "./globals.css";

const description = "잠깐 딴짓하고 가는 마루. 자투리 도구와 하루노리 미니게임, 친구들과 겨루는 랭킹.";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.name, template: `%s · ${site.name}` },
  description,
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: site.name,
    title: site.name,
    description,
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        {/* 로그인 상태 등 전역 Provider 는 나중에 여기서 감싸요 */}
        <Header />
        {children}
        <footer className="footer">
          {site.name} · {site.tagline} · <Link href="/privacy">개인정보처리방침</Link>
        </footer>
      </body>
    </html>
  );
}
