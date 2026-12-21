"use client";

import { useMemo, useState } from "react";
import type { CategoryData } from "@/lib/data";
import { fmt } from "@/lib/data";

/**
 * 출처 → 브랜드 연결 다이어그램.
 * 왼쪽은 인용 연결 상위 출처, 오른쪽은 인용 출처 수 상위 브랜드,
 * 선 굵기는 최근 4주 인용 연결 횟수다. 라벨은 HTML, 선은 SVG로 그려
 * 모바일에서도 글자가 깨지지 않는다. 출처나 브랜드를 누르면 그 연결만 남는다.
 * 위에서 출처를 끄면 그 출처의 선이 레드펜 점선으로 흐려진다.
 */
export default function LinkDiagram({
  cat,
  off,
}: {
  cat: CategoryData;
  off: Set<string>;
}) {
  const [focus, setFocus] = useState<string | null>(null);

  const { domains, brands, lines, maxAnswers } = useMemo(() => {
    const nameOf = new Map(cat.entities.map((e) => [e.id, e.name]));
    const domTotals = new Map<string, number>();
    const brandTotals = new Map<string, number>();
    for (const l of cat.links) {
      if (l.domain === "genrank.com" || !nameOf.has(l.entity_id)) continue;
      domTotals.set(l.domain, (domTotals.get(l.domain) ?? 0) + l.answers);
      brandTotals.set(l.entity_id, (brandTotals.get(l.entity_id) ?? 0) + l.answers);
    }
    const domains = [...domTotals.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([domain, total]) => ({ domain, total }));
    const brands = [...brandTotals.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([id, total]) => ({ id, name: nameOf.get(id) ?? id, total }));
    const domIdx = new Map(domains.map((d, i) => [d.domain, i]));
    const brandIdx = new Map(brands.map((b, i) => [b.id, i]));
    const lines = cat.links
      .filter((l) => domIdx.has(l.domain) && brandIdx.has(l.entity_id))
      .map((l) => ({
        domain: l.domain,
        brandId: l.entity_id,
        brandName: nameOf.get(l.entity_id) ?? l.entity_id,
        answers: l.answers,
        di: domIdx.get(l.domain)!,
        bi: brandIdx.get(l.entity_id)!,
      }));
    return {
      domains,
      brands,
      lines,
      maxAnswers: Math.max(1, ...lines.map((l) => l.answers)),
    };
  }, [cat]);

  if (domains.length === 0 || brands.length === 0) {
    return <div className="empty">연결 데이터가 없습니다.</div>;
  }

  const rows = Math.max(domains.length, brands.length);
  const height = rows * 46;
  const yOf = (i: number, n: number) => ((i + 0.5) / n) * 1000;
  const topY = (i: number, n: number) => `${((i + 0.5) / n) * 100}%`;

  const lineState = (l: (typeof lines)[number]) => {
    if (off.has(l.domain)) return "off";
    if (focus && focus !== l.domain && focus !== l.brandId) return "dim";
    if (focus) return "focus";
    return "base";
  };

  return (
    <div>
      <div className="link-diagram" style={{ height }}>
        <svg
          className="link-svg"
          viewBox="0 0 1000 1000"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {lines.map((l) => {
            const y1 = yOf(l.di, domains.length);
            const y2 = yOf(l.bi, brands.length);
            const st = lineState(l);
            return (
              <path
                key={`${l.domain}-${l.brandId}`}
                d={`M 300 ${y1} C 500 ${y1}, 500 ${y2}, 700 ${y2}`}
                className={`link-line ${st}`}
                strokeWidth={0.8 + (l.answers / maxAnswers) * 4.2}
                vectorEffect="non-scaling-stroke"
              >
                <title>
                  {l.domain} → {l.brandName}: 연결 {fmt(l.answers)}회
                </title>
              </path>
            );
          })}
        </svg>
        {domains.map((d, i) => (
          <button
            key={d.domain}
            className={`link-label left ${off.has(d.domain) ? "off" : ""} ${focus === d.domain ? "focus" : ""}`}
            style={{ top: topY(i, domains.length) }}
            onClick={() => setFocus(focus === d.domain ? null : d.domain)}
            onMouseEnter={() => setFocus(d.domain)}
            onMouseLeave={() => setFocus(null)}
          >
            <span className="ll-name" title={d.domain}>{d.domain}</span>
            <span className="ll-val num">{fmt(d.total)}</span>
          </button>
        ))}
        {brands.map((b, i) => (
          <button
            key={b.id}
            className={`link-label right ${focus === b.id ? "focus" : ""}`}
            style={{ top: topY(i, brands.length) }}
            onClick={() => setFocus(focus === b.id ? null : b.id)}
            onMouseEnter={() => setFocus(b.id)}
            onMouseLeave={() => setFocus(null)}
          >
            <span className="ll-name" title={b.name}>{b.name}</span>
            <span className="ll-val num">{fmt(b.total)}</span>
          </button>
        ))}
      </div>
      <div className="link-diagram-legend">
        <span>왼쪽 출처 · 오른쪽 브랜드 · 선 굵기 = 최근 4주 인용 연결 횟수</span>
        <span>출처나 브랜드를 누르면 그 연결만 남습니다</span>
      </div>
    </div>
  );
}
