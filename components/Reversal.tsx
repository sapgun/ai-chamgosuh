"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import type { CategoryIntel, ReversalCategory } from "@/lib/data";
import { fmt } from "@/lib/data";
import IntelMemo from "@/components/IntelMemo";
import ShareButtons from "@/components/ShareButtons";

const ROW_H = 54;

/**
 * 홈 전면 순위 역전 시뮬레이션.
 * 인용 출처 수 = 최근 4주, 출처가 브랜드를 언급한 답변과 함께 인용된 횟수 합(graph links).
 * 출처를 끄면 그 연결만큼 인용 출처 수가 빠진다고 가정한 추정치이며,
 * GenRank 공식 순위가 아니다. 이 계산 방식은 화면에 그대로 적는다.
 */
export default function Reversal({
  data,
  intels,
  week,
  initialKey,
  initialOff,
}: {
  data: ReversalCategory[];
  intels: CategoryIntel[];
  week: string;
  initialKey?: string;
  initialOff?: string;
}) {
  const defaultKey =
    data.find((d) => d.key === initialKey)?.key ??
    data.find((d) => d.key === "services-restaurant-brands")?.key ??
    data[0].key;
  const [key, setKey] = useState(defaultKey);
  const initialCat = data.find((d) => d.key === defaultKey) ?? data[0];
  const [offId, setOffId] = useState<string | null>(
    initialCat.sources.some((s) => s.id === initialOff) ? (initialOff as string) : null
  );
  const played = useRef(false);
  const cat = data.find((d) => d.key === key) ?? data[0];
  const source = cat.sources.find((s) => s.id === offId) ?? null;
  const intel = intels.find((i) => i.key === key);

  // 첫 진입 시 대표 출처를 한 번 자동으로 꺼서 역전 장면을 보여준다.
  // 공유 URL로 특정 상태가 지정돼 있으면 그 장면을 그대로 열고 자동 재생하지 않는다.
  // 모션 축소 설정에서는 자동 재생하지 않는다.
  useEffect(() => {
    if (played.current) return;
    played.current = true;
    if (initialOff) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setOffId(cat.sources[0]?.id ?? null), 1100);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 상태 공유 URL: 업종+꺼진 출처를 쿼리에 반영해 같은 장면을 공유할 수 있게 한다.
  const syncUrl = (k: string, off: string | null) => {
    const params = new URLSearchParams({ cat: k });
    if (off) params.set("off", off);
    window.history.replaceState(null, "", `/?${params.toString()}#reversal`);
  };

  const rows = useMemo(() => {
    const base = cat.entities.map((e, i) => ({ ...e, beforePos: i + 1 }));
    const after = base
      .map((e) => ({ ...e, left: e.support - (source?.cuts[e.id] ?? 0) }))
      .sort((a, b) => b.left - a.left);
    const pos = new Map(after.map((e, i) => [e.id, i + 1]));
    return base.map((e) => ({
      ...e,
      left: e.support - (source?.cuts[e.id] ?? 0),
      cut: source?.cuts[e.id] ?? 0,
      afterPos: pos.get(e.id) ?? e.beforePos,
    }));
  }, [cat, source]);

  // 2.5D 추월 레이어링: 지면(다크 패널)은 평면, 순위 행만 물리적이다.
  // 올라가는 행은 scale 1.03 + 그림자를 넓혀 붕 떠서 넘어가고,
  // 밀려나는 행은 scale 0.985 + 명도를 낮춰 뒤로 물러난다.
  // 안착은 back.out 스프링 반동. 모션 축소 설정에서는 즉시 전환한다.
  const rowRefs = useRef(new Map<string, HTMLDivElement>());
  const prevRef = useRef<{ key: string; pos: Map<string, number> } | null>(null);

  useLayoutEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const prev = prevRef.current;
    rows.forEach((r) => {
      const el = rowRefs.current.get(r.id);
      if (!el) return;
      const y = (r.afterPos - 1) * ROW_H;
      const prevPos = prev && prev.key === key ? prev.pos.get(r.id) : undefined;
      gsap.killTweensOf(el);
      if (reduced || prevPos === undefined || prevPos === r.afterPos) {
        gsap.set(el, {
          y,
          scale: 1,
          opacity: 1,
          zIndex: r.afterPos,
          boxShadow: "0 0 0 rgba(0,0,0,0)",
          backgroundColor: "transparent",
          filter: "brightness(1)",
        });
        return;
      }
      const rising = r.afterPos < prevPos;
      const tl = gsap.timeline();
      tl.set(el, { zIndex: rising ? 30 : 10 }).fromTo(
        el,
        {
          y: (prevPos - 1) * ROW_H,
          scale: 1,
          opacity: 1,
          filter: "brightness(1)",
          backgroundColor: "transparent",
          boxShadow: "0 0 0 rgba(0,0,0,0)",
        },
        { y, duration: 0.62, ease: "back.out(1.15)" },
        0
      );
      if (rising) {
        tl.to(
          el,
          {
            scale: 1.03,
            backgroundColor: "#282218",
            boxShadow: "0 16px 32px rgba(0,0,0,0.55)",
            duration: 0.28,
            ease: "power2.out",
          },
          0
        ).to(
          el,
          {
            scale: 1,
            backgroundColor: "transparent",
            boxShadow: "0 0 0 rgba(0,0,0,0)",
            duration: 0.34,
            ease: "back.out(2)",
          },
          0.28
        );
      } else {
        tl.to(
          el,
          { scale: 0.985, opacity: 0.72, filter: "brightness(0.8)", duration: 0.28, ease: "power2.out" },
          0
        ).to(
          el,
          { scale: 1, opacity: 1, filter: "brightness(1)", duration: 0.34, ease: "power2.out" },
          0.28
        );
      }
    });
    prevRef.current = { key, pos: new Map(rows.map((r) => [r.id, r.afterPos])) };
  }, [rows, key]);

  const maxSupport = Math.max(1, ...rows.map((r) => r.support));
  const faller = source
    ? [...rows].sort((a, b) => b.afterPos - b.beforePos - (a.afterPos - a.beforePos))[0]
    : null;
  const hook =
    source && faller && faller.afterPos > faller.beforePos
      ? `${cat.label} 인용 출처 수 ${faller.beforePos}위 ${faller.name}, ${source.label}를 끄면 ${faller.afterPos}위로 떨어집니다.`
      : `${cat.label} 브랜드 순위는 어떤 출처 위에 서 있을까요? 출처를 꺼보세요.`;

  const pick = (k: string) => {
    setKey(k);
    setOffId(null);
    syncUrl(k, null);
  };

  const toggleSource = (id: string) => {
    const next = offId === id ? null : id;
    setOffId(next);
    syncUrl(key, next);
  };

  const sharePath = `/?cat=${key}${offId ? `&off=${encodeURIComponent(offId)}` : ""}#reversal`;
  const shareText = source
    ? `${hook} AI는 뭘 보고 우리 브랜드를 추천할까, AI의 참고서에서 직접 꺼보세요.`
    : `${cat.label} AI 추천 순위는 어떤 출처 위에 서 있을까요? AI의 참고서에서 출처를 꺼보세요.`;

  return (
    <section className="reversal" id="reversal" aria-label="순위 역전 시뮬레이션">
      <span className="sec-index">01 · 순위 역전</span>
      <div className="hook-wrap">
        <h2 className="reversal-hook">{hook}</h2>
        <span className="pen-note" aria-hidden="true">출처를 꺼보세요.</span>
      </div>
      <p className="takeaway">
        <span className="tk">핵심</span>
        우리 업종 1위가 어느 출처 하나에 기대고 있는지, 그 출처가 막히면 누가 떨어지는지
        확인합니다.
      </p>
      <p className="sub">
        특정 매체 하나가 사라지면 순위가 어떻게 뒤집힐까요? 출처 하나를 끄면 어떤 브랜드가
        흔들리는지 직접 눌러보세요.
      </p>

      <div className="chips" role="tablist" aria-label="업종 선택">
        {data.map((d) => (
          <button key={d.key} className={`chip ${d.key === key ? "on" : ""}`} onClick={() => pick(d.key)}>
            {d.label}
          </button>
        ))}
      </div>

      <div className="source-switches" role="group" aria-label="출처 끄기">
        {cat.sources.map((s) => (
          <button
            key={s.id}
            className={`switch-btn ${offId === s.id ? "off" : ""}`}
            onClick={() => toggleSource(s.id)}
            aria-pressed={offId === s.id}
          >
            <span className="switch-track"><span className="switch-thumb" /></span>
            {s.label} {offId === s.id ? "꺼짐" : "끄기"}
          </button>
        ))}
      </div>

      <div className="reversal-panel">
        <div className="reversal-list" style={{ height: rows.length * ROW_H }}>
          {rows.map((r) => {
            const delta = r.beforePos - r.afterPos;
            return (
              <div
                key={r.id}
                ref={(el) => {
                  if (el) rowRefs.current.set(r.id, el);
                  else rowRefs.current.delete(r.id);
                }}
                className="reversal-row"
                style={{ height: ROW_H }}
              >
                <span className={`rank num ${r.afterPos <= 3 ? "top" : ""}`}>{r.afterPos}</span>
                <span className="reversal-main">
                  <span className="reversal-name">
                    {r.name}
                    {source && delta !== 0 && (
                      <span
                        key={`${source.id}-${delta}`}
                        className={`delta-badge ${delta > 0 ? "up" : "down"}`}
                      >
                        {delta > 0 ? `▲${delta}` : `▼${-delta}`}
                      </span>
                    )}
                  </span>
                  <span className="reversal-bar">
                    <span
                      className="reversal-fill"
                      style={{ transform: `scaleX(${r.left / maxSupport})` }}
                    />
                    {source && r.cut > 0 && (
                      <span
                        className="reversal-cut"
                        style={{
                          transform: `translateX(${(r.left / maxSupport) * 100}%) scaleX(${r.cut / maxSupport})`,
                        }}
                      />
                    )}
                  </span>
                </span>
                <span className="reversal-val num">
                  {fmt(r.left)}
                  {source && r.cut > 0 && <small>−{fmt(r.cut)}</small>}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {intel && (
        <details className="evidence evidence-dark">
          <summary>
            근거 {fmt(intel.concentration.totalLinks)}건 보기 — {cat.label} 연결의 출처 구성
          </summary>
          <p className="fig-caption">
            최근 4주 출처-브랜드 연결 {fmt(intel.concentration.totalLinks)}건, 수집된 출처{" "}
            {intel.concentration.domainCount}곳 기준(GenRank.com 제외). 상위 출처는{" "}
            {intel.concentration.top
              .map((t) => `${t.domain} ${Math.round(t.share * 100)}%`)
              .join(", ")}{" "}
            순입니다. 이번 주 표본은 AI 1곳당 답변 {intel.answersPerAi}건
            {intel.answersPerAi <= 8 ? "으로 작아 방향으로만 읽어주세요" : ""}. 전체 분포는{" "}
            <a href="#atlas">데이터 지형도</a>에 공개했습니다.
          </p>
        </details>
      )}

      {intel && <IntelMemo intel={intel} week={week} />}

      <ShareButtons
        text={shareText}
        url={sharePath}
        cardUrl={`/api/og?type=reversal&cat=${key}${offId ? `&off=${encodeURIComponent(offId)}` : ""}`}
        cardName={`역전-${cat.label}-${week}.png`}
      />

      <p className="source-note">
        인용 출처 수 = 최근 4주 출처-브랜드 인용 연결 횟수 합. 출처를 끄면 그 연결만큼 빠진다고 가정한
        추정치이며 GenRank 공식 순위와 다를 수 있습니다. 측정 주 {week} · 출처:{" "}
        <a href="https://www.genrank.com" target="_blank" rel="noreferrer">
          GenRank.com
        </a>
      </p>
    </section>
  );
}
