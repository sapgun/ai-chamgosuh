import type { CategoryIntel } from "@/lib/data";
import { fmt, pct } from "@/lib/data";

/**
 * 편집국 메모: 업종 인텔리전스 지표 3종(집중도·AI 겹침·취약도)과
 * 데이터에서 자동 생성한 문장. 지표마다 계산 방식을 한 줄로 병기한다.
 * 신문 여백 메모 문법: 이중 괘선 헤더, 모노 라벨, 레드펜 수치.
 */
export default function IntelMemo({
  intel,
  week,
  dark = false,
}: {
  intel: CategoryIntel;
  week: string;
  dark?: boolean;
}) {
  const c = intel.concentration;
  const a = intel.agreement;
  const v = intel.mostVulnerable;
  const rest = Math.max(0, 1 - c.top3Share);
  return (
    <div className={`intel-memo ${dark ? "dark" : ""}`} aria-label={`${intel.label} 편집국 메모`}>
      <div className="intel-head">
        <span className="intel-title">편집국 메모 · {intel.label}</span>
        <span className="intel-week num">
          {week} 주 · AI 1곳당 답변 {intel.answersPerAi}건
          {intel.answersPerAi <= 8 ? " (표본 작음)" : ""}
        </span>
      </div>

      <div className="intel-metrics">
        <div className="intel-metric">
          <div className="k">출처 집중도</div>
          <div className="v num">{pct(c.top3Share)}</div>
          <div className="d">
            상위 3개 출처가 배후 연결에서 차지하는 비율. 최근 4주 연결 {fmt(c.totalLinks)}건,
            수집된 출처 {c.domainCount}곳 기준(GenRank.com 제외).
          </div>
          <div
            className="conc-bar"
            role="img"
            aria-label={`상위 3개 출처 점유율 ${pct(c.top3Share)}`}
          >
            {c.top.map((t, i) => (
              <span
                key={t.domain}
                className={`conc-seg seg-${i}`}
                style={{ width: `${t.share * 100}%` }}
                title={`${t.domain} ${pct(t.share, 1)}`}
              />
            ))}
            <span className="conc-seg seg-rest" style={{ width: `${rest * 100}%` }} />
          </div>
          <div className="conc-legend num">
            {c.top.map((t) => (
              <span key={t.domain}>
                {t.domain} {pct(t.share)}
              </span>
            ))}
            <span>그 외 {pct(rest)}</span>
          </div>
        </div>

        <div className="intel-metric">
          <div className="k">AI 출처 겹침</div>
          <div className="v num">{pct(a.avgOverlap)}</div>
          <div className="d">
            AI 6곳이 인용한 도메인 집합의 평균 겹침(자카드). 이번 주 답변 기준, 도메인{" "}
            {a.domainCount}곳 중 단독 인용 {a.soloCount}곳.
          </div>
          {a.minPair && (
            <div className="intel-sub num">
              가장 먼 쌍: {a.minPair.a} ↔ {a.minPair.b}, 공통 {a.minPair.common}곳
            </div>
          )}
          {a.commonSources.length > 0 && (
            <div className="intel-sub num">
              4곳 이상 공통: {a.commonSources.map((s) => `${s.domain}(${s.models}곳)`).join(", ")}
            </div>
          )}
        </div>

        <div className="intel-metric">
          <div className="k">브랜드 취약도</div>
          <div className="v num">{v ? pct(v.dependence) : "-"}</div>
          <div className="d">
            {v
              ? `${v.name}가 지지량 중 ${v.topDomain} 하나에 기대는 비율. 상위 10개 브랜드 중 최고치, 최근 4주 연결 기준.`
              : "연결 데이터가 없습니다."}
          </div>
          <ul className="vuln-list num">
            {intel.vulnerability.slice(0, 3).map((b) => (
              <li key={b.name}>
                <span className="vn">{b.name}</span>
                <span className="vd">{b.topDomain}</span>
                <span className="vp">{pct(b.dependence)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <ul className="intel-sentences">
        {intel.memo.map((m) => (
          <li key={m}>{m}</li>
        ))}
      </ul>
    </div>
  );
}
