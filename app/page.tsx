import Link from "next/link";
import {
  WEEK,
  categories,
  dietRows,
  fmt,
  pct,
  prescriptions,
  regional,
  reversalData,
  topDomains,
  weeklyDiff,
  TYPE_NAMES,
  TYPE_COLORS,
} from "@/lib/data";
import Reversal from "@/components/Reversal";
import PrescriptionCard from "@/components/Prescription";
import Motion from "@/components/Motion";

export default function Home() {
  const diet = dietRows();
  const domains = topDomains(10);
  const cats = categories();
  const naver = diet.find((d) => d.name === "네이버 AI 브리핑");
  const chatgpt = diet.find((d) => d.name === "ChatGPT");
  const totalAnswers = diet.reduce((a, d) => a + d.answers, 0);
  const regions = regional();
  const diff = weeklyDiff();

  return (
    <>
      <Motion />
      <div className="hero">
        <div className="hero-meta-row">
          <span>
            주간 측정 <span className="red">{WEEK} 주</span>
          </span>
          <span>AI 6곳 · 답변 {fmt(totalAnswers)}건</span>
          <span>GenRank.com</span>
        </div>
        <div className="hero-grid">
          <h1>
            AI는 어디서
            <br />
            <span className="hl">베껴서</span> 추천할까?
          </h1>
          <div className="hero-side">
            <p className="lede">
              ChatGPT, Claude, Gemini, 네이버 AI까지 6개 AI가 브랜드를 추천할 때 실제로 인용하는
              출처를 역추적했습니다. <b>순위가 아니라, 순위를 떠받치는 배후를 봅니다.</b>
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
        <nav className="takeaway-index" aria-label="여기서 얻어가는 것">
          <div className="ti-head">
            <span className="ti-head-main">여기서 얻어가는 것</span>
            <span className="ti-head-sub">사장님·마케터가 가져갈 3가지</span>
          </div>
          <div className="ti-items">
            <a className="ti-item" href="#categories">
              <span className="ti-no num">01</span>
              <span className="ti-body">
                <b>내 업종을 떠받치는 출처</b>
                <span>AI 추천 뒤에서 실제로 인용되는 사이트가 어딘지 업종별로 확인합니다.</span>
              </span>
              <span className="ti-arrow" aria-hidden="true">→</span>
            </a>
            <a className="ti-item" href="#reversal">
              <span className="ti-no num">02</span>
              <span className="ti-body">
                <b>출처가 사라지면 흔들리는 브랜드</b>
                <span>네이버 블로그 하나를 끄면 누가 떨어지는지 직접 눌러봅니다.</span>
              </span>
              <span className="ti-arrow" aria-hidden="true">→</span>
            </a>
            <a className="ti-item" href="#prescription">
              <span className="ti-no num">03</span>
              <span className="ti-body">
                <b>AI별 공략 처방전 1장</b>
                <span>ChatGPT·네이버 AI·Gemini마다 어디에 올려야 닿는지 뽑아드립니다.</span>
              </span>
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
            <div className="d">추측이 아니라 실제 답변을 센 값입니다</div>
          </div>
          <div className="stat">
            <div className="k">가장 많이 베낀 출처</div>
            <div className="v num">
              <span data-count={domains[0]?.responses ?? 0}>{fmt(domains[0]?.responses ?? 0)}</span>회
            </div>
            <div className="d">{domains[0]?.domain}, AI 추천의 최대 공급처입니다</div>
          </div>
          <div className="stat">
            <div className="k">포털 인용 비율</div>
            <div className="v num">
              {naver ? pct(naver.topShare) : "-"}
              <span className="vs">VS</span>
              {chatgpt ? pct(chatgpt.shares.find((s) => s.type === "portal")?.share ?? 0) : "-"}
            </div>
            <div className="d">네이버 AI는 포털을 베끼고, ChatGPT는 거의 안 봅니다</div>
          </div>
        </div>
      </div>

      <Reversal data={reversalData()} week={WEEK} />

      <section className="block" id="prescription">
        <h2><span className="sec-index">02 · 처방전</span>우리 업종 처방전</h2>
        <p className="takeaway">
          <span className="tk">얻는 것</span>
          업종을 고르면 AI별로 어디에 올려야 추천에 닿는지, 빈틈 출처까지 1장으로 가져갑니다.
        </p>
        <p className="sub">
          AI 추천을 따내려면 어디에 올려야 할까요. 업종을 고르면 AI별 공략 1순위 출처와 빈틈
          출처를 1장 카드로 뽑아드립니다.
        </p>
        <PrescriptionCard items={prescriptions()} week={WEEK} initialKey="services-home-remodeling" />
      </section>

      <section className="block" id="diet">
        <h2><span className="sec-index">03 · 편식</span>AI별 편식 성적표</h2>
        <p className="takeaway">
          <span className="tk">얻는 것</span>
          네이버 AI는 포털을 베끼고({naver ? pct(naver.topShare) : "-"}), ChatGPT는 거의 안
          봅니다({chatgpt ? pct(chatgpt.shares.find((s) => s.type === "portal")?.share ?? 0) : "-"}).
          AI마다 공략처가 다릅니다.
        </p>
        <p className="sub">
          같은 질문을 받아도 AI마다 베끼는 곳이 다릅니다. 답변 중 각 출처 타입을 인용한 비율입니다.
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
                    style={{ width: `${Math.min(100, s.share * 100)}%`, background: s.color }}
                    title={`${s.label} ${pct(s.share, 1)}`}
                  />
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
          <span className="tk">얻는 것</span>
          해운대 같은 지역 질문은 전국 순위와 다르게 움직입니다. 동네 가게 추천은 이 답변에서
          갈립니다.
        </p>
        <p className="sub">
          지역 질문은 전국 순위와 다르게 움직입니다. 해운대·부산 질문에 6개 AI가 실제로 뭐라고
          답했는지, 어디를 인용했는지 봅니다.
        </p>
        <div className="region-grid">
          {regions.map((r) => (
            <article key={r.label} className="card region-card">
              <div className="region-q">“{r.question}”</div>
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
          <span className="tk">얻는 것</span>
          AI가 베끼는 곳이 주마다 어떻게 바뀌는지 추적합니다. 공략처는 고정돼 있지 않습니다.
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
        <p className="source-note">
          출처:{" "}
          <a href="https://www.genrank.com" target="_blank" rel="noreferrer">
            GenRank.com
          </a>
        </p>
      </section>

      <section className="block" id="domains">
        <h2><span className="sec-index">06 · 지배 출처</span>6개 AI의 뇌를 지배하는 출처</h2>
        <p className="takeaway">
          <span className="tk">얻는 것</span>
          6개 AI가 공통으로 베끼는 출처 목록입니다. 추천 경쟁은 여기서 출발합니다.
        </p>
        <p className="sub">이번 주 전체 답변에서 가장 많이 인용된 도메인입니다.</p>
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
                </span>
                <span className="count num">
                  {fmt(d.responses)}회
                  <small>{fmt(d.questions)}개 질문</small>
                </span>
              </li>
            ))}
          </ol>
        </div>
        <p className="source-note">
          측정 주 {WEEK} · 출처:{" "}
          <a href="https://www.genrank.com" target="_blank" rel="noreferrer">
            GenRank.com
          </a>
        </p>
      </section>

      <section className="block" id="categories">
        <h2><span className="sec-index">07 · 업종</span>업종별로 까보기</h2>
        <p className="takeaway">
          <span className="tk">얻는 것</span>
          우리 업종만 골라 출처와 브랜드가 어떻게 연결됐는지 깊게 파봅니다.
        </p>
        <p className="sub">
          업종을 고르면 어떤 출처가 어떤 브랜드를 떠받치는지, 그 출처가 사라지면 누가 흔들리는지
          볼 수 있습니다.
        </p>
        <div className="cat-grid">
          {cats.map((c) => (
            <Link key={c.key} href={`/explore?cat=${c.key}`} className="cat-card">
              <div className="t">{c.label}</div>
              <div className="d">{c.nameKo}</div>
              <div className="top">
                1위 출처 <b>{c.domains[0]?.domain ?? "-"}</b>
              </div>
            </Link>
          ))}
        </div>
        <div className="share-row left">
          <Link className="text-link" href="/quiz">
            30초 출처 퀴즈 해보기 →
          </Link>
        </div>
      </section>
    </>
  );
}
