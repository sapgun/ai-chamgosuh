import type { CategoryIntel } from "@/lib/data";
import { fmt, pct } from "@/lib/data";

/**
 * 편집국 메모: 업종 인텔리전스 지표 3종(집중도·AI 간 공통 출처율·출처 이탈 리스크).
 * 그림이 본문, 문장은 캡션. 집중도는 도넛, 공통 출처율은 벤 다이어그램,
 * 출처 이탈 리스크는 의존도 게이지로 먼저 보여주고, 계산 방식과 자동 문장은
 * 아래 캡션으로 내린다. 수치는 전부 스냅샷 실측 계산값이다.
 */

const DONUT_R = 42;
const DONUT_C = 2 * Math.PI * DONUT_R;
const SEG_COLORS = ["var(--accent)", "var(--ink)", "var(--line-strong)"];

function ConcentrationDonut({ intel }: { intel: CategoryIntel }) {
  const c = intel.concentration;
  const rest = Math.max(0, 1 - c.top3Share);
  const segs = [
    ...c.top.map((t, i) => ({ share: t.share, color: SEG_COLORS[i], label: t.domain })),
    { share: rest, color: "url(#conc-hatch)", label: "그 외" },
  ];
  let acc = 0;
  return (
    <svg
      className="intel-donut"
      viewBox="0 0 120 120"
      role="img"
      aria-label={`상위 3개 출처 점유율 ${pct(c.top3Share)}`}
    >
      <defs>
        <pattern
          id={`conc-hatch-${intel.key}`}
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="6" height="6" fill="var(--paper-2)" />
          <line x1="0" y1="0" x2="0" y2="6" stroke="var(--line-strong)" strokeWidth="2" />
        </pattern>
      </defs>
      {segs.map((s, i) => {
        const start = acc;
        acc += s.share;
        if (s.share <= 0) return null;
        return (
          <circle
            key={s.label}
            cx="60"
            cy="60"
            r={DONUT_R}
            fill="none"
            stroke={i === segs.length - 1 ? `url(#conc-hatch-${intel.key})` : s.color}
            strokeWidth="19"
            strokeDasharray={`${Math.max(0, s.share * DONUT_C - 1.5)} ${DONUT_C}`}
            strokeDashoffset={-start * DONUT_C}
            transform="rotate(-90 60 60)"
          >
            <title>
              {s.label} {pct(s.share, 1)}
            </title>
          </circle>
        );
      })}
      <text x="60" y="58" textAnchor="middle" className="donut-center num">
        {pct(c.top3Share)}
      </text>
      <text x="60" y="76" textAnchor="middle" className="donut-center-sub">
        상위 3곳
      </text>
    </svg>
  );
}

/** 자카드 공통 출처율 j를 같은 크기 원 두 개의 거리로 바꾼다 (면적 비율이 실제 공통 출처율과 같게). */
function vennDistance(j: number): number {
  const target = Math.min(0.85, Math.max(0.002, j));
  let lo = 0;
  let hi = 2;
  for (let i = 0; i < 40; i++) {
    const d = (lo + hi) / 2;
    const inter = 2 * Math.acos(Math.min(1, d / 2)) - (d / 2) * Math.sqrt(Math.max(0, 4 - d * d));
    const jac = inter / (2 * Math.PI - inter);
    if (jac > target) lo = d;
    else hi = d;
  }
  return (lo + hi) / 2;
}

