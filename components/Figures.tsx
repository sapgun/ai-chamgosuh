import type { RegionalItem } from "@/lib/data";
import { pct } from "@/lib/data";

/**
 * 시각화 도식 모음. 전부 SVG 직접 구현, 신문 테마 색상(잉크·레드펜·종이)만 쓴다.
 * 그림이 본문, 문장은 캡션이라는 위계로 배치한다.
 */

/* ---------- takeaway 목차 미니 도식 ---------- */

export function TakeawayFig({ kind }: { kind: "sources" | "reversal" | "prescription" }) {
  if (kind === "sources") {
    // 출처 3곳의 선이 브랜드 하나로 모이는 도식
    return (
      <svg className="ti-fig" viewBox="0 0 72 48" aria-hidden="true">
        <circle cx="10" cy="9" r="4" className="fig-dot accent" />
        <circle cx="10" cy="24" r="4" className="fig-dot ink" />
        <circle cx="10" cy="39" r="4" className="fig-dot faint" />
        <path d="M14 9 C 34 9, 38 24, 52 24" className="fig-line accent" />
        <path d="M14 24 L 52 24" className="fig-line ink" />
        <path d="M14 39 C 34 39, 38 24, 52 24" className="fig-line faint" />
        <rect x="52" y="15" width="16" height="18" className="fig-box" />
        <path d="M56 21h8M56 27h8" className="fig-rule" />
      </svg>
    );
  }
  if (kind === "reversal") {
    // 순위 행이 서로 자리를 바꾸는 도식
    return (
      <svg className="ti-fig" viewBox="0 0 72 48" aria-hidden="true">
        <path d="M6 10h34" className="fig-bar ink" />
        <path d="M6 24h26" className="fig-bar faint" />
        <path d="M6 38h18" className="fig-bar faint" />
        <path d="M52 8v22" className="fig-arrow down" />
        <path d="M47 25l5 7 5-7" className="fig-arrow-head down" />
        <path d="M64 40V18" className="fig-arrow up" />
        <path d="M59 23l5-7 5 7" className="fig-arrow-head up" />
      </svg>
    );
  }
  // 공략 노트 카드 미니어처: 이중 괘선 헤더 + 행 + 레드펜 도장
  return (
    <svg className="ti-fig" viewBox="0 0 72 48" aria-hidden="true">
      <rect x="18" y="4" width="36" height="40" className="fig-card" />
      <path d="M24 12h24M24 15.5h24" className="fig-rule strong" />
      <path d="M24 23h16M24 30h20M24 37h12" className="fig-rule" />
      <circle cx="47" cy="36" r="6.5" className="fig-stamp" />
      <path d="M44.5 36l2 2 3.5-4" className="fig-stamp-check" />
    </svg>
  );
}

/* ---------- 편식 와플: 점 100개 = 답변 100건, 채워진 점 = 포털 인용 비율 ---------- */

export function Waffle({ share, color }: { share: number; color: string }) {
  const filled = Math.round(Math.min(1, Math.max(0, share)) * 100);
  const dots = [];
  for (let i = 0; i < 100; i++) {
    const col = i % 10;
    const row = Math.floor(i / 10);
    dots.push(
      <circle
        key={i}
        cx={6 + col * 10}
        cy={6 + row * 10}
        r={3.4}
        fill={i < filled ? color : "var(--paper-2)"}
        stroke={i < filled ? "none" : "var(--line)"}
        strokeWidth={0.6}
      />
    );
  }
  return (
    <svg
      className="waffle"
      viewBox="0 0 102 102"
      role="img"
      aria-label={`포털 인용 비율 ${pct(share)}, 점 100개 중 ${filled}개`}
    >
      {dots}
    </svg>
  );
}

/* ---------- 해운대 도식 지도 ----------
   실제 지도 타일이 아니라 위치 감각만 보여주는 도식이다.
   핀 위치는 실제 좌표가 아니며, 캡션에서 그 사실을 밝힌다.
   핀 크기 = AI 답변에 언급된 업체 수, 붉은 이중 링 = AI 6곳 합의. */

const PIN_POS: { x: number; y: number; lx: number; ly: number; anchor: "start" | "end" | "middle" }[] = [
  { x: 478, y: 122, lx: 470, ly: 80, anchor: "middle" }, // 해운대 카페
  { x: 540, y: 182, lx: 580, ly: 124, anchor: "middle" }, // 해운대 인테리어
  { x: 452, y: 200, lx: 384, ly: 188, anchor: "middle" }, // 해운대 치과
  { x: 522, y: 238, lx: 540, ly: 282, anchor: "middle" }, // 해운대 동물병원
  { x: 268, y: 158, lx: 268, ly: 118, anchor: "middle" }, // 부산 카페
];

export function RegionMap({ regions }: { regions: RegionalItem[] }) {
  return (
    <figure className="region-map">
      <svg viewBox="0 0 640 360" role="img" aria-label="부산·해운대 지역 질문 도식 지도">
        <defs>
          <pattern id="sea-hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="9" height="9" fill="var(--paper-2)" />
            <line x1="0" y1="0" x2="0" y2="9" stroke="var(--line)" strokeWidth="2.4" />
          </pattern>
        </defs>

        {/* 바다: 오른쪽 아래 대각 해안선 */}
        <path
          d="M0 360 L640 360 L640 96 C 560 120, 520 168, 452 214 C 372 268, 268 292, 168 316 C 96 332, 40 344, 0 350 Z"
          fill="url(#sea-hatch)"
        />
        <path
          d="M640 96 C 560 120, 520 168, 452 214 C 372 268, 268 292, 168 316 C 96 332, 40 344, 0 350"
          className="map-coast"
        />
        <text x="586" y="330" className="map-sea-label">바다</text>

        {/* 부산 범위 도식 */}
        <ellipse cx="330" cy="168" rx="292" ry="138" className="map-boundary" />
        <text x="86" y="86" className="map-city-label">부산</text>
        <text x="556" y="50" className="map-district-label">해운대</text>

        {/* 핀 */}
        {regions.slice(0, 5).map((r, i) => {
          const pos = PIN_POS[i];
          if (!pos) return null;
          const radius = 11 + Math.sqrt(r.entityCount) * 1.05;
          return (
            <g key={r.label} className="map-pin-g">
              {r.consensus && <circle cx={pos.x} cy={pos.y} r={radius + 5} className="map-pin-ring" />}
              <circle cx={pos.x} cy={pos.y} r={radius} className="map-pin" />
              <text x={pos.x} y={pos.y + 5} className="map-pin-no num">
                {i + 1}
              </text>
              <text x={pos.lx} y={pos.ly} textAnchor={pos.anchor} className="map-pin-label">
                {r.label}
              </text>
              <text x={pos.lx} y={pos.ly + 17} textAnchor={pos.anchor} className="map-pin-sub num">
                업체 {r.entityCount}곳 언급
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="fig-caption">
        읽는 법: 핀 번호는 아래 카드 번호와 같고, 핀 크기는 AI 답변에 언급된 업체 수입니다.
        붉은 이중 링은 AI 6곳이 전부 같은 업체를 언급한 질문입니다. 위치는 실제 좌표가 아닌
        도식입니다.
      </figcaption>
    </figure>
  );
}
