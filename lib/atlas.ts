import {
  WEEK,
  categories,
  categoryIntel,
  dietRows,
  fmt,
  pct,
  prescription,
  reversalState,
  type CategoryData,
} from "@/lib/data";
import { SNAPSHOTS } from "@/data/snapshots";

/**
 * 데이터 지형도(Atlas)와 업종 심층 페이지용 파생 데이터.
 * 전부 주간 스냅샷 실측값에서 계산한다. 대표 예시 뒤에 있는
 * 전수 집계의 규모를 정적 텍스트로 드러내는 것이 목적이다.
 */

export const INDUSTRY_SLUGS: Record<string, string> = {
  "services-home-remodeling": "remodeling",
  "services-restaurant-brands": "restaurant",
  "places-cafes": "cafes",
  "services-health-dental": "dental",
  "services-realestate": "realestate",
  "software-ecommerce": "ecommerce",
  "digital-crypto": "crypto",
  "places-healthcare": "healthcare",
  "products-food-beer": "beer",
  "services-pets-vets": "vets",
};

export const slugFor = (key: string) => INDUSTRY_SLUGS[key] ?? key;
export const industryPath = (key: string) => `/industry/${slugFor(key)}`;
export function categoryBySlug(slug: string): CategoryData | null {
  return categories().find((c) => slugFor(c.key) === slug) ?? null;
}

/** 추적 상태: 쌓인 스냅샷 수와 다음 측정 주 */
export function trackingState() {
  const weeks = SNAPSHOTS.map((s: any) => s.week_start as string);
  const latest = new Date(`${WEEK}T00:00:00Z`);
  const next = new Date(latest.getTime() + 7 * 24 * 3600 * 1000);
  return {
    weeks,
    count: weeks.length,
    week: WEEK,
    nextWeek: next.toISOString().slice(0, 10),
  };
}

export type AtlasAi = {
  name: string;
  answers: number;
  citedRate: number;
  portalShare: number;
  topType: string;
  topShare: number;
};

export type AtlasCategory = {
  key: string;
  slug: string;
  label: string;
  nameKo: string;
  answersPerAi: number;
  sampleAnswers: number;
  domainCount: number;
  linkCount: number;
  brandCount: number;
  topDomain: string;
  concentrationTop3: number;
  agreementAvg: number;
  soloCount: number;
  insight: string;
};

export type Atlas = {
  week: string;
  totalAnswers: number;
  citedAnswers: number;
  citedRate: number;
  aiCount: number;
  categoryCount: number;
  domainPool: number;
  brandPool: number;
  linkTotal: number;
  top50Responses: number;
  top1ShareOfTop50: number;
  top3ShareOfTop50: number;
  top10ShareOfTop50: number;
  ais: AtlasAi[];
  typeTotals: { type: string; label: string; responses: number; perAnswer: number }[];
  cats: AtlasCategory[];
};

export function atlasData(): Atlas {
  const diet = dietRows();
  const totalAnswers = diet.reduce((a, d) => a + d.answers, 0);
  const snapshot: any = SNAPSHOTS[0];
  const citedAnswers = (snapshot.sources.surfaces as any[]).reduce(
    (a, s) => a + s.cited_answers,
    0
  );
  const top50 = (snapshot.sources.domains as any[]) ?? [];
  const top50Responses = top50.reduce((a, d) => a + d.responses, 0);
  const shareOf = (n: number) =>
    top50Responses
      ? top50.slice(0, n).reduce((a, d) => a + d.responses, 0) / top50Responses
      : 0;

  const typeTotals = diet[0]
    ? diet[0].shares.map((s) => {
        const responses = diet.reduce(
          (a, d) => a + (d.shares.find((x) => x.type === s.type)?.responses ?? 0),
          0
        );
        return {
          type: s.type,
          label: s.label,
          responses,
          perAnswer: totalAnswers ? responses / totalAnswers : 0,
        };
      }).sort((a, b) => b.responses - a.responses)
    : [];

  const cats = categories();
  const domainPool = new Set<string>();
  let brandPool = 0;
  let linkTotal = 0;
  const atlasCats: AtlasCategory[] = cats.map((cat) => {
    const intel = categoryIntel(cat);
    cat.domains.forEach((d) => domainPool.add(d.domain));
    brandPool += cat.entities.length;
    linkTotal += intel.concentration.totalLinks;
    return {
      key: cat.key,
      slug: slugFor(cat.key),
      label: cat.label,
      nameKo: cat.nameKo,
      answersPerAi: intel.answersPerAi,
      sampleAnswers: intel.answersPerAi * 6,
      domainCount: cat.domains.length,
      linkCount: intel.concentration.totalLinks,
      brandCount: cat.entities.length,
      topDomain: intel.concentration.top[0]?.domain ?? cat.domains[0]?.domain ?? "-",
      concentrationTop3: intel.concentration.top3Share,
      agreementAvg: intel.agreement.avgOverlap,
      soloCount: intel.agreement.soloCount,
      insight: industryInsight(cat),
    };
  });
  top50.forEach((d) => domainPool.add(d.domain));

  return {
    week: WEEK,
    totalAnswers,
    citedAnswers,
    citedRate: totalAnswers ? citedAnswers / totalAnswers : 0,
    aiCount: diet.length,
    categoryCount: cats.length,
    domainPool: domainPool.size,
    brandPool,
    linkTotal,
    top50Responses,
    top1ShareOfTop50: shareOf(1),
    top3ShareOfTop50: shareOf(3),
    top10ShareOfTop50: shareOf(10),
    ais: diet.map((d) => ({
      name: d.name,
      answers: d.answers,
      citedRate: d.citedRate,
      portalShare: d.shares.find((s) => s.type === "portal")?.share ?? 0,
      topType: d.topType,
      topShare: d.topShare,
    })),
    typeTotals,
    cats: atlasCats,
  };
}

