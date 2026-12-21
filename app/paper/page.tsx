import type { Metadata } from "next";
import Link from "next/link";
import {
  WEEK,
  COLLECTED_AT,
  categories,
  categoryIntels,
  dietRows,
  fmt,
  indexData,
  pct,
  topDomains,
} from "@/lib/data";

export const metadata: Metadata = {
  title: "방법론 페이퍼 — AI의 참고서 : 브랜드 추천 출처 추적보 | What AI Reads",
  description:
    "AI의 참고서(What AI Reads)가 GenRank.com 데이터로 출처 집중도, AI 간 공통 출처율, 출처 이탈 리스크, 순위 역전, 공략 노트, 색인 등재를 어떻게 계산하는지 공개합니다. Methodology paper for What AI Reads — tracking the sources behind AI brand recommendations.",
  openGraph: {
    title: "방법론 페이퍼 — AI의 참고서 : 브랜드 추천 출처 추적보 | What AI Reads",
    description:
      "지표 정의, 계산식, 표본과 한계, 재현 방법. What AI Reads methodology paper. 출처: GenRank.com",
    type: "article",
    images: [{ url: "/api/og?type=home", width: 1200, height: 630 }],
  },
};

const TOC = [
  ["s1", "연구 질문과 설계 원칙"],
  ["s2", "데이터 출처와 수집 구조"],
  ["s3", "지표 정의와 계산식"],
  ["s4", "색인 등재 판정 규칙"],
  ["s5", "표본 크기와 한계"],
  ["s6", "재현 방법"],
  ["s7", "윤리와 독립성"],
  ["s8", "사용자 가치와 지속가능성"],
  ["refs", "참고문헌"],
] as const;

