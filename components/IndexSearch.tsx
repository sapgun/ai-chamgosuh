"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import ShareButtons from "@/components/ShareButtons";
import {
  searchIndex,
  indexHeadline,
  type IndexData,
  type IndexResult,
} from "@/lib/index-search";

const EXAMPLES = ["ajd.co.kr", "shopify.com", "tangem.com", "오늘의집"];

/**
 * 08 · 색인 — 책 맨 뒤 색인처럼, 우리 도메인·브랜드가
 * AI의 참고서에 등재됐는지 찾아본다. 점수·등급은 매기지 않는다.
 */
export default function IndexSearch({
  data,
  initialQuery,
}: {
  data: IndexData;
  initialQuery?: string;
}) {
  const [input, setInput] = useState(initialQuery ?? "");
  const [submitted, setSubmitted] = useState<string | null>(initialQuery ?? null);
  const [fallbackCat, setFallbackCat] = useState(data.categories[0]?.key ?? "");
  const resultRef = useRef<HTMLDivElement>(null);

  const result: IndexResult | null = useMemo(
    () => (submitted ? searchIndex(data, submitted) : null),
    [data, submitted]
  );

  // 결과 공유 URL(?q=...#index) 동기화. 공유 링크를 열면 같은 항목이 열린다.
  useEffect(() => {
    if (!submitted) return;
    const url = new URL(window.location.href);
    url.searchParams.set("q", submitted);
    url.hash = "index";
    window.history.replaceState(null, "", url.toString());
  }, [submitted]);

  const submit = (q: string) => {
    const v = q.trim();
    if (!v) return;
    setInput(v);
    setSubmitted(v);
    requestAnimationFrame(() => {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  };

  const shareUrl = submitted ? `/?q=${encodeURIComponent(submitted)}#index` : "/#index";
  const shareText = submitted
    ? `${indexHeadline(data, submitted)} (측정 주 ${data.week} · 출처: GenRank.com)`
    : "우리 도메인이 AI의 참고서에 등재됐는지 찾아보기";

  return (
    <section className="block index-block" id="index">
      <h2>
        <span className="sec-index">08 · 색인</span>참고서 색인에서 찾아보기
      </h2>
      <p className="takeaway">
        <span className="tk">핵심</span>
        우리 도메인이나 브랜드가 AI의 참고서에 등재됐는지, 등재됐다면 어느 업종에서 어느 AI가
        인용하는지 확인합니다.
      </p>
      <p className="sub">
        책 맨 뒤 색인처럼 찾아봅니다. 사이트 주소나 브랜드명을 넣으면 이번 주 측정에서 AI
        답변 출처로 인용됐는지 대조합니다. 임의의 점수는 매기지 않습니다. 우리 브랜드와 경쟁사가 어느 출처에 등재되고, 어떤 AI에 몇 번
        인용됐는지 원기록만 보여줍니다.
      </p>

      <form
        className="index-form"
        onSubmit={(e) => {
          e.preventDefault();
          submit(input);
        }}
      >
        <label className="index-label" htmlFor="index-q">
          도메인 또는 브랜드명
        </label>
        <div className="index-row">
          <input
            id="index-q"
            className="index-input"
            type="text"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="예: myshop.co.kr 또는 브랜드명"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button className="btn" type="submit">
            색인에서 찾기
          </button>
        </div>
        <div className="index-examples">
          <span className="index-examples-label">예시로 눌러보기</span>
          {EXAMPLES.map((ex) => (
            <button key={ex} type="button" className="chip index-chip" onClick={() => submit(ex)}>
              {ex}
            </button>
          ))}
        </div>
      </form>

      <div ref={resultRef} aria-live="polite">
        {result && (
          <div className="index-result">
            {result.kind === "domain" && <DomainEntry data={data} result={result} onPick={submit} />}
            {result.kind === "brand" && <BrandEntry data={data} result={result} onPick={submit} />}
            {result.kind === "suggestions" && (
              <div className="index-entry">
                <div className="index-stamp faint">가까운 항목</div>
                <p className="index-lede">
                  “{result.query}”와 정확히 일치하는 항목은 없습니다. 색인에서 가까운 항목을
                  찾았습니다.
                </p>
                <div className="index-suggest">
                  {result.domains.map((d) => (
                    <button key={d.domain} className="chip index-chip" onClick={() => submit(d.domain)}>
                      {d.domain} · {d.catResponses}회
                    </button>
                  ))}
                  {result.brands.map((b) => (
                    <button
                      key={`${b.catKey}-${b.name}`}
                      className="chip index-chip"
                      onClick={() => submit(b.name)}
                    >
                      {b.name} · {b.catLabel} {b.rank}위
                    </button>
                  ))}
                </div>
              </div>
            )}
            {result.kind === "not-listed" && (
              <div className="index-entry">
                <div className="index-stamp out">참고서 밖</div>
                <p className="index-lede">
                  <b>{result.query}</b>는 현재 10개 업종 AI 상위 인용 출처에 미등재입니다. AI의
                  참고서 밖에 있다는 뜻입니다. 이번 주 측정에서 AI 답변 출처로 잡히지 않았거나,
                  상위 인용 목록 아래에 있습니다.
                </p>
                <p className="index-note">
                  색인 수록 범위: 업종 10개 인용 도메인 {data.domainCount}곳, 브랜드{" "}
                  {data.brandCount}개, 전체 출처 상위 50곳 (측정 주 {data.week} · 출처:
                  GenRank.com). 미등재는 나쁘다는 판정이 아니라, 아직 AI가 인용하는 목록에 없다는
                  기록입니다.
                </p>
                <div className="index-fallback">
                  <div className="index-fallback-head">
                    대신, 우리 업종에서 AI가 실제로 참고하는 출처부터 보세요.
                  </div>
                  <div className="chips index-fallback-chips" role="tablist" aria-label="업종 선택">
                    {data.categories.map((c) => (
                      <button
                        key={c.key}
                        role="tab"
                        aria-selected={fallbackCat === c.key}
                        className={`chip ${fallbackCat === c.key ? "on" : ""}`}
                        onClick={() => setFallbackCat(c.key)}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                  {data.categories
                    .filter((c) => c.key === fallbackCat)
                    .map((c) => (
                      <div key={c.key}>
                        <ol className="domain-list index-top-list">
                          {c.topDomains.map((d, i) => (
                            <li key={d.domain}>
                              <span className={`rank num ${i < 3 ? "top" : ""}`}>{i + 1}</span>
                              <button className="index-domain-link" onClick={() => submit(d.domain)}>
                                {d.domain}
                              </button>
                              <span className="count num">
                                {d.responses}회<small>AI {d.models}곳 인용</small>
                              </span>
                            </li>
                          ))}
                        </ol>
                        <div className="index-actions">
                          <Link className="text-link" href={`/prescription?cat=${c.key}`}>
                            {c.label} 공략 노트 보기 →
                          </Link>
                          <Link className="text-link" href={`/explore?cat=${c.key}`}>
                            출처 연결 들여다보기 →
                          </Link>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}
            <ShareButtons
              text={shareText}
              url={shareUrl}
              cardUrl={`/api/og?type=index&q=${encodeURIComponent(submitted ?? "")}`}
              cardName="ai-chamgosuh-index.png"
            />
          </div>
        )}
      </div>

      <p className="source-note">
        측정 주 {data.week} · 출처:{" "}
        <a href="https://www.genrank.com" target="_blank" rel="noreferrer">
          GenRank.com
        </a>
        . 색인은 주간 스냅샷 대조 결과이며 실시간 조회가 아닙니다. 매칭 규칙과 수록 범위는{" "}
        <Link href="/paper">방법론 페이퍼</Link>에 공개했습니다.
      </p>
    </section>
  );
}

function DomainEntry({
  data,
  result,
  onPick,
}: {
  data: IndexData;
  result: Extract<IndexResult, { kind: "domain" }>;
  onPick: (q: string) => void;
}) {
  const e = result.entry;
  const aiTotals = new Map<string, number>();
  for (const h of e.hits) {
    for (const m of h.byModel) aiTotals.set(m.name, (aiTotals.get(m.name) ?? 0) + m.responses);
  }
  const aiRows = [...aiTotals.entries()].sort((a, b) => b[1] - a[1]);
  const maxAi = Math.max(1, ...aiRows.map(([, v]) => v));
  return (
    <div className="index-entry">
      <div className="index-stamp in">색인 등재</div>
      <div className="index-name num">{e.domain}</div>
      <p className="index-lede">
        이번 주 {e.hits.length > 0 ? `${e.hits.map((h) => h.catLabel).join(", ")} 업종에서 총 ${e.catResponses}회` : "전체 출처 지형에서"}{" "}
        인용됐습니다.
        {e.overallResponses !== null &&
          ` 전체 AI 답변 기준으로는 ${e.overallResponses.toLocaleString("ko-KR")}회, ${e.overallQuestions?.toLocaleString("ko-KR")}개 질문에서 인용됐습니다.`}
      </p>
      {e.hits.length > 0 && (
        <div className="table-scroll">
          <table className="shake-table index-table">
            <thead>
              <tr>
                <th>업종</th>
                <th>인용</th>
                <th>질문</th>
                <th>인용한 AI</th>
              </tr>
            </thead>
            <tbody>
              {e.hits.map((h) => (
                <tr key={h.catKey}>
                  <td>
                    <Link href={`/explore?cat=${h.catKey}`}>{h.catLabel}</Link>
                  </td>
                  <td className="num">{h.responses}회</td>
                  <td className="num">{h.questions}개</td>
                  <td>{h.byModel.map((m) => `${m.name} ${m.responses}회`).join(" · ") || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {aiRows.length > 0 && (
        <div className="index-ai">
          <div className="index-subhead">어느 AI가 인용하나 (10개 업종 합산)</div>
          {aiRows.map(([name, v]) => (
            <div className="index-ai-row" key={name}>
              <span className="index-ai-name">{name}</span>
              <span className="index-ai-bar">
                <span style={{ transform: `scaleX(${v / maxAi})` }} />
              </span>
              <span className="index-ai-val num">{v}회</span>
            </div>
          ))}
        </div>
      )}
      {e.linkedBrands.length > 0 && (
        <div className="index-linked">
          <div className="index-subhead">이 출처와 연결된 브랜드 (최근 4주 인용 연결)</div>
          <div className="index-suggest">
            {e.linkedBrands.map((b) => (
              <button
                key={`${b.catLabel}-${b.name}`}
                className="chip index-chip"
                onClick={() => onPick(b.name)}
              >
                {b.name} · {b.catLabel} {b.answers}건
              </button>
            ))}
          </div>
        </div>
      )}
      {result.related.length > 0 && (
        <p className="index-note">
          하위 도메인 등재 항목:{" "}
          {result.related.map((d, i) => (
            <span key={d.domain}>
              {i > 0 && ", "}
              <button className="index-inline-link" onClick={() => onPick(d.domain)}>
                {d.domain}
              </button>{" "}
              {d.catResponses}회
            </span>
          ))}
        </p>
      )}
      <p className="index-note">
        인용 횟수는 이번 주({data.week}) AI 답변 기준입니다. 연결 브랜드는 최근 4주 인용 연결
        기준 추정치입니다.
      </p>
    </div>
  );
}

function BrandEntry({
  data,
  result,
  onPick,
}: {
  data: IndexData;
  result: Extract<IndexResult, { kind: "brand" }>;
  onPick: (q: string) => void;
}) {
  const e = result.entry;
  const maxSource = Math.max(1, ...e.topSources.map((s) => s.answers));
  return (
    <div className="index-entry">
      <div className="index-stamp in">색인 등재</div>
      <div className="index-name">{e.name}</div>
      <p className="index-lede">
        {e.catLabel} 업종 GenRank 공식 순위 <b>{e.rank}위</b>입니다. 최근 4주 인용 연결{" "}
        {e.support}건이 이 브랜드와 연결돼 있습니다. 아래 출처들이 그 근거입니다.
      </p>
      {e.topSources.length > 0 && (
        <div className="index-ai">
          <div className="index-subhead">연결된 출처 (최근 4주 인용 연결)</div>
          {e.topSources.map((s) => (
            <div className="index-ai-row" key={s.domain}>
              <button className="index-ai-name index-inline-link" onClick={() => onPick(s.domain)}>
                {s.domain}
              </button>
              <span className="index-ai-bar">
                <span style={{ transform: `scaleX(${s.answers / maxSource})` }} />
              </span>
              <span className="index-ai-val num">{s.answers}건</span>
            </div>
          ))}
        </div>
      )}
      {e.mentions && (
        <div className="table-scroll">
          <table className="shake-table index-table">
            <thead>
              <tr>
                <th>AI</th>
                <th>언급 (최근 4주)</th>
              </tr>
            </thead>
            <tbody>
              {e.mentions.map((m) => (
                <tr key={m.ai}>
                  <td>{m.ai}</td>
                  <td className="num">
                    {m.mentions}회 / {m.trials}회 시도
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="index-actions">
        <Link className="text-link" href={`/explore?cat=${e.catKey}`}>
          {e.catLabel} 출처 연결 들여다보기 →
        </Link>
        <Link className="text-link" href={`/prescription?cat=${e.catKey}`}>
          {e.catLabel} 공략 노트 보기 →
        </Link>
      </div>
      {result.others.length > 0 && (
        <p className="index-note">
          같은 이름의 다른 업종 등재:{" "}
          {result.others.map((b) => `${b.catLabel} ${b.rank}위`).join(", ")}
        </p>
      )}
      <p className="index-note">
        순위는 GenRank 공식 순위(측정 주 {data.week}), 인용 연결은 최근 4주 기준 추정치입니다.
        순위는 품질·판매 순위가 아닙니다.
      </p>
    </div>
  );
}
