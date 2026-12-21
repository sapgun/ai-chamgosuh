import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WEEK, categories, fmt, pct } from "@/lib/data";
import {
  categoryBySlug,
  industryDetail,
  industryPath,
  slugFor,
  trackingState,
} from "@/lib/atlas";
import IntelMemo from "@/components/IntelMemo";
import ShareButtons from "@/components/ShareButtons";

/** 업종별 심층 페이지: 업종마다 고유 URL·인사이트·OG 카드. 정적 생성. */

export function generateStaticParams() {
  return categories().map((c) => ({ slug: slugFor(c.key) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cat = categoryBySlug(slug);
  if (!cat) return {};
  const d = industryDetail(cat);
  const title = `${cat.label} AI 추천 출처 심층 — AI의 참고서`;
  const description = `${d.insight} 측정 주 ${WEEK} · 출처: GenRank.com`;
  const og = `/api/og?type=industry&cat=${cat.key}`;
  return {
    title,
    description,
    openGraph: { title, description, type: "website", images: [{ url: og, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [og] },
  };
}

export default async function IndustryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cat = categoryBySlug(slug);
  if (!cat) notFound();
  const d = industryDetail(cat);
  const tracking = trackingState();
  const others = categories().filter((c) => c.key !== cat.key);
  const reversal = d.reversal;

  return (
    <>
      <div className="hero hero-sub">
        <div className="hero-meta-row">
          <span className="hero-meta-item">
            업종 심층 · <span className="red">{WEEK} 주</span>
          </span>
          <span className="hero-meta-item">
            AI 6곳 · AI 1곳당 답변 {d.intel.answersPerAi}건
            {d.intel.answersPerAi <= 8 ? " (표본 작음)" : ""}
          </span>
          <span className="hero-meta-item">GenRank.com</span>
        </div>
        <h1>
          {cat.label}, AI는 뭘 보고
          <br />
          추천할까?
        </h1>
        <p className="lede industry-insight">{d.insight}</p>
        <p className="hero-meta num">
          이 업종 근거: 인용 도메인 {cat.domains.length}곳 · 브랜드 {cat.entities.length}개 ·
          최근 4주 출처-브랜드 연결 {fmt(d.intel.concentration.totalLinks)}건 · 추적{" "}
          {tracking.count}주차
        </p>
        <div className="hero-cta">
          <Link className="btn" href={`/prescription?cat=${cat.key}`}>
            {cat.label} 공략 노트 1장
          </Link>
          <Link className="text-link" href={`/explore?cat=${cat.key}`}>
            출처-브랜드 연결 탐색 →
          </Link>
          <Link className="text-link" href="/#index">
            우리 도메인 색인에서 찾기 →
          </Link>
        </div>
      </div>

      <section className="block">
        <h2>
          <span className="sec-index">편집국 메모</span>
          {cat.label} 지표 3종
        </h2>
        <IntelMemo intel={d.intel} week={WEEK} />
      </section>

      <section className="block">
        <h2>
          <span className="sec-index">AI별 편식</span>
          {cat.label}에서 AI마다 읽는 곳
        </h2>
        <p className="sub">
          이번 주 {cat.label} 답변에서 각 AI가 가장 많이 인용한 출처 타입과 도메인입니다. AI
          1곳당 답변 {d.intel.answersPerAi}건 기준이라, 표본이 작은 업종은 방향으로만 읽어주세요.
        </p>
        <div className="table-scroll">
          <table className="shake-table evidence-table">
            <thead>
              <tr>
                <th>AI</th>
                <th>답변</th>
                <th>주로 인용한 타입</th>
                <th>포털 인용</th>
                <th>최다 인용 도메인</th>
                <th>인용한 도메인 수</th>
              </tr>
            </thead>
            <tbody>
              {d.diet.map((r) => (
                <tr key={r.ai}>
                  <td>
                    <b>{r.ai}</b>
                  </td>
                  <td className="num">{r.answers}건</td>
                  <td>
                    {r.topType} <span className="num">{r.topTypeResponses}회</span>
                  </td>
                  <td className="num">{r.portalResponses}회</td>
                  <td>
                    {r.topDomain} <span className="num">{r.topDomainResponses}회</span>
                  </td>
                  <td className="num">{r.citedDomainCount}곳</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="source-note">
          측정 주 {WEEK} · 출처:{" "}
          <a href="https://www.genrank.com" target="_blank" rel="noreferrer">
            GenRank.com
          </a>
          . 한 답변이 여러 출처를 인용할 수 있어 인용 횟수 합은 답변 수를 넘을 수 있습니다.
        </p>
      </section>

      {reversal && (
        <section className="block">
          <h2>
            <span className="sec-index">순위 역전 사례</span>
            {reversal.source.label}를 끄면
          </h2>
          <p className="takeaway">
            <span className="tk">핵심</span>
            {reversal.hook}
          </p>
          <div className="table-scroll">
            <table className="shake-table evidence-table">
              <thead>
                <tr>
                  <th>브랜드</th>
                  <th>인용 출처 수 순위</th>
                  <th>인용 출처 수</th>
                  <th>{reversal.source.label} 제외 시</th>
                  <th>순위 변화</th>
                </tr>
              </thead>
              <tbody>
                {reversal.rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <b>{r.name}</b>
                    </td>
                    <td className="num">{r.beforePos}위</td>
                    <td className="num">{fmt(r.support)}</td>
                    <td className="num">
                      {fmt(r.left)}
                      {r.cut > 0 ? ` (−${fmt(r.cut)})` : ""}
                    </td>
                    <td className="num">
                      {r.afterPos === r.beforePos
                        ? "그대로"
                        : `${r.beforePos}위 → ${r.afterPos}위`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="source-note">
            인용 출처 수 = 최근 4주 출처-브랜드 인용 연결 횟수 합. 출처를 끄면 그 연결만큼
            빠진다고 가정한 민감도 탐색이며, GenRank 공식 순위가 아닙니다. 홈에서 다른 출처도
            직접 꺼볼 수 있습니다.{" "}
            <Link href={`/?cat=${cat.key}&off=${encodeURIComponent(reversal.source.id)}#reversal`}>
              이 장면 직접 눌러보기 →
            </Link>
          </p>
        </section>
      )}

      <section className="block">
        <h2>
          <span className="sec-index">공략 체크리스트</span>
          {cat.label}에서 먼저 확인할 것
        </h2>
        <ol className="checklist">
          {d.prescription.rows.map((r) => (
            <li key={r.ai}>
              <b>{r.ai} 공략 1순위: {r.domain ?? "빈자리"}</b>
              <span>{r.note}</span>
            </li>
          ))}
          {d.prescription.gap && (
            <li>
              <b>미진입 핵심 출처: {d.prescription.gap.domain}</b>
              <span>
                {d.prescription.gap.note} 경쟁사만 올라간 자리인지 먼저 확인하세요.
              </span>
            </li>
          )}
          <li>
            <b>한 채널 의존 점검</b>
            <span>
              상위 3개 출처 집중도 {pct(d.intel.concentration.top3Share)}, AI 간 공통 출처율{" "}
              {pct(d.intel.agreement.avgOverlap)}입니다. 한 곳에만 올려서는 닿지 않습니다.
            </span>
          </li>
          <li>
            <b>우리 도메인 등재 확인</b>
            <span>
              참고서 색인에서 우리 도메인과 경쟁사가 어느 AI에 몇 번 인용됐는지 원기록을
              확인하세요.
            </span>
          </li>
        </ol>
        <div className="share-row left">
          <Link className="text-link" href={`/prescription?cat=${cat.key}`}>
            공략 노트 카드로 뽑기 →
          </Link>
          <Link className="text-link" href="/#index">
            색인에서 찾아보기 →
          </Link>
        </div>
      </section>

      <section className="block">
        <h2>
          <span className="sec-index">근거</span>
          {cat.label} 상위 인용 도메인 {d.evidence.length}곳
        </h2>
        <p className="sub">
          이번 주 인용 횟수 순입니다. AI별 칸은 그 AI 답변 중 해당 도메인을 인용한 횟수입니다.
        </p>
        <div className="table-scroll">
          <table className="shake-table evidence-table">
            <thead>
              <tr>
                <th>도메인</th>
                <th>타입</th>
                <th>인용</th>
                {d.evidence[0]?.byAi.map((m) => <th key={m.ai}>{m.ai}</th>)}
              </tr>
            </thead>
            <tbody>
              {d.evidence.map((e) => (
                <tr key={e.domain}>
                  <td>
                    <b>{e.domain}</b>
                    {e.topUrl && (
                      <span className="evidence-url">{e.topUrl.title || e.topUrl.url}</span>
                    )}
                  </td>
                  <td>{e.typeLabel}</td>
                  <td className="num">
                    {fmt(e.responses)}회
                    <small className="evidence-small"> {fmt(e.questions)}개 질문</small>
                  </td>
                  {e.byAi.map((m) => (
                    <td key={m.ai} className="num">
                      {m.responses}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="source-note">
          측정 주 {WEEK} · 출처:{" "}
          <a href="https://www.genrank.com" target="_blank" rel="noreferrer">
            GenRank.com
          </a>{" "}
          · 전체 집계는 <a href="/atlas.json">JSON</a>과 <a href="/atlas.csv">CSV</a>로 받을 수
          있고, 계산식은 <Link href="/paper">방법론 페이퍼</Link>에 있습니다.
        </p>
        <ShareButtons
          text={`${cat.label} AI 추천 출처 심층: ${d.insight} AI의 참고서에서 확인하세요.`}
          url={industryPath(cat.key)}
          cardUrl={`/api/og?type=industry&cat=${cat.key}`}
          cardName={`업종심층-${cat.label}-${WEEK}.png`}
        />
      </section>

      <section className="block">
        <h2>
          <span className="sec-index">다른 업종</span>
          업종별 심층 더 보기
        </h2>
        <div className="cat-grid">
          {others.map((c) => (
            <Link key={c.key} href={industryPath(c.key)} className="cat-card">
              <div className="t">{c.label}</div>
              <div className="d">{c.nameKo}</div>
              <div className="top">
                1위 출처 <b>{c.domains[0]?.domain ?? "-"}</b>
              </div>
            </Link>
          ))}
        </div>
        <p className="source-note">
          <Link href="/#atlas">전체 데이터 지형도</Link>에서 업종 10개의 표본과 집중도를 한 번에
          비교할 수 있습니다.
        </p>
      </section>
    </>
  );
}
