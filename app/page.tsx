import type { Metadata } from "next";
import Link from "next/link";
import {
  WEEK,
  categories,
  categoryIntels,
  dietRows,
  fmt,
  pct,
  prescriptions,
  regional,
  reversalData,
  reversalState,
  indexData,
  topDomains,
  weeklyDiff,
  TYPE_NAMES,
  TYPE_COLORS,
} from "@/lib/data";
import Reversal from "@/components/Reversal";
import IndexSearch from "@/components/IndexSearch";
import { indexHeadline } from "@/lib/index-search";
import PrescriptionCard from "@/components/Prescription";
import Motion from "@/components/Motion";
import { RegionMap, TakeawayFig, Waffle } from "@/components/Figures";
import {
  atlasData,
  categoryEvidence,
  industryPath,
  overallEvidence,
  trackingState,
} from "@/lib/atlas";
import { EDITORIAL_NOTES } from "@/lib/notes";

/** 역전 상태 공유 URL(?cat=&off=)이면 그 장면의 훅 문장과 OG 카드가 뜬다. */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string; off?: string; q?: string }>;
}): Promise<Metadata> {
  const { cat, off, q } = await searchParams;
  if (q) {
    const headline = indexHeadline(indexData(), q);
    const title = `${headline} — AI의 참고서 색인`;
    const description = `우리 도메인이 AI의 참고서에 등재됐는지 찾아보세요. 측정 주 ${WEEK} · 출처: GenRank.com`;
    const og = `/api/og?type=index&q=${encodeURIComponent(q)}`;
    return {
      title,
      description,
      openGraph: { title, description, type: "website", images: [{ url: og, width: 1200, height: 630 }] },
      twitter: { card: "summary_large_image", title, description, images: [og] },
    };
  }
  if (!cat && !off) return {};
  const state = reversalState(cat, off);
  if (!state) return {};
  const title = `${state.hook} — AI의 참고서`;
  const description = `출처 하나를 끄면 AI 추천 순위가 어떻게 흔들리는지 직접 눌러보세요. 측정 주 ${WEEK} · 출처: GenRank.com`;
  const og = `/api/og?type=reversal&cat=${state.cat.key}&off=${encodeURIComponent(state.source.id)}`;
  return {
    title,
    description,
    openGraph: { title, description, type: "website", images: [{ url: og, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [og] },
  };
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string; off?: string; q?: string }>;
}) {
  const { cat: initialCat, off: initialOff, q: initialQuery } = await searchParams;
  const intels = categoryIntels();
  const diet = dietRows();
  const domains = topDomains(10);
  const cats = categories();
  const naver = diet.find((d) => d.name === "네이버 AI 브리핑");
  const chatgpt = diet.find((d) => d.name === "ChatGPT");
  const totalAnswers = diet.reduce((a, d) => a + d.answers, 0);
  const regions = regional();
  const diff = weeklyDiff();
  const atlas = atlasData();
  const tracking = trackingState();
  const overallEv = overallEvidence(10);

  return (
    <>
      <Motion />
      <div className="hero">
        <div className="hero-meta-row">
          <span className="hero-meta-item">
            <span className="hero-meta-optional">주간 측정 </span>
            <span className="red">{WEEK} 주</span>
          </span>
          <span className="hero-meta-item">
            AI 6곳 · <span className="hero-meta-optional">답변 </span>
            {fmt(totalAnswers)}건
          </span>
          <span className="hero-meta-item">GenRank.com</span>
        </div>
        <p className="scale-bar num">
          AI {atlas.aiCount}곳 · 답변 {fmt(atlas.totalAnswers)}건 전수 집계 · 업종{" "}
          {atlas.categoryCount}개 · 추적 {tracking.count}주차({WEEK} 주) ·{" "}
          <a href="#atlas">데이터 지형도</a> · <Link href="/paper">방법론 페이퍼</Link> ·{" "}
          <a
            href="https://github.com/sapgun/ai-chamgosuh"
            target="_blank"
            rel="noreferrer"
          >
            수집기 코드
          </a>
        </p>
        <div className="hero-grid">
          <h1>
            AI는 뭘 보고
            <br />
            <span className="hl">우리 브랜드</span>를 추천할까?
          </h1>
          <div className="hero-side">
            <p className="lede">
              ChatGPT, Claude, Gemini, 네이버 AI까지 6개 AI가 브랜드를 추천할 때 실제로 인용한
              출처를 역추적했습니다. <b>순위표 대신, 그 순위를 만든 출처 목록을 봅니다.</b> AI마다
              참고하는 매체가 다릅니다. 지금 우리 브랜드가 들어가야 할 출처부터 확인하세요.
            </p>
            <div className="hero-cta">
              <a className="btn" href="#reversal">
                출처 하나 꺼보기
              </a>
              <Link className="text-link" href="/quiz">
                30초 출처 퀴즈 →
              </Link>
            </div>
          </div>
        </div>
        <nav className="takeaway-index" aria-label="이번 호 핵심 3가지">
          <div className="ti-head">
            <span className="ti-head-main">이번 호 핵심 3가지</span>
            <span className="ti-head-sub">사장님·마케터가 먼저 볼 것</span>
          </div>
          <div className="ti-items">
            <a className="ti-item" href="#categories">
              <span className="ti-no num">01</span>
              <span className="ti-body">
                <b>내 업종 순위를 만든 출처</b>
                <span>AI 추천 뒤에서 실제로 인용되는 사이트가 어딘지 업종별로 확인합니다.</span>
              </span>
              <TakeawayFig kind="sources" />
              <span className="ti-arrow" aria-hidden="true">→</span>
            </a>
            <a className="ti-item" href="#reversal">
              <span className="ti-no num">02</span>
              <span className="ti-body">
                <b>출처가 사라지면 흔들리는 브랜드</b>
                <span>네이버 블로그 하나를 끄면 누가 떨어지는지 직접 눌러봅니다.</span>
              </span>
              <TakeawayFig kind="reversal" />
              <span className="ti-arrow" aria-hidden="true">→</span>
            </a>
            <a className="ti-item" href="#prescription">
              <span className="ti-no num">03</span>
              <span className="ti-body">
                <b>AI별 채널 우선순위 요점 정리 1장</b>
                <span>ChatGPT·네이버 AI·Gemini마다 어디에 올려야 닿는지 뽑아드립니다.</span>
              </span>
              <TakeawayFig kind="prescription" />
              <span className="ti-arrow" aria-hidden="true">→</span>
            </a>
          </div>
        </nav>
        <div className="stat-strip">
          <div className="stat">
            <div className="k">이번 주 AI 답변</div>
            <div className="v num">
              <span data-count={totalAnswers}>{fmt(totalAnswers)}</span>건
            </div>
            <div className="d">실제 AI 답변 {fmt(totalAnswers)}건을 전수 집계한 수치입니다</div>
          </div>
          <div className="stat">
            <div className="k">가장 많이 인용된 출처</div>
            <div className="v num">
              <span data-count={domains[0]?.responses ?? 0}>{fmt(domains[0]?.responses ?? 0)}</span>회
            </div>
            <div className="d">{domains[0]?.domain}, 6개 AI 합산 최다 인용 출처입니다</div>
          </div>
          <div className="stat">
            <div className="k">포털 인용 비율</div>
            <div className="v num">
              {naver ? pct(naver.topShare) : "-"}
              <span className="vs">VS</span>
              {chatgpt ? pct(chatgpt.shares.find((s) => s.type === "portal")?.share ?? 0) : "-"}
            </div>
            <div className="d">네이버 AI는 자사 포털을, ChatGPT는 포털 밖 출처를 봅니다. 한 채널만 공략하면 절반의 AI 추천을 놓칩니다</div>
          </div>
        </div>
      </div>

      <Reversal
        data={reversalData()}
        intels={intels}
        week={WEEK}
        initialKey={initialCat}
        initialOff={initialOff}
      />

      <section className="block" id="prescription">
        <h2><span className="sec-index">02 · 공략 노트</span>우리 업종 공략 노트</h2>
        <p className="takeaway">
          <span className="tk">핵심</span>
          업종을 고르면 AI별로 어디에 올려야 추천에 닿는지, 미진입 핵심 출처까지 1장으로 가져갑니다.
        </p>
        <p className="sub">
          AI 추천을 따내려면 어디에 올려야 할까요. 업종을 고르면 AI별 공략 1순위 출처와 미진입
          핵심 출처를 1장 카드로 뽑아드립니다.
        </p>
        <PrescriptionCard items={prescriptions()} week={WEEK} initialKey="services-home-remodeling" />
      </section>

      <section className="block" id="diet">
        <h2><span className="sec-index">03 · 편식</span>AI별 편식 성적표</h2>
        <p className="takeaway">
          <span className="tk">핵심</span>
          네이버 AI의 포털 인용은 {naver ? pct(naver.topShare) : "-"}, ChatGPT는{" "}
          {chatgpt ? pct(chatgpt.shares.find((s) => s.type === "portal")?.share ?? 0) : "-"}입니다.
          한 채널만 공략하면 절반의 AI 추천을 놓칩니다.
        </p>
        <p className="sub">
          같은 질문을 받아도 AI마다 참고하는 출처가 다릅니다. 먼저 포털 인용 비율만 그림으로
          비교합니다.
        </p>
        <p className="fig-caption diet-caption">
          읽는 법: 점 100개가 그 AI 답변 100건, 초록 점이 포털(네이버·구글 등)을 인용한
          답변입니다. 포털 인용이 많은 AI부터 놓았습니다.
        </p>
        <div className="diet-waffles">
          {[...diet]
            .map((d) => ({
              ...d,
              portalShare: d.shares.find((x) => x.type === "portal")?.share ?? 0,
            }))
            .sort((a, b) => b.portalShare - a.portalShare)
            .map((d) => (
              <div className="diet-waffle" key={d.modelId}>
                <div className="dw-head">
                  <span className="ai">{d.name}</span>
                  <span className="dw-pct num">{pct(d.portalShare)}</span>
                </div>
                <Waffle share={d.portalShare} color={TYPE_COLORS.portal} />
                <div className="dw-sub num">포털 인용 · 답변 {fmt(d.answers)}건 기준</div>
              </div>
            ))}
        </div>
        <p className="fig-caption diet-caption">
          아래는 출처 타입 전체 구성입니다. 막대 한 칸이 그 AI 답변 중 해당 타입을 인용한
          비율이고, 10% 이상인 칸에는 비율을 직접 적었습니다.
        </p>
        <div>
          {diet.map((d) => (
            <div className="diet-row" key={d.modelId}>
              <div className="diet-head">
                <span className="ai">{d.name}</span>
                <span className="verdict">
                  주로 <b>{d.topType}</b> {pct(d.topShare)} · 출처 인용률 {pct(d.citedRate)}
                </span>
              </div>
              <div className="stack" role="img" aria-label={`${d.name} 출처 타입 비율`}>
                {d.shares.map((s) => (
                  <div
                    key={s.type}
                    className="stack-seg num"
                    style={{ width: `${Math.min(100, s.share * 100)}%`, background: s.color }}
                    title={`${s.label} ${pct(s.share, 1)}`}
                  >
                    {s.share >= 0.1 ? pct(s.share) : ""}
                  </div>
                ))}
              </div>
            </div>
          ))}
          <div className="legend">
            {Object.entries(TYPE_NAMES).map(([type, label]) => (
              <span key={type}>
                <span className="dot" style={{ background: TYPE_COLORS[type] }} />
                {label}
              </span>
            ))}
          </div>
        </div>
        <details className="evidence">
          <summary>
            근거 {fmt(atlas.totalAnswers)}건 보기 — AI별 답변 수와 출처 인용률
          </summary>
          <div className="table-scroll">
            <table className="shake-table evidence-table">
              <thead>
                <tr>
                  <th>AI</th>
                  <th>답변</th>
                  <th>출처 인용률</th>
                  <th>포털 인용</th>
                  <th>주로 인용한 타입</th>
                </tr>
              </thead>
              <tbody>
                {atlas.ais.map((a) => (
                  <tr key={a.name}>
                    <td>
                      <b>{a.name}</b>
                    </td>
                    <td className="num">{fmt(a.answers)}건</td>
                    <td className="num">{pct(a.citedRate, 1)}</td>
                    <td className="num">{pct(a.portalShare, 1)}</td>
                    <td>
                      {a.topType} <span className="num">{pct(a.topShare)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="fig-caption">
            전체 답변 {fmt(atlas.totalAnswers)}건 중 출처가 인용된 답변은{" "}
            {fmt(atlas.citedAnswers)}건({pct(atlas.citedRate, 1)})입니다. 타입별 인용 합계는{" "}
            {atlas.typeTotals
              .slice(0, 4)
              .map((t) => `${t.label} ${fmt(t.responses)}회`)
              .join(", ")}{" "}
            순입니다.
          </p>
        </details>
        <p className="source-note">
          측정 주 {WEEK} · 출처:{" "}
          <a href="https://www.genrank.com" target="_blank" rel="noreferrer">
            GenRank.com
          </a>
          . 한 답변이 여러 타입을 인용할 수 있어 합계는 100%를 넘을 수 있습니다.
        </p>
      </section>

      <section className="block" id="region">
        <h2><span className="sec-index">04 · 지역</span>해운대에서 AI에게 물어보면</h2>
        <p className="takeaway">
          <span className="tk">핵심</span>
          해운대 같은 지역 질문은 전국 순위와 다르게 움직입니다. 동네 가게 추천은 이 답변에서
          갈립니다.
        </p>
        <p className="sub">
          지역 질문은 전국 순위와 다르게 움직입니다. 해운대·부산 질문에 6개 AI가 실제로 뭐라고
          답했는지, 어디를 인용했는지 봅니다.
        </p>
        <RegionMap regions={regions} />
        <div className="region-grid">
          {regions.map((r, i) => (
            <article key={r.label} className="card region-card">
              <div className="region-q">
                <span className="region-no num">{i + 1}</span>“{r.question}”
              </div>
              {r.consensus && (
                <p className="region-consensus">
                  AI 6곳이 전부 <b>{r.consensus}</b>를 언급했습니다.
                </p>
              )}
              <ol className="region-list">
                {r.topEntities.map((e) => (
                  <li key={e.name}>
                    <span className="name">{e.name}</span>
                    <span className="count num">AI {e.models}/6곳</span>
                  </li>
                ))}
              </ol>
              <p className="region-domains">
                인용 출처{" "}
                {r.topDomains.map((d) => (
                  <span key={d.domain} className="region-domain num">
                    {d.domain} {d.count}회
                  </span>
                ))}
              </p>
            </article>
          ))}
        </div>
        <p className="source-note">
          측정 주 {WEEK} · 출처:{" "}
          <a href="https://www.genrank.com" target="_blank" rel="noreferrer">
            GenRank.com
          </a>
          . 지역 질문 1개에 대한 6개 AI 답변 기준입니다.
        </p>
      </section>

      <section className="block" id="diff">
        <h2><span className="sec-index">05 · 변동</span>지난주 대비 출처 변동</h2>
        <p className="takeaway">
          <span className="tk">핵심</span>
          AI가 참고하는 출처가 주마다 어떻게 바뀌는지 추적합니다. 공략처는 고정돼 있지 않습니다.
        </p>
        {diff ? (
          <>
            <p className="sub">
              {diff.prevWeek} 주에서 {diff.week} 주로, 인용이 가장 늘고 준 출처입니다.
            </p>
            <div>
              <ol className="domain-list">
                {diff.risers.map((r) => (
                  <li key={r.domain}>
                    <span className="name">{r.domain}</span>
                    <span className="count num">
                      {fmt(r.now)}회 <span className="delta-up">▲{fmt(r.delta)}</span>
                    </span>
                  </li>
                ))}
                {diff.fallers.map((r) => (
                  <li key={r.domain}>
                    <span className="name">{r.domain}</span>
                    <span className="count num">
                      {fmt(r.now)}회 <span className="delta-down">▼{fmt(-r.delta)}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </>
        ) : (
          <div className="empty-note">
            첫 측정 주({WEEK}) 데이터입니다. 다음 주 측정이 쌓이면 출처 인용이 어떻게 움직였는지
            여기서 비교합니다.
          </div>
        )}
        <p className="tracking-line num">
          추적 상태: 스냅샷 {tracking.count}개({tracking.weeks.join(", ")}) · 다음 측정 주{" "}
          {tracking.nextWeek} 주 수집 예정 · 수집기는 매주 돌아 스냅샷을 쌓고, 2개 이상이면 위
          변동 비교가 자동으로 켜집니다.
        </p>
        <div className="editorial-notes">
          <h3 className="notes-head">편집국 주간 변화 노트</h3>
          {EDITORIAL_NOTES.map((n) => (
            <article key={n.week} className="note-item">
              <p className="note-meta num">{n.week} 주 관측</p>
              <h4>{n.title}</h4>
              {n.body.map((p) => (
                <p key={p.slice(0, 24)}>{p}</p>
              ))}
            </article>
          ))}
        </div>
        <p className="source-note">
          출처:{" "}
          <a href="https://www.genrank.com" target="_blank" rel="noreferrer">
            GenRank.com
          </a>
        </p>
      </section>

      <section className="block" id="domains">
        <h2><span className="sec-index">06 · 핵심 출처</span>AI 6곳이 가장 자주 펼치는 1면 출처</h2>
        <p className="takeaway">
          <span className="tk">핵심</span>
          6개 AI가 공통으로 인용하는 출처 목록입니다. 추천 경쟁은 여기서 출발합니다.
        </p>
        <p className="sub">
          이번 주 전체 답변에서 가장 많이 인용된 도메인입니다. 상위 3곳이 상위 10곳 인용의{" "}
          {pct(
            domains.slice(0, 3).reduce((a, d) => a + d.responses, 0) /
              Math.max(1, domains.reduce((a, d) => a + d.responses, 0))
          )}
          를 차지합니다. 이름 아래 막대는 1위 대비 인용 규모입니다.
        </p>
        <div>
          <ol className="domain-list">
            {domains.map((d, i) => (
              <li key={d.domain}>
                <span className={`rank num ${i < 3 ? "top" : ""}`}>{i + 1}</span>
                <span className="name">
                  {d.domain}
                  <span className="tag" style={{ marginLeft: 8, background: `color-mix(in srgb, ${d.color} 16%, transparent)`, color: d.color }}>
                    {d.typeLabel}
                  </span>
                  <span className="domain-bar" aria-hidden="true">
                    <span
                      style={{
                        transform: `scaleX(${d.responses / Math.max(1, domains[0]?.responses ?? 1)})`,
                        background: d.color,
                      }}
                    />
                  </span>
                </span>
                <span className="count num">
                  {fmt(d.responses)}회
                  <small>{fmt(d.questions)}개 질문</small>
                </span>
              </li>
            ))}
          </ol>
        </div>
        <details className="evidence">
          <summary>
            근거 {fmt(atlas.top50Responses)}회 보기 — 상위 10곳의 AI별 인용 횟수
          </summary>
          <div className="table-scroll">
            <table className="shake-table evidence-table">
              <thead>
                <tr>
                  <th>도메인</th>
                  <th>인용</th>
                  {overallEv[0]?.byAi.map((m) => <th key={m.ai}>{m.ai}</th>)}
                </tr>
              </thead>
              <tbody>
                {overallEv.map((e) => (
                  <tr key={e.domain}>
                    <td>
                      <b>{e.domain}</b>
                    </td>
                    <td className="num">{fmt(e.responses)}회</td>
                    {e.byAi.map((m) => (
                      <td key={m.ai} className="num">
                        {fmt(m.responses)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="fig-caption">
            전체 상위 50개 도메인 인용 합계 {fmt(atlas.top50Responses)}회 중 1위 한 곳이{" "}
            {pct(atlas.top1ShareOfTop50)}, 상위 3곳이 {pct(atlas.top3ShareOfTop50)}, 상위 10곳이{" "}
            {pct(atlas.top10ShareOfTop50)}를 차지합니다.
          </p>
        </details>
        <p className="source-note">
          측정 주 {WEEK} · 출처:{" "}
          <a href="https://www.genrank.com" target="_blank" rel="noreferrer">
            GenRank.com
          </a>
        </p>
      </section>

      <section className="block" id="categories">
        <h2><span className="sec-index">07 · 업종</span>업종별로 들여다보기</h2>
        <p className="takeaway">
          <span className="tk">핵심</span>
          우리 업종만 골라 출처와 브랜드가 어떻게 연결됐는지 깊게 파봅니다.
        </p>
        <p className="sub">
          업종을 고르면 어떤 출처가 어떤 브랜드 추천에 연결됐는지, 그 출처가 사라지면 누가 흔들리는지
          볼 수 있습니다.
        </p>
        <div className="cat-grid">
          {cats.map((c) => {
            const intel = intels.find((i) => i.key === c.key);
            const ac = atlas.cats.find((a) => a.key === c.key);
            return (
              <div key={c.key} className="cat-card">
                <Link href={industryPath(c.key)} className="cat-card-main">
                  <div className="t">{c.label} 심층 →</div>
                  <div className="d">{c.nameKo}</div>
                  <div className="top">
                    1위 출처 <b>{c.domains[0]?.domain ?? "-"}</b>
                  </div>
                  {ac && <p className="cat-insight">{ac.insight}</p>}
                  {intel && (
                    <div className="cat-intel num">
                      <span>
                        집중도 <b>{pct(intel.concentration.top3Share)}</b>
                      </span>
                      <span>
                        AI 간 공통 출처율 <b>{pct(intel.agreement.avgOverlap)}</b>
                      </span>
                      {intel.mostVulnerable && (
                        <span>
                          이탈 리스크 <b>{pct(intel.mostVulnerable.dependence)}</b>
                        </span>
                      )}
                    </div>
                  )}
                </Link>
                <div className="cat-card-links">
                  <Link href={`/explore?cat=${c.key}`}>연결 탐색</Link>
                  <Link href={`/prescription?cat=${c.key}`}>공략 노트</Link>
                </div>
              </div>
            );
          })}
        </div>
        <p className="source-note">
          집중도 = 최근 4주 출처-브랜드 연결 중 상위 3개 출처 점유율, AI 간 공통 출처율 = AI 6곳이 공통으로 인용한 출처 비율의 평균, 출처 이탈 리스크 = 상위 브랜드의 1위 출처 의존도 최고치. 업종을 누르면 계산 방식과 함께
          자세히 봅니다.
        </p>
        <div className="share-row left">
          <Link className="text-link" href="/quiz">
            30초 출처 퀴즈 해보기 →
          </Link>
        </div>
      </section>

      <section className="block" id="atlas">
        <h2>
          <span className="sec-index">부록 · 데이터 지형도</span>
          대표 예시 뒤의 전체 지형
        </h2>
        <p className="takeaway">
          <span className="tk">핵심</span>
          이 지면의 예시는 AI {atlas.aiCount}곳 답변 {fmt(atlas.totalAnswers)}건 전수 집계에서
          뽑았습니다. 전체 분포를 그대로 공개합니다.
        </p>
        <p className="sub num">
          측정 주 {WEEK} · 답변 {fmt(atlas.totalAnswers)}건 중 출처 인용{" "}
          {fmt(atlas.citedAnswers)}건({pct(atlas.citedRate, 1)}) · 업종 패널{" "}
          {atlas.categoryCount}개 · 색인 수록 도메인 {fmt(atlas.domainPool)}곳 · 브랜드{" "}
          {fmt(atlas.brandPool)}개 · 최근 4주 출처-브랜드 연결 {fmt(atlas.linkTotal)}건 · 추적{" "}
          {tracking.count}주차. 집계 파일은 <a href="/atlas.json">JSON</a>과{" "}
          <a href="/atlas.csv">CSV</a>로 받을 수 있습니다.
        </p>
        <div className="table-scroll">
          <table className="shake-table evidence-table">
            <thead>
              <tr>
                <th>업종</th>
                <th>AI 1곳당 답변</th>
                <th>인용 도메인</th>
                <th>브랜드</th>
                <th>연결(4주)</th>
                <th>1위 출처</th>
                <th>집중도</th>
                <th>공통 출처율</th>
              </tr>
            </thead>
            <tbody>
              {atlas.cats.map((c) => (
                <tr key={c.key}>
                  <td>
                    <Link href={industryPath(c.key)}>
                      <b>{c.label}</b>
                    </Link>
                  </td>
                  <td className="num">{c.answersPerAi}건</td>
                  <td className="num">{c.domainCount}곳</td>
                  <td className="num">{c.brandCount}개</td>
                  <td className="num">{fmt(c.linkCount)}건</td>
                  <td>{c.topDomain}</td>
                  <td className="num">{pct(c.concentrationTop3)}</td>
                  <td className="num">{pct(c.agreementAvg)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {cats.map((c) => {
          const ev = categoryEvidence(c, 5);
          const ac = atlas.cats.find((a) => a.key === c.key);
          return (
            <details className="evidence" key={c.key}>
              <summary>
                {c.label} 근거 {ac ? fmt(ac.linkCount) : ""}건 보기 — 상위 인용 도메인과 AI별
                인용
              </summary>
              <div className="table-scroll">
                <table className="shake-table evidence-table">
                  <thead>
                    <tr>
                      <th>도메인</th>
                      <th>인용</th>
                      {ev[0]?.byAi.map((m) => <th key={m.ai}>{m.ai}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {ev.map((e) => (
                      <tr key={e.domain}>
                        <td>
                          <b>{e.domain}</b>
                        </td>
                        <td className="num">{fmt(e.responses)}회</td>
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
              <p className="fig-caption">
                {ac?.insight}{" "}
                <Link href={industryPath(c.key)}>{c.label} 심층 페이지 →</Link>
              </p>
            </details>
          );
        })}
        <p className="source-note">
          측정 주 {WEEK} · 출처:{" "}
          <a href="https://www.genrank.com" target="_blank" rel="noreferrer">
            GenRank.com
          </a>{" "}
          · 지표 정의와 표본 한계는 <Link href="/paper">방법론 페이퍼</Link>, 수집 코드는{" "}
          <a href="https://github.com/sapgun/ai-chamgosuh" target="_blank" rel="noreferrer">
            GitHub 공개 레포
          </a>
          에 있습니다.
        </p>
      </section>

      <IndexSearch data={indexData()} initialQuery={initialQuery} />
    </>
  );
}
