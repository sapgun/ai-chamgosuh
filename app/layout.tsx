import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { WEEK } from "@/lib/data";

export const metadata: Metadata = {
  metadataBase: new URL("https://ai-chamgosuh.vercel.app"),
  title: "AI의 참고서 : 브랜드 추천 출처 추적보 — AI는 뭘 보고 우리 브랜드를 추천할까 | What AI Reads",
  description:
    "ChatGPT, Claude, Gemini, 네이버 AI 등 6개 AI가 브랜드를 추천할 때 실제로 인용하는 출처를 GenRank.com 데이터로 역추적합니다. What AI Reads — tracking the sources behind AI brand recommendations.",
  openGraph: {
    title: "AI의 참고서 : 브랜드 추천 출처 추적보 — AI는 뭘 보고 우리 브랜드를 추천할까 | What AI Reads",
    description:
      "6개 AI가 브랜드를 추천할 때 인용한 출처를 추적하는 브랜드 추천 출처 추적보. What AI Reads — tracking the sources behind AI brand recommendations. 출처: GenRank.com",
    type: "website",
    images: [{ url: "/api/og?type=home", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "AI의 참고서 : 브랜드 추천 출처 추적보 — AI는 뭘 보고 우리 브랜드를 추천할까 | What AI Reads",
    description:
      "6개 AI가 브랜드를 추천할 때 인용한 출처를 추적하는 브랜드 추천 출처 추적보. What AI Reads — tracking the sources behind AI brand recommendations. 출처: GenRank.com",
    images: ["/api/og?type=home"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        {/* 폰트: CSS @import 대신 head 링크로 병렬 로드해 첫 화면 깜빡임을 줄인다.
            Pretendard(OFL 1.1), Noto Serif KR(OFL 1.1), IBM Plex Mono(OFL 1.1) */}
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500;600&family=Noto+Serif+KR:wght@700;900&display=swap"
        />
      </head>
      <body>
        <header className="topbar">
          <Link
            href="/"
            className="brand"
            aria-label="AI의 참고서 : 브랜드 추천 출처 추적보 (What AI Reads)"
          >
            <span className="brand-name">AI의 참고서</span>
            <span className="brand-meta">
              <span className="brand-en" lang="en">
                What AI Reads
              </span>
              <span className="brand-sub">브랜드 추천 출처 추적보</span>
            </span>
          </Link>
          <nav>
            <Link href="/prescription">공략 노트</Link>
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
            </a>{" "}
            · <Link href="/paper">방법론 페이퍼</Link>
          </p>
          <p className="footer-en">
            주간 발행 · 데이터 출처 GenRank.com · 편집 독립성: 순위 변경 서비스를 팔지
            않습니다
          </p>
          <p className="footer-en" lang="en">
            AI의 참고서 · What AI Reads — Tracking the sources behind AI brand recommendations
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
