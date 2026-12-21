import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { WEEK } from "@/lib/data";

export const metadata: Metadata = {
  title: "AI의 참고서 — AI는 어디서 베껴서 추천할까",
  description:
    "ChatGPT, Claude, Gemini, 네이버 AI 등 6개 AI가 브랜드를 추천할 때 실제로 인용하는 출처를 GenRank.com 데이터로 역추적합니다.",
  openGraph: {
    title: "AI의 참고서 — AI는 어디서 베껴서 추천할까",
    description: "6개 AI의 인용 출처를 까보는 서비스. 출처: GenRank.com",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <header className="topbar">
          <Link href="/" className="brand">
            AI의 참고서
          </Link>
          <nav>
            <Link href="/prescription">처방전</Link>
            <Link href="/explore">출처 탐색</Link>
            <Link href="/quiz">30초 퀴즈</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="footer">
          <p>
            측정 주 {WEEK} · 출처:{" "}
            <a href="https://www.genrank.com" target="_blank" rel="noreferrer">
              GenRank.com
            </a>{" "}
            ·{" "}
            <a href="https://www.genrank.com/data/api" target="_blank" rel="noreferrer">
              API 문서
            </a>
          </p>
          <p className="footer-note">
            AI 추천 순위는 품질·판매 순위가 아닙니다. 이 서비스는 AI 답변에 인용된 출처를
            보여줄 뿐, 특정 브랜드를 평가하지 않습니다.
          </p>
        </footer>
      </body>
    </html>
  );
}