function OverlapVenn({ intel }: { intel: CategoryIntel }) {
  const a = intel.agreement;
  const r = 37;
  const dist = vennDistance(a.avgOverlap) * r;
  const cx1 = 84 - dist / 2;
  const cx2 = 84 + dist / 2;
  return (
    <svg
      className="intel-venn"
      viewBox="0 0 168 104"
      role="img"
      aria-label={`AI 간 공통 출처율 평균 ${pct(a.avgOverlap)}`}
    >
      <circle cx={cx1} cy="46" r={r} className="venn-a" />
      <circle cx={cx2} cy="46" r={r} className="venn-b" />
      <text x="84" y="42" textAnchor="middle" className="venn-center num">
        {pct(a.avgOverlap)}
      </text>
      <text x="84" y="58" textAnchor="middle" className="venn-center-sub">
        공통 출처율
      </text>
      <text x="2" y="99" textAnchor="start" className="venn-label">
        한 AI 출처
      </text>
      <text x="166" y="99" textAnchor="end" className="venn-label">
        다른 AI 출처
      </text>
    </svg>
  );
}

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
          <div className="intel-fig">
            <ConcentrationDonut intel={intel} />
          </div>
          <div className="conc-legend num">
            {c.top.map((t, i) => (
              <span key={t.domain}>
                <span className="dot" style={{ background: SEG_COLORS[i] }} />
                {t.domain} {pct(t.share)}
              </span>
            ))}
            <span>
              <span className="dot hatch" />
              그 외 {pct(rest)}
            </span>
          </div>
          <p className="fig-caption">
            읽는 법: 도넛 한 바퀴가 출처-브랜드 연결 전체, 붉은 칸부터가 상위 출처입니다. 최근 4주
            연결 {fmt(c.totalLinks)}건, 수집된 출처 {c.domainCount}곳 기준(GenRank.com 제외).
          </p>
        </div>

        <div className="intel-metric">
          <div className="k">AI 간 공통 출처율</div>
          <div className="intel-fig">
            <OverlapVenn intel={intel} />
          </div>
          <p className="fig-caption">
            읽는 법: 두 원이 겹친 면적이 AI 두 곳이 공통으로 인용한 출처 비율의 평균입니다.
            이번 주 도메인 {a.domainCount}곳 중 단독 인용 {a.soloCount}곳.
            {a.minPair && (
              <>
                {" "}
                가장 먼 쌍은 {a.minPair.a} ↔ {a.minPair.b}, 공통 {a.minPair.common}곳입니다.
              </>
            )}
            {a.commonSources.length > 0 && (
              <>
                {" "}
                4곳 이상 공통:{" "}
                {a.commonSources.map((s) => `${s.domain}(${s.models}곳)`).join(", ")}.
              </>
            )}
          </p>
        </div>

        <div className="intel-metric">
          <div className="k">출처 이탈 리스크</div>
          <div className="intel-fig gauge-fig">
            {v ? (
              <>
                <div className="gauge-head">
                  <span className="gauge-brand">{v.name}</span>
                  <span className="gauge-pct num">{pct(v.dependence)}</span>
                </div>
                <div
                  className="gauge-bar"
                  role="img"
                  aria-label={`${v.name} 인용 출처 수 중 ${v.topDomain} 의존도 ${pct(v.dependence)}`}
                >
                  <span className="gauge-fill" style={{ width: `${v.dependence * 100}%` }} />
                  <span className="gauge-tick" style={{ left: "50%" }} />
                </div>
                <div className="gauge-scale num">
                  <span>0</span>
                  <span>절반</span>
                  <span>100%</span>
                </div>
                <ul className="vuln-list num">
                  {intel.vulnerability.slice(0, 3).map((b) => (
                    <li key={b.name}>
                      <span className="vn">{b.name}</span>
                      <span className="vbar" aria-hidden="true">
                        <span style={{ width: `${b.dependence * 100}%` }} />
                      </span>
                      <span className="vp">{pct(b.dependence)}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="fig-caption">연결 데이터가 없습니다.</p>
            )}
          </div>
          {v && (
            <p className="fig-caption">
              읽는 법: 붉은 칸만큼이 {v.name} 인용 출처 수 중 {v.topDomain} 하나에 기댄 몫입니다.
              상위 10개 브랜드 중 최고치, 최근 4주 연결 기준.
            </p>
          )}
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
