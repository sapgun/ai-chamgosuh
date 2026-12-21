"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { CategoryData, CategoryIntel } from "@/lib/data";
import { fmt, pct } from "@/lib/data";
import IntelMemo from "@/components/IntelMemo";
import LinkDiagram from "@/components/LinkDiagram";
import ShareButtons from "@/components/ShareButtons";

export default function Explore({
  cats,
  intels,
  initialKey,
  week,
}: {
  cats: CategoryData[];
  intels: CategoryIntel[];
  initialKey: string;
  week: string;
}) {
  const router = useRouter();
  const [key, setKey] = useState(initialKey);
  const [off, setOff] = useState<Set<string>>(new Set());
  const cat = cats.find((c) => c.key === key) ?? cats[0];
  const intel = intels.find((i) => i.key === key);

  const pick = (k: string) => {
    setKey(k);
    setOff(new Set());
    router.replace(`/explore?cat=${k}`, { scroll: false });
  };

  const toggle = (domain: string) =>
    setOff((prev) => {
      const next = new Set(prev);
      if (next.has(domain)) next.delete(domain);
      else next.add(domain);
      return next;
    });

  // 브랜드별 출처 인용 출처 수: graph links의 answers 합. 출처를 끄면 그만큼 빠진다.
  const shake = useMemo(() => {
    const nameOf = new Map(cat.entities.map((e) => [e.id, e]));
    const total = new Map<string, number>();
    const removed = new Map<string, number>();
    for (const l of cat.links) {
      if (!nameOf.has(l.entity_id)) continue;
      total.set(l.entity_id, (total.get(l.entity_id) ?? 0) + l.answers);
      if (off.has(l.domain)) removed.set(l.entity_id, (removed.get(l.entity_id) ?? 0) + l.answers);
    }
    const rows = [...total.entries()].map(([id, sum]) => {
      const cut = removed.get(id) ?? 0;
      return { id, name: nameOf.get(id)!.name, rank: nameOf.get(id)!.rank, sum, cut, left: sum - cut };
    });
    const before = [...rows].sort((a, b) => b.sum - a.sum);
    const after = [...rows].sort((a, b) => b.left - a.left);
    const afterPos = new Map(after.map((r, i) => [r.id, i + 1]));
    return before.slice(0, 12).map((r, i) => ({
      ...r,
      beforePos: i + 1,
      afterPos: afterPos.get(r.id) ?? i + 1,
      dropRate: r.sum ? r.cut / r.sum : 0,
    }));
  }, [cat, off]);

  const maxDomain = Math.max(1, ...cat.domains.map((d) => d.responses));
  const totalResponses = cat.domains.reduce((a, d) => a + d.responses, 0);
  const top3Responses = cat.domains.slice(0, 3).reduce((a, d) => a + d.responses, 0);
  const topPages = cat.domains.flatMap((d) =>
    d.urls.map((u) => ({ ...u, domain: d.domain }))
  ).sort((a, b) => b.responses - a.responses).slice(0, 6);

  return (
    <>
      <div className="hero hero-sub">
        <h1>어떤 출처가 이 업종의 AI 추천을 만들었나</h1>
        <p className="lede">
          업종을 고르고 출처를 하나씩 꺼보세요. 그 출처가 사라지면 어떤 브랜드의 AI 추천이
          흔들리는지 바로 계산됩니다.
        </p>
      </div>

      <div className="chips" role="tablist" aria-label="업종 선택">
        {cats.map((c) => (
          <button key={c.key} className={`chip ${c.key === key ? "on" : ""}`} onClick={() => pick(c.key)}>
            {c.label}
          </button>
        ))}
      </div>

      {intel && (
        <section className="block" style={{ marginTop: 16 }}>
          <h2>{cat.label} 인텔리전스</h2>
          <p className="takeaway">
            <span className="tk">핵심</span>
            이 업종 AI 추천이 소수 출처에 얼마나 몰렸는지, AI끼리 얼마나 다른 출처를 참고하는지,
            어떤 브랜드의 출처 이탈 리스크가 큰지 수치로 봅니다.
          </p>
          <IntelMemo intel={intel} week={week} />
          <ShareButtons
            text={
              intel.memo[0]
                ? `${intel.memo[0]} AI의 참고서 ${cat.label} 인텔리전스.`
                : `${cat.label} AI 출처 인텔리전스, AI의 참고서.`
            }
            url={`/explore?cat=${cat.key}`}
            cardUrl={`/api/og?type=intel&cat=${cat.key}`}
            cardName={`인텔리전스-${cat.label}-${week}.png`}
          />
        </section>
      )}

      <section className="block">
        <h2>출처와 브랜드의 연결</h2>
        <p className="takeaway">
          <span className="tk">핵심</span>
          어떤 출처가 어떤 브랜드와 연결됐는지 연결선으로 봅니다. 굵은 선일수록 그 브랜드가
          그 출처에 기대고 있습니다.
        </p>
        <p className="sub">
          읽는 법: 왼쪽 출처에서 오른쪽 브랜드로 선이 이어집니다. 아래 출처 목록에서 하나를 끄면
          그 선이 레드펜 점선으로 흐려집니다.
        </p>
        <LinkDiagram cat={cat} off={off} />
        <p className="source-note">
          최근 4주 출처-브랜드 인용 연결, 상위 출처 8곳·브랜드 8개 기준(GenRank.com 제외) ·
          출처:{" "}
          <a href="https://www.genrank.com" target="_blank" rel="noreferrer">GenRank.com</a>
        </p>
      </section>

      <section className="block">
        <h2>{cat.nameKo}, AI가 참고하는 출처</h2>
        <p className="takeaway">
          <span className="tk">핵심</span>
          이 업종에서 AI가 실제로 인용하는 출처 순위와, 하나를 꺼보면 무슨 일이 생기는지 봅니다.
        </p>
        <p className="sub">
          이번 주 답변에서 인용된 도메인 상위 {Math.min(12, cat.domains.length)}곳입니다.
          {totalResponses > 0 &&
            ` 상위 3곳이 수집된 인용 ${fmt(totalResponses)}회의 ${pct(top3Responses / totalResponses)}를 차지합니다.`}{" "}
          막대 옆 비율은 수집된 도메인 {cat.domains.length}곳 인용 합계 기준입니다.
        </p>
        <div>
          {cat.domains.length === 0 && <div className="empty">이번 주 인용 데이터가 없습니다.</div>}
          {cat.domains.slice(0, 12).map((d) => (
            <div key={d.domain} className={`bar-row ${off.has(d.domain) ? "off" : ""}`}>
              <span className="label">
                {d.domain}
                <span className="tag" style={{ background: `color-mix(in srgb, ${d.color} 16%, transparent)`, color: d.color }}>{d.typeLabel}</span>
              </span>
              <span style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <span className="val num">
                  {fmt(d.responses)}회
                  <small>
                    {" "}
                    전체의 {totalResponses ? pct(d.responses / totalResponses) : "-"} · AI{" "}
                    {d.models}곳
                  </small>
                </span>
                <button className={`toggle-btn ${off.has(d.domain) ? "off" : ""}`} onClick={() => toggle(d.domain)}>
                  {off.has(d.domain) ? "꺼짐 · 켜기" : "끄면?"}
                </button>
              </span>
              <div className="bar-track">
                <div className="bar-fill" style={{ transform: `scaleX(${d.responses / maxDomain})`, background: d.color }} />
              </div>
            </div>
          ))}
        </div>
        <p className="source-note">
          측정 주 {week} · 출처:{" "}
          <a href="https://www.genrank.com" target="_blank" rel="noreferrer">GenRank.com</a>
        </p>
      </section>

      <section className="block">
        <h2>{off.size ? "출처를 끄면 흔들리는 브랜드" : "브랜드별 인용 출처 수"}</h2>
        <p className="takeaway">
          <span className="tk">핵심</span>
          어떤 브랜드가 어느 출처에 기대고 있는지, 인용 출처 수로 확인합니다.
        </p>
        <p className="sub">
          {off.size
            ? `${[...off].join(", ")} 인용이 사라진다고 가정하고 다시 계산했습니다. 최근 4주 출처-브랜드 연결 기준입니다.`
            : "최근 4주, 출처가 이 브랜드를 언급한 답변과 함께 인용된 횟수 합계입니다. 위에서 출처를 꺼보세요."}
        </p>
        <div className="table-scroll">
          {shake.length === 0 ? (
            <div className="empty">연결 데이터가 없습니다.</div>
          ) : (
            <table className="shake-table">
              <thead>
                <tr>
                  <th>브랜드</th>
                  <th>AI 순위</th>
                  <th>인용 출처 수</th>
                  {off.size > 0 && <th>변화</th>}
                </tr>
              </thead>
              <tbody>
                {shake.map((r) => (
                  <tr key={r.id}>
                    <td style={{ fontWeight: 700 }}>{r.name}</td>
                    <td className="num">{r.rank}위</td>
                    <td className="num">
                      {fmt(r.left)}
                      {off.size > 0 && r.cut > 0 && (
                        <span style={{ color: "var(--ink-2)" }}> / {fmt(r.sum)}</span>
                      )}
                    </td>
                    {off.size > 0 && (
                      <td>
                        {r.dropRate >= 0.3 ? (
                          <span className="drop-badge">인용 출처 수 -{pct(r.dropRate)}</span>
                        ) : r.afterPos < r.beforePos ? (
                          <span className="delta-up">▲ {r.beforePos - r.afterPos}</span>
                        ) : r.afterPos > r.beforePos ? (
                          <span className="delta-down">▼ {r.afterPos - r.beforePos}</span>
                        ) : (
                          <span className="delta-same">-</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <p className="source-note">
          최근 4주 연결 데이터 · 출처:{" "}
          <a href="https://www.genrank.com" target="_blank" rel="noreferrer">GenRank.com</a>.
          인용 출처 수는 인용 연결 횟수이며 실제 순위 변동을 보장하지 않습니다.
        </p>
      </section>

      {topPages.length > 0 && (
        <section className="block">
          <h2>AI가 실제로 인용한 페이지</h2>
          <p className="takeaway">
            <span className="tk">핵심</span>
            AI가 실제로 인용한 페이지 원문입니다. 어떤 글이 인용되는지 눈으로 봅니다.
          </p>
          <p className="sub">이번 주 {cat.label} 답변에 인용된 대표 페이지입니다.</p>
          <div>
            <ol className="domain-list">
              {topPages.map((p, i) => (
                <li key={p.url + i}>
                  <span className="rank num">{i + 1}</span>
                  <span className="name" style={{ fontWeight: 600 }}>
                    <a href={p.url} target="_blank" rel="noreferrer" style={{ textDecoration: "underline", textUnderlineOffset: 3 }}>
                      {p.title || p.url}
                    </a>
                    <small style={{ display: "block", color: "var(--ink-2)", fontWeight: 500 }}>{p.domain}</small>
                  </span>
                  <span className="count num">{fmt(p.responses)}회</span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}
    </>
  );
}
