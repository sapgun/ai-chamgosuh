import { ImageResponse } from "next/og";
import { gradeOf } from "@/lib/quiz";
import {
  WEEK,
  categories,
  categoryIntel,
  dietRows,
  fmt,
  pct,
  prescriptions,
  reversalState,
  topDomains,
  indexData,
} from "@/lib/data";
import { searchIndex, indexHeadline } from "@/lib/index-search";
import { industryInsight } from "@/lib/atlas";

export const runtime = "edge";

async function loadKoreanFont(text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@700;900&text=${encodeURIComponent(text)}`,
      { headers: { "User-Agent": "Mozilla/5.0" } }
    ).then((r) => r.text());
    const url = css.match(/src: url\((https:[^)]+)\)/)?.[1];
    if (!url) return null;
    return await fetch(url).then((r) => r.arrayBuffer());
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  if (type === "prescription") {
    return prescriptionCard(searchParams.get("cat"));
  }
  if (type === "reversal") {
    return reversalCard(searchParams.get("cat"), searchParams.get("off"));
  }
  if (type === "intel") {
    return intelCard(searchParams.get("cat"));
  }
  if (type === "home") {
    return homeCard();
  }
  if (type === "index") {
    return indexCard(searchParams.get("q") ?? "");
  }
  if (type === "industry") {
    return industryCard(searchParams.get("cat"));
  }
  const score = Math.max(0, Math.min(10, Number(searchParams.get("score")) || 0));
  const total = Math.max(1, Math.min(10, Number(searchParams.get("total")) || 5));
  const grade = gradeOf(score, total);
  const text = `AI의 참고서 30초 출처 퀴즈 ${score}/${total} ${grade} AI는 뭘 보고 우리 브랜드를 추천할까? 측정 주 ${WEEK} 출처: GenRank.com`;
  const font = await loadKoreanFont(text);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#faf6ee",
          color: "#1c1917",
          fontFamily: font ? "Noto Sans KR" : "sans-serif",
        }}
      >
        <div style={{ display: "flex", color: "#b91c1c", fontSize: 34, fontWeight: 700 }}>
          AI의 참고서 · 30초 출처 퀴즈
        </div>
        <div style={{ display: "flex", fontSize: 190, fontWeight: 900, marginTop: 24 }}>
          {score}/{total}
        </div>
        <div style={{ display: "flex", fontSize: 56, fontWeight: 700 }}>{grade}</div>
        <div style={{ display: "flex", fontSize: 34, color: "#57534e", marginTop: 28 }}>
          AI는 뭘 보고 우리 브랜드를 추천할까?
        </div>
        <div style={{ display: "flex", fontSize: 28, color: "#57534e", marginTop: 64 }}>
          측정 주 {WEEK} · 출처: GenRank.com
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: font
        ? [{ name: "Noto Sans KR", data: font, weight: 700 as const, style: "normal" as const }]
        : undefined,
    }
  );
}

async function prescriptionCard(catKey: string | null) {
  const items = prescriptions();
  const item = items.find((i) => i.key === catKey) ?? items[0];
  const lines = [
    ...item.rows.map((r) => ({
      label: `${r.ai} 공략 1순위`,
      domain: r.domain ?? "빈자리",
      note: r.note,
    })),
    ...(item.gap
      ? [{ label: "미진입 핵심 출처 · 경쟁사만 올라간 출처", domain: item.gap.domain, note: item.gap.note }]
      : []),
  ];
  const text =
    `AI의 참고서 ${item.label} AI 출처 공략 노트 측정 주 ${WEEK} 출처: GenRank.com ${item.intelNote} 편집국 메모 상위 3개 출처 집중도 AI 간 공통 출처율 평균 한 곳에만 올려서는 닿지 않습니다 ` +
    lines.map((l) => `${l.label} ${l.domain} ${l.note}`).join(" ");
  const font = await loadKoreanFont(text);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#faf6ee",
          color: "#1c1917",
          fontFamily: font ? "Noto Sans KR" : "sans-serif",
          padding: "34px 56px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <div style={{ display: "flex", fontSize: 42, fontWeight: 900 }}>
            {item.label} AI 출처 공략 노트
          </div>
          <div style={{ display: "flex", color: "#b91c1c", fontSize: 30, fontWeight: 700 }}>
            AI의 참고서
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 18, gap: 10 }}>
          {lines.map((l) => (
            <div
              key={l.label}
              style={{
                display: "flex",
                flexDirection: "column",
                background: "#fffdf8",
                border: "2px solid #e3d9c6",
                borderRadius: 18,
                padding: "9px 22px",
              }}
            >
              <div style={{ display: "flex", gap: 20, alignItems: "baseline" }}>
                <span style={{ display: "flex", color: "#b91c1c", fontSize: 25, fontWeight: 700 }}>
                  {l.label}
                </span>
                <span style={{ display: "flex", fontSize: 30, fontWeight: 900 }}>{l.domain}</span>
              </div>
              <div style={{ display: "flex", color: "#57534e", fontSize: 21, marginTop: 2 }}>
                {l.note}
              </div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", color: "#8f1d17", fontSize: 22, marginTop: 14, lineHeight: 1.45 }}>
          편집국 메모: 상위 3개 출처 집중도 {pct(item.concentrationTop3)}, AI 간 공통 출처율 평균{" "}
          {pct(item.agreementAvg)}. 한 곳에만 올려서는 닿지 않습니다.
        </div>
        <div style={{ display: "flex", color: "#57534e", fontSize: 23, marginTop: 8 }}>
          측정 주 {WEEK} · 출처: GenRank.com
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: font
        ? [{ name: "Noto Sans KR", data: font, weight: 700 as const, style: "normal" as const }]
        : undefined,
    }
  );
}

const ogFonts = (font: ArrayBuffer | null) =>
  font
    ? [{ name: "Noto Sans KR", data: font, weight: 700 as const, style: "normal" as const }]
    : undefined;

/** 역전 상태 카드: 업종+꺼진 출처를 공유하면 그 장면의 훅 문장이 뜬다. 다크 패널 문법. */
async function reversalCard(catKey: string | null, offId: string | null) {
  const state = reversalState(catKey, offId);
  if (!state) return homeCard();
  const { cat, source, faller, hook } = state;
  const text = `AI의 참고서 순위 역전 ${hook} ${source.label} → 측정 주 ${WEEK} 출처: GenRank.com 인용 출처 수 최근 4주 인용 연결 기준 추정치`;
  const font = await loadKoreanFont(text);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#16130e",
          color: "#f3ecdc",
          fontFamily: font ? "Noto Sans KR" : "sans-serif",
          padding: "60px 76px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <div style={{ display: "flex", color: "#f2d06b", fontSize: 30, fontWeight: 700 }}>
            01 · 순위 역전 · {cat.label}
          </div>
          <div style={{ display: "flex", color: "#a99e86", fontSize: 28, fontWeight: 700 }}>
            AI의 참고서
          </div>
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 62,
            fontWeight: 900,
            lineHeight: 1.32,
            marginTop: 56,
          }}
        >
          {hook}
        </div>
        {faller && faller.afterPos > faller.beforePos && (
          <div style={{ display: "flex", gap: 28, marginTop: 52, alignItems: "baseline" }}>
            <span style={{ display: "flex", fontSize: 40, fontWeight: 700, color: "#a99e86" }}>
              {faller.beforePos}위
            </span>
            <span style={{ display: "flex", fontSize: 40, color: "#f0a3a3" }}>→</span>
            <span style={{ display: "flex", fontSize: 64, fontWeight: 900, color: "#f2d06b" }}>
              {faller.afterPos}위
            </span>
            <span style={{ display: "flex", fontSize: 34, color: "#a99e86" }}>
              {source.label} 인용 연결 {fmt(faller.cut)}건 제외
            </span>
          </div>
        )}
        <div style={{ display: "flex", color: "#a99e86", fontSize: 26, marginTop: "auto" }}>
          인용 출처 수 = 최근 4주 인용 연결 기준 추정치 · 측정 주 {WEEK} · 출처: GenRank.com
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: ogFonts(font) }
  );
}

/** 업종 인텔리전스 카드: 집중도·공통 출처율·출처 이탈 리스크 핵심 수치. */
async function intelCard(catKey: string | null) {
  const cats = categories();
  const cat = cats.find((c) => c.key === catKey) ?? cats[0];
  const intel = categoryIntel(cat);
  const metrics = [
    {
      k: "출처 집중도",
      v: pct(intel.concentration.top3Share),
      d: `상위 3개 출처 점유율 (${intel.concentration.top.map((t) => t.domain).join(", ")})`,
    },
    {
      k: "AI 간 공통 출처율",
      v: pct(intel.agreement.avgOverlap),
      d: intel.agreement.minPair
        ? `${intel.agreement.minPair.a} ↔ ${intel.agreement.minPair.b} 공통 ${intel.agreement.minPair.common}곳`
        : "AI 6곳 평균",
    },
    {
      k: "출처 이탈 리스크",
      v: intel.mostVulnerable ? pct(intel.mostVulnerable.dependence) : "-",
      d: intel.mostVulnerable
        ? `${intel.mostVulnerable.name}, ${intel.mostVulnerable.topDomain} 의존도`
        : "",
    },
  ];
  const text =
    `AI의 참고서 ${cat.label} 인텔리전스 편집국 메모 측정 주 ${WEEK} 출처: GenRank.com ` +
    metrics.map((m) => `${m.k} ${m.v} ${m.d}`).join(" ") +
    ` ${intel.memo[0] ?? ""}`;
  const font = await loadKoreanFont(text);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#f8f5ee",
          color: "#171410",
          fontFamily: font ? "Noto Sans KR" : "sans-serif",
          padding: "56px 72px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <div style={{ display: "flex", fontSize: 52, fontWeight: 900 }}>
            {cat.label} 인텔리전스
          </div>
          <div style={{ display: "flex", color: "#b3261e", fontSize: 30, fontWeight: 700 }}>
            편집국 메모
          </div>
        </div>
        <div style={{ display: "flex", gap: 28, marginTop: 44 }}>
          {metrics.map((m) => (
            <div
              key={m.k}
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                borderTop: "4px solid #171410",
                paddingTop: 20,
              }}
            >
              <div style={{ display: "flex", color: "#b3261e", fontSize: 26, fontWeight: 700 }}>
                {m.k}
              </div>
              <div style={{ display: "flex", fontSize: 76, fontWeight: 900, marginTop: 8 }}>
                {m.v}
              </div>
              <div style={{ display: "flex", color: "#57534a", fontSize: 24, marginTop: 8, lineHeight: 1.45 }}>
                {m.d}
              </div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", color: "#57534a", fontSize: 26, marginTop: "auto" }}>
          측정 주 {WEEK} · 출처: GenRank.com
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: ogFonts(font) }
  );
}

/** 홈 기본 카드: 핵심 숫자 3종. */
async function homeCard() {
  const diet = dietRows();
  const totalAnswers = diet.reduce((a, d) => a + d.answers, 0);
  const top = topDomains(1)[0];
  const naver = diet.find((d) => d.name === "네이버 AI 브리핑");
  const chatgpt = diet.find((d) => d.name === "ChatGPT");
  const portal = (d?: (typeof diet)[number]) =>
    d ? pct(d.shares.find((s) => s.type === "portal")?.share ?? 0) : "-";
  const stats = [
    { k: "이번 주 AI 답변", v: `${fmt(totalAnswers)}건` },
    { k: "가장 많이 인용된 출처", v: top ? `${top.domain} ${fmt(top.responses)}회` : "-" },
    { k: "포털 인용 비율", v: `네이버 AI ${portal(naver)} VS ChatGPT ${portal(chatgpt)}` },
  ];
  const text =
    `AI의 참고서 What AI Reads AI는 뭘 보고 우리 브랜드를 추천할까 순위표 대신 그 순위를 만든 출처 목록을 봅니다 측정 주 ${WEEK} 출처: GenRank.com ` +
    stats.map((s) => `${s.k} ${s.v}`).join(" ");
  const font = await loadKoreanFont(text);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#f8f5ee",
          color: "#171410",
          fontFamily: font ? "Noto Sans KR" : "sans-serif",
          padding: "60px 76px",
        }}
      >
        <div style={{ display: "flex", color: "#b3261e", fontSize: 30, fontWeight: 700 }}>
          AI의 참고서 · What AI Reads : 브랜드 추천 출처 추적보 · 주간 측정 {WEEK} 주
        </div>
        <div style={{ display: "flex", fontSize: 76, fontWeight: 900, lineHeight: 1.18, marginTop: 30 }}>
          AI는 뭘 보고 우리 브랜드를 추천할까?
        </div>
        <div style={{ display: "flex", fontSize: 34, color: "#57534a", marginTop: 22 }}>
          순위표 대신, 그 순위를 만든 출처 목록을 봅니다.
        </div>
        <div style={{ display: "flex", gap: 32, marginTop: "auto" }}>
          {stats.map((s) => (
            <div
              key={s.k}
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                borderTop: "3px solid #171410",
                paddingTop: 16,
              }}
            >
              <div style={{ display: "flex", color: "#8b8578", fontSize: 24, fontWeight: 700 }}>
                {s.k}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: 33,
                  fontWeight: 900,
                  marginTop: 6,
                  lineHeight: 1.3,
                }}
              >
                {s.v}
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: ogFonts(font) }
  );
}


/** 색인 카드: 등재 여부와 핵심 기록을 한 장으로. */
async function indexCard(q: string) {
  const data = indexData();
  const r = searchIndex(data, q);
  const headline = indexHeadline(data, q);
  const stamp =
    r.kind === "domain" || r.kind === "brand"
      ? "색인 등재"
      : r.kind === "suggestions"
        ? "가까운 항목"
        : "참고서 밖";
  const stampColor = stamp === "색인 등재" ? "#1d6b45" : stamp === "참고서 밖" ? "#b3261e" : "#57534a";
  const name =
    r.kind === "domain" ? r.entry.domain : r.kind === "brand" ? r.entry.name : r.query;
  const text = `AI의 참고서 색인 ${stamp} ${name} ${headline} 측정 주 ${WEEK} 출처: GenRank.com 우리 도메인이 등재됐는지 찾아보기`;
  const font = await loadKoreanFont(text);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#f8f5ee",
          color: "#171410",
          fontFamily: font ? "Noto Sans KR" : "sans-serif",
          padding: "56px 72px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <div style={{ display: "flex", color: "#b3261e", fontSize: 30, fontWeight: 700 }}>
            08 · 참고서 색인
          </div>
          <div style={{ display: "flex", color: "#8b8578", fontSize: 28, fontWeight: 700 }}>
            AI의 참고서
          </div>
        </div>
        <div
          style={{
            display: "flex",
            alignSelf: "flex-start",
            marginTop: 44,
            border: `3px solid ${stampColor}`,
            color: stampColor,
            fontSize: 28,
            fontWeight: 900,
            padding: "6px 18px",
            transform: "rotate(-1.2deg)",
          }}
        >
          {stamp}
        </div>
        <div style={{ display: "flex", fontSize: 72, fontWeight: 900, lineHeight: 1.2, marginTop: 30 }}>
          {name}
        </div>
        <div style={{ display: "flex", fontSize: 36, color: "#57534a", lineHeight: 1.5, marginTop: 24 }}>
          {headline}
        </div>
        <div style={{ display: "flex", color: "#8b8578", fontSize: 26, marginTop: "auto" }}>
          측정 주 {WEEK} · 출처: GenRank.com · 우리 도메인도 찾아보기
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: ogFonts(font) }
  );
}

/** 업종 심층 카드: 업종 고유 인사이트 한 줄과 지표 3종. */
async function industryCard(catKey: string | null) {
  const cats = categories();
  const cat = cats.find((c) => c.key === catKey) ?? cats[0];
  const intel = categoryIntel(cat);
  const insight = industryInsight(cat);
  const metrics = [
    { k: "출처 집중도", v: pct(intel.concentration.top3Share) },
    { k: "AI 간 공통 출처율", v: pct(intel.agreement.avgOverlap) },
    {
      k: "출처 이탈 리스크",
      v: intel.mostVulnerable ? pct(intel.mostVulnerable.dependence) : "-",
    },
  ];
  const text =
    `AI의 참고서 업종 심층 ${cat.label} AI는 뭘 보고 추천할까 측정 주 ${WEEK} 출처: GenRank.com ${insight} ` +
    metrics.map((m) => `${m.k} ${m.v}`).join(" ");
  const font = await loadKoreanFont(text);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#f8f5ee",
          color: "#171410",
          fontFamily: font ? "Noto Sans KR" : "sans-serif",
          padding: "52px 72px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <div style={{ display: "flex", color: "#b3261e", fontSize: 29, fontWeight: 700 }}>
            업종 심층 · {cat.label}
          </div>
          <div style={{ display: "flex", color: "#8b8578", fontSize: 28, fontWeight: 700 }}>
            AI의 참고서
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 54, fontWeight: 900, lineHeight: 1.3, marginTop: 34 }}>
          {insight}
        </div>
        <div style={{ display: "flex", gap: 32, marginTop: "auto" }}>
          {metrics.map((m) => (
            <div
              key={m.k}
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                borderTop: "3px solid #171410",
                paddingTop: 14,
              }}
            >
              <div style={{ display: "flex", color: "#8b8578", fontSize: 23, fontWeight: 700 }}>
                {m.k}
              </div>
              <div style={{ display: "flex", fontSize: 44, fontWeight: 900, marginTop: 4 }}>{m.v}</div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", color: "#8b8578", fontSize: 24, marginTop: 22 }}>
          측정 주 {WEEK} · 출처: GenRank.com
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: ogFonts(font) }
  );
}
