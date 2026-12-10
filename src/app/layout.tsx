import type { Metadata } from "next";
import Header from "@/components/Header";
import { site } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: site.name, template: `%s · ${site.name}` },
  description: site.tagline,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        {/* 로그인 상태 등 전역 Provider 는 나중에 여기서 감싸요 */}
        <Header />
        {children}
        <footer className="footer">{site.name} · {site.tagline}</footer>
      </body>
    </html>
  );
}