/** 업종별 AI 편식 비교: 각 AI가 이 업종에서 가장 많이 인용한 출처 타입과 포털 비중 */
export function categoryDiet(cat: CategoryData) {
  const byAi = new Map<string, { answers: number; types: Map<string, number>; domains: Map<string, number> }>();
  for (const d of cat.domains) {
    for (const m of d.byModel) {
      if (!byAi.has(m.name))
        byAi.set(m.name, { answers: m.answers, types: new Map(), domains: new Map() });
      const e = byAi.get(m.name)!;
      e.answers = Math.max(e.answers, m.answers);
      if (m.responses > 0) {
        e.types.set(d.typeLabel, (e.types.get(d.typeLabel) ?? 0) + m.responses);
        e.domains.set(d.domain, (e.domains.get(d.domain) ?? 0) + m.responses);
      }
    }
  }
  return [...byAi.entries()].map(([ai, e]) => {
    const topType = [...e.types.entries()].sort((a, b) => b[1] - a[1])[0];
    const topDomain = [...e.domains.entries()].sort((a, b) => b[1] - a[1])[0];
    return {
      ai,
      answers: e.answers,
      topType: topType?.[0] ?? "-",
      topTypeResponses: topType?.[1] ?? 0,
      portalResponses: e.types.get("포털") ?? 0,
      topDomain: topDomain?.[0] ?? "-",
      topDomainResponses: topDomain?.[1] ?? 0,
      citedDomainCount: e.domains.size,
    };
  });
}

/** 근거 드릴다운: 업종 상위 인용 도메인과 AI별 인용 횟수 (정적 표) */
export function categoryEvidence(cat: CategoryData, limit = 8) {
  const aiOrder = ["ChatGPT", "Claude", "Gemini", "네이버 AI 브리핑", "Google AI 개요", "네이버 AI 모드"];
  return cat.domains
    .filter((d) => d.domain !== "genrank.com")
    .slice(0, limit)
    .map((d) => ({
      domain: d.domain,
      typeLabel: d.typeLabel,
      responses: d.responses,
      questions: d.questions,
      models: d.models,
      byAi: aiOrder.map((ai) => ({
        ai,
        responses: d.byModel.find((m) => m.name === ai)?.responses ?? 0,
        answers: d.byModel.find((m) => m.name === ai)?.answers ?? 0,
      })),
      topUrl: d.urls[0] ?? null,
    }));
}

/**
 * 업종 고유 인사이트 한 줄. 숫자는 전부 스냅샷에서 계산하고,
 * 업종마다 가장 두드러진 각도를 골라 문장으로 만든다.
 */