export default function PaperPage() {
  const diet = dietRows();
  const totalAnswers = diet.reduce((a, d) => a + d.answers, 0);
  const cats = categories();
  const intels = categoryIntels();
  const idx = indexData();
  const top = topDomains(3);
  const collected = COLLECTED_AT.slice(0, 10);
  const restaurant = intels.find((i) => i.key === "services-restaurant-brands");
  const interior = intels.find((i) => i.key === "services-home-remodeling");

  return (
    <article className="paper">
      <div className="paper-kicker">
        <span>AI의 참고서 · What AI Reads</span>
        <span>측정 주 {WEEK}</span>
      </div>
      <h1>AI는 뭘 보고 브랜드를 추천하는가: 인용 출처 역추적의 방법과 한계</h1>
      <p className="paper-subtitle">
        GenRank.com 주간 측정 데이터를 이용한 출처 집중도, AI 간 공통 출처율, 출처 이탈 리스크,
        순위 역전 시뮬레이션, 업종 공략 노트, 색인 등재 판정의 정의, 재현 절차, 사용자
        가치와 지속가능성 가설
      </p>
      <p className="paper-subtitle-en" lang="en">
        What AI Reads — Tracking the sources behind AI brand recommendations: methodology paper
      </p>
      <div className="paper-meta">
        <span>데이터 출처 GenRank.com API v2</span>
        <span>방법론 버전 7.2 (GenRank)</span>
        <span>스냅샷 수집 {collected}</span>
        <span>언어 ko · 범위 national</span>
      </div>
      <div className="paper-actions">
        <a className="btn small" href="/ai-chamgosuh-methodology.pdf" download>
          PDF 내려받기
        </a>
        <Link className="btn ghost small" href="/">
          작품으로 돌아가기
        </Link>
      </div>

      <div className="paper-abstract">
        <div className="pa-label">초록</div>
        <p>
          이 문서는 작품 <b>AI의 참고서</b>(영문명 <b lang="en">What AI Reads</b>)가 화면에
          표시하는 모든 수치의 근거와 계산
          절차를 공개하기 위해 작성됐다. 작품은 브랜드 순위를 다시 그리는 대신, AI
          답변이 실제로 인용한 출처를 역추적한다. 데이터는 GenRank.com이 매주 같은
          질문을 AI 6곳에 던져 집계한 측정 결과이며, 이번 스냅샷(측정 주 {WEEK})은
          답변 {fmt(totalAnswers)}건을 포함한다.
        </p>
        <p>
          핵심 지표는 네 가지다. 출처 집중도는 업종 출처-브랜드 연결에서 상위 3개 출처가
          차지하는 점유율, AI 간 공통 출처율은 AI 6곳 인용 도메인 집합의 자카드 유사도
          평균, 출처 이탈 리스크는 인용 출처 수 중 1위 출처 의존도, 순위 역전은 특정 출처의
          인용 연결을 제외했을 때 인용 출처 수 순위의 변화다. 색인 검색은 도메인과 브랜드가
          이 측정 범위 안에 등재됐는지를 판정한다. 모든 지표는 수집된 범위 안에서만
          계산되며, 표본이 작은 업종은 그 사실을 화면과 이 문서에 함께 적는다.
        </p>
      </div>

      <nav className="paper-toc" aria-label="목차">
        <div className="pt-label">목차</div>
        <ol>
          {TOC.map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`}>{label}</a>
            </li>
          ))}
        </ol>
      </nav>

      <section id="s1">
        <h2>
          <span className="sec-no">01</span>연구 질문과 설계 원칙
        </h2>
        <p>
          연구 질문은 하나다. <b>AI가 브랜드를 추천할 때, 그 추천은 어떤 출처 위에 서
          있는가.</b> 순위표는 결과만 보여준다. 같은 1위라도 열 개 출처가 함께
          만든 1위와, 출처 하나에 기대는 1위는 전혀 다른 상태다. 이 작품은 그 출처
          구조를 측정 가능한 형태로 바꾸는 데 집중한다.
        </p>
        <p>설계 원칙은 세 가지다.</p>
        <ul>
          <li>
            <b>실측만 표시한다.</b> 화면의 수치는 전부 스냅샷 데이터에서 계산한다.
            추정인 부분(인용 출처 수 순위, 연결 브랜드)은 추정치라고 적는다.
          </li>
          <li>
            <b>범위를 함께 적는다.</b> 지표마다 계산 범위(수집된 출처 수, 표본 답변
            수, 측정 기간)를 병기해 과장을 막는다.
          </li>
          <li>
            <b>점수를 매기지 않는다.</b> 색인 검색은 등재 여부와 인용 기록만 보여준다.
            브랜드나 도메인에 등급을 부여하지 않는다.
          </li>
        </ul>
      </section>

      <section id="s2">
        <h2>
          <span className="sec-no">02</span>데이터 출처와 수집 구조
        </h2>
        <p>
          원본 데이터는 GenRank.com API v2(<code>https://www.genrank.com/api/v2</code>,
          문서 <code>https://www.genrank.com/data/api</code>)에서 가져온다. GenRank는
          매주 같은 질문을 AI 6곳에 던지고, 답변에 등장한 브랜드와 인용된 출처를
          집계해 공개하는 측정 서비스다. 이번 스냅샷의 측정 주는 {WEEK}이며, 수집
          시점은 {collected}이다.
        </p>
        <h3>2.1 측정 대상 AI 6곳</h3>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>표시 이름</th>
                <th>model_id</th>
                <th>이번 주 답변</th>
                <th>출처 인용률</th>
              </tr>
            </thead>
            <tbody>
              {diet.map((d) => (
                <tr key={d.modelId}>
                  <td>{d.name}</td>
                  <td>
                    <code>{d.modelId}</code>
                  </td>
                  <td>{fmt(d.answers)}건</td>
                  <td>{pct(d.citedRate, 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="table-caption">
          표 1. 전체 출처 지형(/sources) 기준. 답변 합계 {fmt(totalAnswers)}건. 출처
          인용률은 답변 중 출처가 하나 이상 인용된 비율이다.
        </p>
        <h3>2.2 수집 범위</h3>
        <p>
          수집기(<code>scripts/collect.mjs</code>)는 전체 출처 지형 1건과 업종 패널
          10개 각각의 citations, graph, matrix, rankings를 모아 주간 스냅샷 파일
          하나로 저장한다. 업종 패널은 대중 관심과 지역 질문이 있는 업종을 우선해
          고정했다. 지역 패널은 부산·해운대 질문 5개의 AI 답변과 인용 출처를 따로
          수집한다.
        </p>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>업종</th>
                <th>카테고리 키</th>
                <th>AI 1곳당 답변</th>
                <th>인용 도메인</th>
                <th>브랜드</th>
                <th>연결</th>
              </tr>
            </thead>
            <tbody>
              {cats.map((c) => {
                const intel = intels.find((i) => i.key === c.key);
                return (
                  <tr key={c.key}>
                    <td>{c.label}</td>
                    <td>
                      <code>{c.key}</code>
                    </td>
                    <td>{intel?.answersPerAi ?? "-"}건</td>
                    <td>{c.domains.length}곳</td>
                    <td>{c.entities.length}개</td>
                    <td>{fmt(c.links.length)}건</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="table-caption">
          표 2. 업종 패널 수집 범위. citations는 업종별 인용 도메인 상위 30곳, graph는
          출처 20곳·노드 50개, matrix는 상위 15개 브랜드, rankings는 상위 20개를
          요청한다. 연결은 최근 4주 출처-브랜드 인용 연결(graph links) 건수다.
        </p>
        <p>
          기간 구분이 중요하다. citations와 rankings는 이번 주({WEEK}) 측정이고, graph와
          matrix는 최근 4주 윈도우(2026-11-29부터 {WEEK}까지)다. 화면에서 이번 주
          수치와 4주 수치를 섞어 쓰지 않으며, 각 지표의 기간을 캡션에 적는다.
        </p>
        <div className="callout">
          <b>전체 지형 예시.</b> 이번 주 가장 많이 인용된 출처는 {top[0]?.domain}{" "}
          {fmt(top[0]?.responses ?? 0)}회, 다음은 {top[1]?.domain}{" "}
          {fmt(top[1]?.responses ?? 0)}회, {top[2]?.domain} {fmt(top[2]?.responses ?? 0)}
          회다. 포털 인용 비율은 네이버 AI 브리핑{" "}
          {pct(diet.find((d) => d.name === "네이버 AI 브리핑")?.shares.find((s) => s.type === "portal")?.share ?? 0, 1)}
          인 반면 ChatGPT는{" "}
          {pct(diet.find((d) => d.name === "ChatGPT")?.shares.find((s) => s.type === "portal")?.share ?? 0, 1)}
          다. AI마다 참고하는 출처가 다르다는 것이 이 작품의 출발점이다.
        </div>
      </section>

      <section id="s3">
        <h2>
          <span className="sec-no">03</span>지표 정의와 계산식
        </h2>

        <h3>3.1 출처 집중도</h3>
        <p>
          업종의 출처-브랜드 연결이 소수 출처에 얼마나 몰렸는지를 본다. 최근 4주 graph links에서
          GenRank.com 자체 인용을 제외하고, 출처별 인용 연결 합을 구한 뒤 상위 3개
          출처의 점유율을 계산한다.
        </p>
        <div className="formula">
          {`집중도 = (상위 3개 출처 인용 연결 합) / (수집된 전체 출처 인용 연결 합)
범위: graph 수집 출처 20곳 중 GenRank.com 제외 19곳, 최근 4주`}
        </div>
        <p>
          예시로 외식 프랜차이즈 집중도는{" "}
          {restaurant ? pct(restaurant.concentration.top3Share) : "-"}다. 상위 3곳은{" "}
          {restaurant?.concentration.top.map((t) => `${t.domain} ${pct(t.share)}`).join(", ")}
          다. 수집 범위가 상위 출처로 제한되므로, 이 값은 전체 웹이 아니라{" "}
          <b>수집된 출처 안에서의 집중도</b>다.
        </p>

        <h3>3.2 AI 간 공통 출처율</h3>
        <p>
          AI 6곳이 같은 출처를 보는지 측정한다. 이번 주 citations에서 각 AI가 한 번
          이상 인용한 도메인 집합을 만들고, 모든 AI 쌍(15쌍)의 자카드 유사도를 평균낸다.
        </p>
        <div className="formula">
          {`공통 출처율(A, B) = |A ∩ B| / |A ∪ B|
AI 간 공통 출처율 = 15개 쌍 공통 출처율의 평균
범위: 업종별 인용 도메인 상위 30곳, 이번 주`}
        </div>
        <p>
          인테리어 업종의 공통 출처율은 {interior ? pct(interior.agreement.avgOverlap) : "-"}
          에 불과하다. 공통 출처율이 낮을수록 한 출처에만 올려서는 여러 AI에 닿지 않는다는
          뜻이다. 표본이 작은 업종에서는 집합 자체가 작아 공통 출처율이 과소평가될 수 있어,
          화면에 AI 1곳당 답변 수를 함께 적는다.
        </p>

        <h3>3.3 출처 이탈 리스크</h3>
        <p>
          브랜드 인용 출처 수 중 가장 큰 출처 하나가 차지하는 비율이다. 인용 출처 수는 최근 4주
          graph links에서 해당 브랜드로 향한 인용 연결의 합으로 정의한다.
        </p>
        <div className="formula">
          {`인용 출처 수(브랜드) = Σ 인용 연결(출처 → 브랜드), 최근 4주, GenRank.com 제외
출처 이탈 리스크(브랜드) = max 출처 인용 연결 / 인용 출처 수`}
        </div>
        <p>
          편집국 메모는 인용 출처 수 상위 10개 브랜드 중 출처 이탈 리스크가 가장 높은 브랜드를 대표로
          보여준다. 외식 프랜차이즈에서는{" "}
          {restaurant?.mostVulnerable
            ? `${restaurant.mostVulnerable.name}가 인용 출처 수의 ${pct(restaurant.mostVulnerable.dependence)}를 ${restaurant.mostVulnerable.topDomain} 하나에 기대고 있다`
            : "대표 브랜드의 의존도를 계산한다"}
          . 인용 출처 수는 GenRank 공식 순위가 아니라 인용 연결 기준 추정치이며, 화면에도
          그렇게 적는다.
        </p>

        <h3>3.4 순위 역전 시뮬레이션</h3>
        <p>
          특정 출처를 끄면 인용 출처 수 순위가 어떻게 바뀌는지를 재계산한다. 스위치는 네이버
          블로그(blog.naver.com, m.blog.naver.com 묶음), 유튜브, 네이버 지도·플레이스
          묶음, 그리고 업종별 1위 단일 출처 중 연결이 큰 3개까지 제공한다.
        </p>
        <div className="formula">
          {`남은 인용 출처 수 = 인용 출처 수 - 끈 출처의 인용 연결
역전 순위 = 남은 인용 출처 수 내림차순 (상위 10개 브랜드 대상)`}
        </div>
        <p>
          이 시뮬레이션은 인과 주장이 아니다. 출처가 실제로 사라졌을 때 AI가 어떻게
          답을 바꿀지는 알 수 없다. 보여주는 것은 현재 인용 구조에서 어느 브랜드가
          어느 출처에 기대고 있는가이며, 그래서 화면 문구는 인용 출처 수 순위라고 한정한다.
        </p>

        <h3>3.5 업종 공략 노트</h3>
        <p>
          공략 노트는 ChatGPT, 네이버 AI 브리핑, Gemini 각각에 대해 이번 주 citations의
          AI별 인용(by_model)에서 가장 많이 인용된 도메인을 공략 1순위로 뽑는다.
          미진입 핵심 출처는 인용 상위 15곳 중 인용하는 AI가 2곳 이하이면서 공략 1순위로
          뽑히지 않은 도메인 중 인용 횟수가 가장 큰 곳이다.
        </p>
        <div className="formula">
          {`공략 1순위(AI) = argmax 도메인 인용 횟수(by_model, 이번 주)
미진입 핵심 출처 = 인용 상위 15곳 중 인용 AI ≤ 2곳, 인용 횟수 최대`}
        </div>
        <p>
          공략 노트는 보장 문구가 아니다. 표본 답변 수를 카드에 그대로 병기한다. 예를 들어
          인테리어는 AI 1곳당 답변이 {interior?.answersPerAi ?? "-"}건이라, 공략 노트의
          근거 강도는 그만큼 제한적이다.
        </p>

        <h3>3.6 편식 성적표와 지역 답변</h3>
        <p>
          편식 성적표는 전체 출처 지형에서 AI별 출처 타입(포털, 소셜, 커뮤니티,
          디렉터리, 쇼핑, 언론, 레퍼런스, 공공, 기타) 인용 비율이다. 한 답변이 여러
          타입을 인용할 수 있어 합계는 100%를 넘을 수 있다. 지역 섹션은 부산·해운대
          질문 5개에 대한 AI 6곳 답변에서 언급 브랜드와 인용 도메인을 센 값이며,
          질문 1개 기준이라 일반화하지 않는다.
        </p>
      </section>

      <section id="s4">
        <h2>
          <span className="sec-no">04</span>색인 등재 판정 규칙
        </h2>
        <p>
          색인 검색은 도메인이나 브랜드가 이번 스냅샷 측정 범위 안에 있는지를 판정한다.
          실시간 크롤링은 하지 않는다. 수록 범위는 업종 10개 인용 도메인{" "}
          {idx.domainCount}곳, 브랜드 {idx.brandCount}개, 전체 출처 상위 50곳이다.
        </p>
        <ul>
          <li>
            <b>입력 정규화.</b> URL이면 프로토콜, 경로, 쿼리, 포트를 제거하고 호스트만
            남긴다. www. 접두사는 떼고 소문자로 바꾼다.
          </li>
          <li>
            <b>도메인 판정.</b> 점(.)을 포함하고 공백이 없으면 도메인으로 본다. 색인
            도메인과 정확히 일치하면 등재다. 상위 도메인(예: naver.com)을 넣으면 하위
            도메인 등재 항목을 모아 보여준다.
          </li>
          <li>
            <b>브랜드 판정.</b> 그 외 입력은 브랜드명으로 본다. 공백과 기호를 지운
            이름이 정확히 일치하면 등재다. 같은 이름이 여러 업종에 있으면 순위 높은
            쪽을 대표로 보여주고 나머지를 적는다.
          </li>
          <li>
            <b>후보 제시.</b> 정확히 일치하지 않으면 부분 일치 후보를 최대 6개까지
            제시한다.
          </li>
          <li>
            <b>미등재.</b> 후보도 없으면 미등재로 판정한다. 이는 나쁘다는 평가가
            아니라, 이번 주 측정 범위에서 AI 답변 출처로 잡히지 않았다는 기록이다.
            미등재 화면에서는 업종을 골라 그 업종 출처 상위 5곳과 공략 노트로 이어준다.
          </li>
        </ul>
        <p>
          등재 도메인 결과에는 업종별 인용 횟수, 질문 수, 인용한 AI, AI별 분포, 최근
          4주 연결 브랜드를 보여준다. 등재 브랜드 결과에는 GenRank 공식 순위, 인용 출처 수,
          연결된 출처, matrix 기준 AI별 언급 횟수를 보여준다.
        </p>
      </section>

      <section id="s5">
        <h2>
          <span className="sec-no">05</span>표본 크기와 한계
        </h2>
        <ul>
          <li>
            <b>업종 표본이 작다.</b> 업종별 AI 1곳당 답변은 치과 5건, 대부분 8건,
            부동산 22건, 이커머스 34건이다. 업종 지표는 방향성으로 읽어야 하며, 화면에
            표본 크기를 병기한다.
          </li>
          <li>
            <b>수집 범위가 상위권으로 제한된다.</b> citations는 인용 도메인 상위 30곳,
            graph는 출처 20곳까지만 수집한다. 집중도와 공통 출처율은 이 범위 안의 값이다.
          </li>
          <li>
            <b>인용 출처 수는 추정치다.</b> 인용 연결 합은 브랜드 노출의 대리 변수일 뿐,
            GenRank 공식 순위나 실제 추천 확률과 같지 않다.
          </li>
          <li>
            <b>주간 스냅샷이다.</b> 색인과 공략 노트는 수집 시점 기준이다. 다음 측정 주가
            쌓이면 변동 섹션이 켜지고, 스냅샷을 교체하면 모든 지표가 다시 계산된다.
          </li>
          <li>
            <b>지역 답변은 질문 1개 기준이다.</b> 해운대 섹션의 합의나 순위는 그
            질문에 대한 기록이지 지역 전체의 순위가 아니다.
          </li>
          <li>
            <b>인용이 품질을 뜻하지 않는다.</b> 많이 인용되는 출처가 정확하거나
            신뢰할 만하다는 보장은 없다. 이 작품은 인용 구조를 보여줄 뿐 출처를
            평가하지 않는다.
          </li>
        </ul>
      </section>

      <section id="s6">
        <h2>
          <span className="sec-no">06</span>재현 방법
        </h2>
        <p>
          소스 코드는 공개 저장소{" "}
          <a href="https://github.com/sapgun/ai-chamgosuh" target="_blank" rel="noreferrer">
            github.com/sapgun/ai-chamgosuh
          </a>
          에 있다. 데이터 수집과 지표 계산은 저장소 안에서 완결된다.
        </p>
        <ol className="plain">
          <li>
            GenRank API 키를 발급받는다(
            <a href="https://www.genrank.com/api-key" target="_blank" rel="noreferrer">
              genrank.com/api-key
            </a>
            ). 키는 환경변수로만 읽으며 코드와 파일에 남기지 않는다.
          </li>
          <li>
            <code>GENRANK_API_KEY=... node scripts/collect.mjs</code>를 실행하면 전체
            출처 지형과 업종 패널 10개, 지역 패널 5개를 수집해{" "}
            <code>data/snapshot-{"<week_start>"}.json</code>과 지역 파일을 만들고
            스냅샷 레지스트리를 갱신한다. 호출 수는 한도(분당 30건, 하루 1,000건,
            한 달 10,000건) 안에서 설계했고, 429 응답에는 대기 후 재시도한다.
          </li>
          <li>
            지표 계산은 <code>lib/data.ts</code>에, 색인 매칭 규칙은{" "}
            <code>lib/index-search.ts</code>에 있다. 이 문서의 계산식과 코드가 일대일로
            대응한다.
          </li>
          <li>
            <code>npm run build</code> 후 배포하면 스냅샷 기준 정적 페이지가 생성된다.
            실시간 API 키가 없어도 스냅샷만으로 전 화면이 동작한다.
          </li>
        </ol>
        <p className="dim">
          이번 스냅샷 파일은 <code>data/snapshot-{WEEK}.json</code>이며, 수집 시점과
          측정 주는 파일 안에 함께 기록돼 있다.
        </p>
      </section>

      <section id="s7">
        <h2>
          <span className="sec-no">07</span>윤리와 독립성
        </h2>
        <p>
          GenRank는 순위 대상에게 순위 변경 서비스를 팔지 않는다는 독립성 정책을
          명시하고 있다. 이 작품은 그 측정 데이터를 읽어 구조를 보여주는 쪽에 서며,
          특정 브랜드의 순위를 올리는 서비스를 제공하지 않는다. 공략 노트는 어느 출처가
          실제로 인용되는지를 알려줄 뿐, 인용을 보장하거나 조작 방법을 안내하지
          않는다.
        </p>
        <p>
          AI 추천 순위는 품질이나 판매 순위가 아니다. 색인 미등재 역시 부정적 평가가
          아니다. 이 문서와 화면의 모든 해석은 인용 구조에 대한 기록으로 한정한다.
        </p>
        <p>
          역할은 세 층으로 나눈다. 측정은 GenRank가 맡고, 이 작품은 측정 결과를 해석해
          확산하는 층에 서며, 콘텐츠 제작과 채널 운영 같은 실행은 브랜드와 대행사의
          몫이다. 해석하는 쪽이 실행 대행까지 팔면 해석이 영업 문구로 기울기 때문에,
          이 작품은 순위 변경 서비스와 실행 대행을 팔지 않는다. 앞으로 어떤 수익 모델을
          택하든 이 분리를 유지하는 것이 전제다.
        </p>
        <p>
          순위 역전 시뮬레이션은 확정 예측이 아니라 민감도 탐색 도구다. 출처 하나를
          끄는 조작은 수집된 인용 연결을 산술적으로 제외한 가정이며, 실제 AI 답변이
          그 출처의 부재에 어떻게 반응할지는 이 데이터로 알 수 없다. 공략 노트 역시
          인용이 관측된 출처의 목록일 뿐, 그곳에 콘텐츠를 올리면 추천이 오른다는 인과를
          주장하지 않는다.
        </p>
      </section>

      <section id="s8">
        <h2>
          <span className="sec-no">08</span>사용자 가치와 지속가능성
        </h2>
        <p>
          이 장은 측정 결과가 아니라 설계 가설이다. 아래의 사용자 가치와 비즈니스 모델
          후보는 아직 검증 전 단계이며, 실제 수요와 지불 의사는 발행과 반응을 보며
          확인해야 한다. 매출 규모 같은 추정 숫자는 근거가 없어 적지 않는다.
        </p>

        <h3>사용자군별 가치</h3>
        <ul>
          <li>
            <b>브랜드 마케터</b>: 채널 예산을 어디에 먼저 배분할지 논의할 근거 자료.
            AI마다 인용하는 출처가 크게 다르다는 측정(AI 간 공통 출처율)이 있어, 한
            채널에만 집중하는 계획의 빈틈을 회의 자료로 보여줄 수 있다.
          </li>
          <li>
            <b>소상공인과 지역 가게</b>: 지역 질문에서 지도·플레이스처럼 실제로
            인용되는 출처를 확인하는 실전 점검표. 업종 공략 노트 1장으로 AI별 공략
            1순위와 미진입 핵심 출처를 한 번에 본다.
          </li>
          <li>
            <b>대행사·컨설턴트</b>: 클라이언트 보고에 쓸 제3자 측정 근거. 지표 정의와
            계산식을 이 문서에 공개해 두었으므로, 보고받는 쪽이 수치의 출처와 한계를
            직접 확인할 수 있다.
          </li>
          <li>
            <b>일반 독자</b>: AI 답변이 어디서 오는지 눈으로 확인하는 리터러시 자료.
            30초 퀴즈와 색인 검색이 가벼운 진입점이다.
          </li>
        </ul>

        <h3>비즈니스 모델 후보</h3>
        <p>후보를 세 가지로 좁혀 두었고, 어느 것도 확정된 계획은 아니다.</p>
        <ol className="plain">
          <li>
            <b>B2B 리서치·아카이브 구독</b>: 업종별 주간 인용 구조 리포트와 시계열
            아카이브 열람을 유료로 제공한다. 파는 것은 측정 원자료의 재판매가 아니라
            편집과 해석을 거친 산출물이다.
          </li>
          <li>
            <b>퍼블리셔 인용 인텔리전스</b>: 언론·커뮤니티 운영자가 자기 도메인이 어느
            AI와 업종에서 인용되는지 주간으로 추적하는 도구. 현재 색인 검색의 확장
            방향이다.
          </li>
          <li>
            <b>무료 공공 미디어와 스폰서십·생태계 연동</b>: 주간 발행을 무료로 유지하고
            스폰서십으로 운영비를 충당한다. 스폰서는 편집에 개입하지 않는다는 조건과
            고지를 전제로 하며, 측정 생태계와의 연동도 같은 독립성 원칙 아래에서만
            검토한다.
          </li>
        </ol>
        <p>
          세 후보의 공통 원칙은 07장과 같다. 순위 변경이나 인용 보장을 파는 상품은
          만들지 않는다. 해석의 신뢰가 이 작품의 유일한 자산이기 때문이다.
        </p>

        <h3>지속가능성과 리스크</h3>
        <p>
          운영 리듬은 주간 자동 수집과 편집 검수의 조합이다. 수집기는 주 1회 약 52건의
          API 호출로 스냅샷을 만들고, 화면은 스냅샷 기준 정적 페이지로 생성된다. 실시간
          API 키가 없어도 전 화면이 동작하므로 서버 운영 부담이 낮고, 발행 주기는
          GenRank의 주간 측정 주기와 맞물린다.
        </p>
        <p>
          가장 큰 리스크는 GenRank API 단일 의존이다. 측정이 중단되거나 이용 정책이
          바뀌면 발행도 멈출 수 있다. 완화책은 세 가지로 본다. 측정 제공자와의 파트너
          관계 협의, 지난 스냅샷 아카이브의 보존, 수집기와 지표 코드의 공개 유지다.
          아카이브가 쌓이면 측정 공백이 생겨도 과거 기록의 가치는 남는다.
        </p>
        <p>
          자체 자산은 두 가지가 쌓이는 구조다. 도메인을 타입과 업종으로 분류하는 사전,
          그리고 주간 스냅샷의 시계열 아카이브다. 다만 현재는 첫 스냅샷 단계라 시계열
          분석의 가치는 아직 가설이며, 변동 섹션은 스냅샷이 두 개 이상 쌓인 뒤에야
          켜진다.
        </p>
      </section>

      <section id="refs">
        <h2>
          <span className="sec-no">참고문헌</span>출처와 링크
        </h2>
        <ol className="paper-refs">
          <li>
            GenRank.com. AI 브랜드 순위 측정 서비스.{" "}
            <a href="https://www.genrank.com" target="_blank" rel="noreferrer">
              https://www.genrank.com
            </a>
          </li>
          <li>
            GenRank.com API 문서.{" "}
            <a href="https://www.genrank.com/data/api" target="_blank" rel="noreferrer">
              https://www.genrank.com/data/api
            </a>
          </li>
          <li>
            GenRank 공모전 안내.{" "}
            <a href="https://www.genrank.com/ko-kr/contest" target="_blank" rel="noreferrer">
              https://www.genrank.com/ko-kr/contest
            </a>
          </li>
          <li>
            AI의 참고서 소스 코드와 수집기.{" "}
            <a href="https://github.com/sapgun/ai-chamgosuh" target="_blank" rel="noreferrer">
              https://github.com/sapgun/ai-chamgosuh
            </a>
          </li>
          <li>
            Jaccard, P. (1912). The distribution of the flora in the alpine zone. New
            Phytologist, 11(2), 37-50. 공통 출처율 지표의 자카드 유사도 근거.
          </li>
        </ol>
      </section>

      <p className="paper-foot">
        측정 주 {WEEK} · 스냅샷 수집 {collected} · 출처: GenRank.com. 이 페이퍼의
        수치는 스냅샷 교체 시 함께 갱신된다. 작품 본문으로 돌아가려면{" "}
        <Link href="/">AI의 참고서</Link>를 누르세요.
      </p>
    </article>
  );
}
