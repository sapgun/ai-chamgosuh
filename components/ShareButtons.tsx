"use client";

import { useState } from "react";

/**
 * 일관된 소셜 공유 버튼 묶음: X 공유, 링크 복사, 카드 이미지 저장(선택).
 * 카카오 공유는 SDK 키가 필요해 넣지 않았다. 링크 복사로 대체한다.
 * url은 경로(/prescription?cat=...)를 받아 현재 오리진 기준으로 절대화한다.
 */
export default function ShareButtons({
  text,
  url,
  cardUrl,
  cardName,
  align = "left",
}: {
  text: string;
  url: string;
  cardUrl?: string;
  cardName?: string;
  align?: "left" | "center";
}) {
  const [copied, setCopied] = useState(false);
  const absolute = () =>
    url.startsWith("http") ? url : new URL(url, window.location.origin).toString();

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(absolute());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("링크를 복사하세요", absolute());
    }
  };

  const xHref = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(
    url.startsWith("http") ? url : `https://ai-chamgosuh.vercel.app${url}`
  )}`;

  return (
    <div className={`share-actions ${align === "center" ? "center" : ""}`}>
      <a className="btn small" href={xHref} target="_blank" rel="noreferrer">
        X에 공유
      </a>
      <button className="btn ghost small" onClick={copyLink}>
        {copied ? "링크 복사됨" : "링크 복사"}
      </button>
      {cardUrl && (
        <a className="btn ghost small" href={cardUrl} download={cardName ?? "ai-chamgosuh.png"}>
          카드 이미지 저장
        </a>
      )}
    </div>
  );
}