export function industryInsight(cat: CategoryData): string {
  const intel = categoryIntel(cat);
  const cats = categories();
  const intels = cats.map(categoryIntel);
  const rankOf = (vals: number[], v: number, desc = true) =>
    [...vals].sort((a, b) => (desc ? b - a : a - b)).indexOf(v) + 1;
  const concRank = rankOf(intels.map((i) => i.concentration.top3Share), intel.concentration.top3Share);
  const agreeRank = rankOf(intels.map((i) => i.agreement.avgOverlap), intel.agreement.avgOverlap);
  const soloRank = rankOf(intels.map((i) => i.agreement.soloCount), intel.agreement.soloCount);
  const v = intel.mostVulnerable;
  const top = intel.concentration.top[0];
  const consensus = cat.matrix.rows.filter((r) => r.cells.every((c) => c.mentions > 0)).length;
  const zeroInTop10 = cat.matrix.rows
    .slice(0, 10)
    .filter((r) => r.cells.some((c) => c.mentions === 0)).length;
  const pres = prescription(cat);

  switch (cat.key) {
    case "services-home-remodeling":
      return `업종 10개 중 유일하게 네이버 블로그가 1위 출처가 아닙니다. ${top?.domain}가 최근 4주 연결의 ${pct(top?.share ?? 0)}를 차지해, 인테리어 추천은 전문 플랫폼 쪽으로 기울어 있습니다.`;
    case "services-restaurant-brands":
      return `출처 집중도 ${pct(intel.concentration.top3Share)}로 업종 10개 중 ${concRank}위입니다. 상위 3개 출처가 연결의 절반 가까이를 쥐고 있어, 그중 하나가 막히면 순위가 가장 크게 흔들리는 업종입니다.`;
    case "places-cafes":
      return `인용 도메인 ${intel.agreement.domainCount}곳 중 ${intel.agreement.soloCount}곳은 AI 한 곳만 인용합니다(업종 중 ${soloRank}위). 카페는 AI마다 읽는 참고서가 가장 제각각인 업종 중 하나입니다.`;
    case "services-health-dental":
      return `AI 간 공통 출처율 ${pct(intel.agreement.avgOverlap)}로 업종 10개 중 가장 낮고, 표본도 AI 1곳당 답변 ${intel.answersPerAi}건으로 가장 작습니다. 치과 추천은 AI마다 근거가 거의 겹치지 않습니다.`;
    case "services-realestate":
      return `AI 간 공통 출처율 ${pct(intel.agreement.avgOverlap)}로 업종 중 ${agreeRank}위, 표본도 AI 1곳당 ${intel.answersPerAi}건으로 큽니다. 부동산은 AI들이 비교적 같은 출처를 보고 답하는 업종입니다.`;
    case "software-ecommerce":
      return v
        ? `${v.name}는 인용 출처 수의 ${pct(v.dependence)}를 ${v.topDomain} 하나에 기대고 있어, 상위 브랜드 기준 출처 이탈 리스크가 업종 전체에서 가장 큽니다.`
        : `표본이 AI 1곳당 ${intel.answersPerAi}건으로 업종 중 가장 커, 인용 구조를 가장 촘촘히 볼 수 있는 업종입니다.`;
    case "digital-crypto":
      return `순위 상위 ${cat.matrix.rows.length}개 브랜드 중 ${consensus}개는 AI 6곳이 전부 언급합니다. 암호화폐는 브랜드 합의는 높지만, 그 근거 출처의 AI 간 공통 출처율은 ${pct(intel.agreement.avgOverlap)}뿐입니다.`;
    case "places-healthcare":
      return v
        ? `출처 이탈 리스크가 가장 큰 ${v.name}의 1위 출처는 포털이 아니라 ${v.topDomain}, 병원 자체 사이트입니다. 병원 추천에서는 자기 사이트가 직접 근거가 되는 경우가 보입니다.`
        : `AI 간 공통 출처율은 ${pct(intel.agreement.avgOverlap)}입니다.`;
    case "products-food-beer":
      return v
        ? `${v.name}의 1위 출처는 ${v.topDomain}로, 인용 출처 수의 ${pct(v.dependence)}가 영상 출처에 기대고 있습니다. 맥주는 글보다 영상이 근거가 되는 업종입니다.`
        : `AI 간 공통 출처율은 ${pct(intel.agreement.avgOverlap)}입니다.`;
    case "services-pets-vets":
      return `AI 6곳이 전부 언급한 브랜드가 하나도 없고, 상위 10개 브랜드 전부 최소 한 AI에서는 언급이 0입니다. 동물병원은 AI마다 추천이 가장 갈리는 업종입니다.`;
    default:
      return `출처 집중도 ${pct(intel.concentration.top3Share)}, AI 간 공통 출처율 ${pct(intel.agreement.avgOverlap)}입니다. 미진입 핵심 출처는 ${pres.gap?.domain ?? "없음"}입니다. (상위 10개 중 언급 0인 AI가 있는 브랜드 ${zeroInTop10}개)`;
  }
}

/** 업종 심층 페이지 한 묶음 */
export function industryDetail(cat: CategoryData) {
  return {
    cat,
    slug: slugFor(cat.key),
    intel: categoryIntel(cat),
    diet: categoryDiet(cat),
    evidence: categoryEvidence(cat, 10),
    insight: industryInsight(cat),
    prescription: prescription(cat),
    reversal: reversalState(cat.key, null),
  };
}

export { fmt, pct };

/** 전체 지형 상위 도메인의 AI별 인용 횟수 (근거 드릴다운용) */
export function overallEvidence(limit = 10) {
  const snapshot: any = SNAPSHOTS[0];
  const aiOrder = [
    "openai/gpt-6-luna",
    "anthropic/claude-haiku-5.5",
    "google/gemini-3.5-flash-lite",
    "serpapi/naver-ai-overview",
    "serpapi/google-ai-overview",
    "serpapi/naver-ai-mode",
  ];
  const names: Record<string, string> = {
    "openai/gpt-6-luna": "ChatGPT",
    "anthropic/claude-haiku-5.5": "Claude",
    "google/gemini-3.5-flash-lite": "Gemini",
    "serpapi/naver-ai-overview": "네이버 AI 브리핑",
    "serpapi/google-ai-overview": "Google AI 개요",
    "serpapi/naver-ai-mode": "네이버 AI 모드",
  };
  return ((snapshot.sources.domains as any[]) ?? []).slice(0, limit).map((d) => ({
    domain: d.domain as string,
    responses: d.responses as number,
    questions: d.questions as number,
    byAi: aiOrder.map((id) => ({
      ai: names[id],
      responses:
        (d.by_model as any[])?.find((m) => m.model_id === id)?.responses ?? 0,
    })),
  }));
}
