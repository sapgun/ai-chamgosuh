"use client";

import { useState } from "react";
import type { Prescription } from "@/lib/data";

/**
 * 업종별 처방 카드: AI별 공략 1순위 출처 + 빈틈 출처.
 * 산출 로직과 근거 수치는 lib/data.ts prescription() 참고.
 */
export default function PrescriptionCard({
  items,
  week,
  initialKey,
  showPicker = true,
}: {
  items: Prescription[];
  week: string;
  initialKey?: string;
  showPicker?: boolean;
}) {
  const [key, setKey] = useState(initialKey ?? items[0].key);
  const [copied, setCopied] = useState(false);
  const item = items.find((i) => i.key === key) ?? items[0];
  const shareUrl = `/prescription?cat=${item.key}`;
  const ogUrl = `/api/og?type=prescription&cat=${item.key}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(new URL(shareUrl, window.location.origin).toString());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* 클립보드 불가 환경에서는 링크 이동으로 대체 */
      window.location.href = shareUrl;
    }
  };

  return (
    <div>
      {showPicker && (
        <div className="chips" role="tablist" aria-label="처방 업종 선택">
          {items.map((i) => (
            <button key={i.key} className={`chip ${i.key === key ? "on" : ""}`} onClick={() => setKey(i.key)}>
              {i.label}
            </button>
          ))}
        </div>
      )}
      <div className="card rx-card">
        <div className="rx-head">
          <span className="rx-title">{item.label} AI 출처 처방전</span>
          <span className="rx-week num">{week} 주</span>
        </div>
        <ul className="rx-list">
          {item.rows.map((r) => (
            <li key={r.ai}>
              <span className="rx-ai">{r.ai} 공략 1순위</span>
              <span className="rx-domain">{r.domain ?? "빈자리"}</span>
              <span className="rx-note">{r.note}</span>
            </li>
          ))}
          {item.gap && (
            <li className="rx-gap">
              <span className="rx-ai">빈틈 출처</span>
              <span className="rx-domain">{item.gap.domain}</span>
              <span className="rx-note">{item.gap.note}</span>
            </li>
          )}
        </ul>
        <div className="rx-actions">
          <a className="btn" href={ogUrl} download={`처방전-${item.label}-${week}.png`}>
            카드 이미지 저장
          </a>
          <button className="btn ghost" onClick={copyLink}>
            {copied ? "링크 복사됨" : "공유 링크 복사"}
          </button>
        </div>
        <p className="source-note" style={{ marginBottom: 0 }}>
          산출 방식: 이번 주 카테고리 답변에서 각 AI가 가장 많이 인용한 도메인. 표본이 작은 업종은
          답변 수를 함께 적었습니다. 측정 주 {week} · 출처:{" "}
          <a href="https://www.genrank.com" target="_blank" rel="noreferrer">
            GenRank.com
          </a>
        </p>
      </div>
    </div>
  );
}
