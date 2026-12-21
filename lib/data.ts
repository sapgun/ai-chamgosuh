import { SNAPSHOTS } from "@/data/snapshots";
import { REGIONAL as regionalData } from "@/data/regional";
import type { IndexData, IndexDomain, IndexBrand } from "@/lib/index-search";

const snapshot = SNAPSHOTS[0];
const previousSnapshot = SNAPSHOTS[1] ?? null;

export const WEEK: string = snapshot.week_start;
export const PREV_WEEK: string | null = previousSnapshot?.week_start ?? null;
export const COLLECTED_AT = snapshot.collected_at;

export const AI_NAMES: Record<string, string> = {
  "openai/gpt-6-luna": "ChatGPT",
  "serpapi/naver-ai-overview": "네이버 AI 브리핑",
  "anthropic/claude-haiku-5.5": "Claude",
  "google/gemini-3.5-flash-lite": "Gemini",
  "serpapi/google-ai-overview": "Google AI 개요",
  "serpapi/naver-ai-mode": "네이버 AI 모드",
};

export const TYPE_NAMES: Record<string, string> = {
  portal: "포털",
  social: "소셜",
  community: "커뮤니티",
  directory: "디렉터리",
  shopping: "쇼핑",
  media: "언론",
  reference: "레퍼런스",
  public: "공공",
  other: "기타",
};

// 종이 질감에 맞춘 절제된 편집 팔레트 (브랜드 원색 무지개 금지)
export const TYPE_COLORS: Record<string, string> = {
  portal: "#2e7d4f",
  social: "#b04a5e",
  community: "#c08a2d",
  directory: "#3d5a80",
  shopping: "#6d5a8f",
  media: "#0f5f57",
  reference: "#6b7280",
  public: "#3a7ca5",
  other: "#a89f8d",
};

type ByModel = { model_id: string; responses: number; questions: number; answers: number };

export type DietRow = {
  modelId: string;
  name: string;
  answers: number;
  citedRate: number;
  shares: { type: string; label: string; color: string; share: number; responses: number }[];
  topType: string;
  topShare: number;
};

/** AI 6곳의 출처 타입 편식 비율 (전체 인덱스, 이번 주) */
export function dietRows(): DietRow[] {
  const s = snapshot.sources as any;
  return s.surfaces.map((surface: any) => {
    const shares = s.types
      .map((t: any) => {
        const cell: ByModel | undefined = t.by_model.find(
          (m: ByModel) => m.model_id === surface.model_id
        );
        const responses = cell?.responses ?? 0;
        return {
          type: t.type,
          label: TYPE_NAMES[t.type] ?? t.type,
          color: TYPE_COLORS[t.type] ?? "#999",
          responses,
          share: surface.answers ? responses / surface.answers : 0,
        };
      })
      .sort((a: any, b: any) => b.share - a.share);
    return {
      modelId: surface.model_id,
      name: AI_NAMES[surface.model_id] ?? surface.model_id,
      answers: surface.answers,
      citedRate: surface.answers ? surface.cited_answers / surface.answers : 0,
      shares,
      topType: shares[0]?.label ?? "-",
      topShare: shares[0]?.share ?? 0,
    };
  });
}

export function topDomains(limit = 12) {
  const s = snapshot.sources as any;
  return (s.domains as any[]).slice(0, limit).map((d) => ({
    domain: d.domain,
    type: d.type,
    typeLabel: TYPE_NAMES[d.type] ?? d.type,
    color: TYPE_COLORS[d.type] ?? "#999",
    responses: d.responses,
    questions: d.questions,
  }));
}

export type CategoryData = {
  key: string;
  label: string;
  nameKo: string;
  domains: {
    domain: string;
    type: string;
    typeLabel: string;
    color: string;
    responses: number;
    questions: number;
    models: number;
    urls: { url: string; title: string; responses: number }[];
    byModel: { name: string; responses: number; answers: number }[];
  }[];
  entities: { id: string; name: string; rank: number }[];
  links: { domain: string; entity_id: string; answers: number }[];
  rankings: { name: string; rank: number; score: number; previousRank: number | null }[];
  matrix: {
    surfaces: string[];
    rows: { name: string; rank: number; cells: { mentions: number; trials: number }[] }[];
  };
};

export function categories(): CategoryData[] {
  return (snapshot.categories as any[]).map((c) => ({
    key: c.key,
    label: c.label,
    nameKo: c.citations.category?.name_ko ?? c.label,
    domains: (c.citations.domains ?? []).map((d: any) => ({
      domain: d.domain,
      type: d.type,
      typeLabel: TYPE_NAMES[d.type] ?? d.type,
      color: TYPE_COLORS[d.type] ?? "#999",
      responses: d.responses,
      questions: d.questions,
      models: d.models,
      urls: (d.urls ?? []).slice(0, 3),
      byModel: (d.by_model ?? []).map((m: ByModel) => ({
        name: AI_NAMES[m.model_id] ?? m.model_id,
        responses: m.responses,
        answers: m.answers,
      })),
    })),
    entities: (c.graph.sources?.entities ?? []).map((e: any) => ({
      id: e.id,
      name: e.name,
      rank: e.rank,
    })),
    links: c.graph.sources?.links ?? [],
    rankings: (c.rankings.rankings ?? []).map((r: any) => ({
      name: r.name,
      rank: r.rank,
      score: r.score,
      previousRank: r.previous_rank ?? null,
    })),
    matrix: {
      surfaces: (c.matrix.surfaces ?? []).map(
        (s: any) => AI_NAMES[s.model_id] ?? s.name ?? s.model_id
      ),
      rows: (c.matrix.rows ?? []).slice(0, 10).map((r: any) => ({
        name: r.name,
        rank: r.rank,
        cells: (r.cells ?? []).map((cell: any) => ({
          mentions: cell.mentions,
          trials: cell.trials,
        })),
      })),
    },
  }));
}

export const fmt = (n: number) => n.toLocaleString("ko-KR");
export const pct = (x: number, digits = 0) => `${(x * 100).toFixed(digits)}%`;

/* ---------- 순위 역전 시뮬레이션 ---------- */

export type ReversalSource = {
  id: string;
  label: string;
  /** entityId -> 이 출처를 끄면 빠지는 인용 출처 수 */
  cuts: Record<string, number>;
  totalCut: number;
};
export type ReversalCategory = {
  key: string;
  label: string;
  entities: { id: string; name: string; rank: number; support: number }[];
  sources: ReversalSource[];
};

const SOURCE_GROUPS: { id: string; label: string; domains: string[] }[] = [
  { id: "naver-blog", label: "네이버 블로그", domains: ["blog.naver.com", "m.blog.naver.com"] },
  { id: "youtube", label: "유튜브", domains: ["youtube.com"] },
  { id: "naver-map", label: "네이버 지도·플레이스", domains: ["map.naver.com", "place.naver.com", "m.place.naver.com"] },
];

/**
 * 업종별 브랜드 인용 출처 수(최근 4주 graph links 인용 연결 합)과
 * 주요 출처를 껐을 때 빠지는 양. 화면에서 순위 역전을 애니메이션한다.
 * 인용 출처 수 순위는 GenRank 공식 순위가 아니라 인용 연결 기준 추정치다.
 */
export function reversalData(): ReversalCategory[] {
  return categories().map((cat) => {
    const support = new Map<string, number>();
    for (const l of cat.links) support.set(l.entity_id, (support.get(l.entity_id) ?? 0) + l.answers);
    const entities = cat.entities
      .map((e) => ({ ...e, support: support.get(e.id) ?? 0 }))
      .filter((e) => e.support > 0)
      .sort((a, b) => b.support - a.support)
      .slice(0, 10);
    const ids = new Set(entities.map((e) => e.id));

    const grouped = new Set(SOURCE_GROUPS.flatMap((g) => g.domains));
    const domainTotals = new Map<string, number>();
    for (const l of cat.links) {
      if (ids.has(l.entity_id)) domainTotals.set(l.domain, (domainTotals.get(l.domain) ?? 0) + l.answers);
    }
    const topSingle = [...domainTotals.entries()]
      .filter(([d]) => !grouped.has(d) && d !== "genrank.com")
      .sort((a, b) => b[1] - a[1])[0];

    const defs = [
      ...SOURCE_GROUPS,
      ...(topSingle ? [{ id: topSingle[0], label: topSingle[0], domains: [topSingle[0]] }] : []),
    ];
    const sources: ReversalSource[] = defs
      .map((def) => {
        const cuts: Record<string, number> = {};
        let totalCut = 0;
        for (const l of cat.links) {
          if (def.domains.includes(l.domain) && ids.has(l.entity_id)) {
            cuts[l.entity_id] = (cuts[l.entity_id] ?? 0) + l.answers;
            totalCut += l.answers;
          }
        }
        return { id: def.id, label: def.label, cuts, totalCut };
      })
      .filter((s) => s.totalCut > 0)
      .sort((a, b) => b.totalCut - a.totalCut)
      .slice(0, 3);
    return { key: cat.key, label: cat.label, entities, sources };
  });
}

/* ---------- 업종별 공략 노트 카드 ---------- */

export type PrescriptionRow = {
  ai: string;
  domain: string | null;
  responses: number;
  answers: number;
  note: string;
};
export type Prescription = {
  key: string;
  label: string;
  rows: PrescriptionRow[];
  gap: { domain: string; responses: number; models: number; note: string } | null;
  /** 편집국 메모 한 줄: 집중도·AI 간 공통 출처율 (categoryIntel에서 산출) */
  intelNote: string;
  concentrationTop3: number;
  agreementAvg: number;
};

const PRESCRIPTION_AIS = ["ChatGPT", "네이버 AI 브리핑", "Gemini"];

/**
 * 공략 노트 산출: 이번 주 citations의 AI별 인용(by_model)에서
 * 각 AI가 가장 많이 인용한 도메인을 공략 1순위로 뽑는다.
 * 미진입 핵심 출처는 인용 상위권인데 인용하는 AI가 2곳 이하인 도메인.
 * 표본이 작은 업종은 답변 수를 그대로 병기해 과장을 막는다.
 */
export function prescription(cat: CategoryData): Prescription {
  const doms = cat.domains.filter((d) => d.domain !== "genrank.com");
  const chosen = new Set<string>();
  const rows: PrescriptionRow[] = PRESCRIPTION_AIS.map((ai) => {
    let best: { domain: string; responses: number; answers: number } | null = null;
    for (const d of doms) {
      const cell = d.byModel.find((m) => m.name === ai);
      if (!cell) continue;
      if (!best || cell.responses > best.responses)
        best = { domain: d.domain, responses: cell.responses, answers: cell.answers };
    }
    const found = best as { domain: string; responses: number; answers: number } | null;
    if (!found || found.responses === 0) {
      return {
        ai,
        domain: null,
        responses: 0,
        answers: found?.answers ?? 0,
        note: "이번 주 이 AI 답변에서 인용된 출처가 없습니다. 먼저 들어가는 쪽이 빈자리를 차지합니다.",
      };
    }
    chosen.add(found.domain);
    return {
      ai,
      domain: found.domain,
      responses: found.responses,
      answers: found.answers,
      note: `이번 주 ${ai} 답변 ${found.answers}건 중 ${found.responses}건이 인용했습니다.`,
    };
  });
  const gapDomain = doms
    .slice(0, 15)
    .filter((d) => d.models <= 2 && !chosen.has(d.domain))
    .sort((a, b) => b.responses - a.responses)[0];
  const intel = categoryIntel(cat);
  return {
    key: cat.key,
    label: cat.label,
    rows,
    intelNote: `편집국 메모: 이 업종 출처-브랜드 연결의 ${pct(intel.concentration.top3Share)}는 상위 3개 출처가 차지하고, AI 간 공통 출처율은 평균 ${pct(intel.agreement.avgOverlap)}뿐입니다. 한 곳에만 올려서는 닿지 않습니다.`,
    concentrationTop3: intel.concentration.top3Share,
    agreementAvg: intel.agreement.avgOverlap,
    gap: gapDomain
      ? {
          domain: gapDomain.domain,
          responses: gapDomain.responses,
          models: gapDomain.models,
          note: `이번 주 총 ${gapDomain.responses}회 인용됐지만 인용하는 AI는 ${gapDomain.models}곳뿐입니다. 경쟁이 덜 붐비는 자리입니다.`,
        }
      : null,
  };
}

export function prescriptions(): Prescription[] {
  return categories().map(prescription);
}

/* ---------- 업종 인텔리전스: 집중도 · AI 간 공통 출처율 · 출처 이탈 리스크 ---------- */

export type CategoryIntel = {
  key: string;
  label: string;
  /** AI 1곳당 이번 주 카테고리 답변 수 (표본 크기) */
  answersPerAi: number;
  /** 출처 집중도: 최근 4주 graph links, GenRank.com 제외, 수집된 출처 기준 */
  concentration: {
    top3Share: number;
    top: { domain: string; share: number }[];
    domainCount: number;
    totalLinks: number;
  };
  /** AI 간 출처 공통 출처율: 이번 주 citations by_model 도메인 집합의 자카드 평균 */
  agreement: {
    avgOverlap: number;
    minPair: { a: string; b: string; common: number; overlap: number } | null;
    commonSources: { domain: string; models: number }[];
    soloCount: number;
    domainCount: number;
  };
  /** 출처 이탈 리스크: 인용 출처 수 상위 브랜드의 1위 출처 의존도 */
  vulnerability: {
    name: string;
    support: number;
    topDomain: string;
    dependence: number;
  }[];
  mostVulnerable: { name: string; topDomain: string; dependence: number } | null;
  /** 데이터에서 자동 생성한 편집국 메모 문장 */
  memo: string[];
};

/**
 * 업종 인텔리전스 지표. 전부 스냅샷 실측값에서 계산하고,
 * 계산 범위(수집된 출처 수, 표본 답변 수)를 함께 반환해 화면에 병기한다.
 * - 집중도: 최근 4주 출처-브랜드 인용 연결(graph links) 중 상위 3개 출처 점유율.
 *   GenRank.com 자체 인용은 제외한다.
 * - 공통 출처율: 이번 주 각 AI가 인용한 도메인 집합끼리의 자카드 유사도 평균.
 * - 출처 이탈 리스크: 브랜드 인용 출처 수 중 1위 출처가 차지하는 비율.
 */
export function categoryIntel(cat: CategoryData): CategoryIntel {
  const answersPerAi = Math.max(
    0,
    ...cat.domains.flatMap((d) => d.byModel.map((m) => m.answers))
  );

  // 집중도
  const domTotals = new Map<string, number>();
  for (const l of cat.links) {
    if (l.domain === "genrank.com") continue;
    domTotals.set(l.domain, (domTotals.get(l.domain) ?? 0) + l.answers);
  }
  const totalLinks = [...domTotals.values()].reduce((a, b) => a + b, 0);
  const sortedDoms = [...domTotals.entries()].sort((a, b) => b[1] - a[1]);
  const top = sortedDoms.slice(0, 3).map(([domain, v]) => ({
    domain,
    share: totalLinks ? v / totalLinks : 0,
  }));
  const top3Share = top.reduce((a, t) => a + t.share, 0);

  // AI 간 공통 출처율
  const sets = new Map<string, Set<string>>();
  for (const d of cat.domains) {
    for (const m of d.byModel) {
      if (m.responses > 0) {
        if (!sets.has(m.name)) sets.set(m.name, new Set());
        sets.get(m.name)!.add(d.domain);
      }
    }
  }
  const aiNames = [...sets.keys()];
  let overlapSum = 0;
  let pairCount = 0;
  let minPair: CategoryIntel["agreement"]["minPair"] = null;
  for (let i = 0; i < aiNames.length; i++) {
    for (let j = i + 1; j < aiNames.length; j++) {
      const a = sets.get(aiNames[i])!;
      const b = sets.get(aiNames[j])!;
      const common = [...a].filter((x) => b.has(x)).length;
      const union = new Set([...a, ...b]).size;
      const overlap = union ? common / union : 0;
      overlapSum += overlap;
      pairCount++;
      if (!minPair || overlap < minPair.overlap)
        minPair = { a: aiNames[i], b: aiNames[j], common, overlap };
    }
  }
  const avgOverlap = pairCount ? overlapSum / pairCount : 0;
  const commonSources = cat.domains
    .filter((d) => d.models >= 4 && d.domain !== "genrank.com")
    .slice(0, 3)
    .map((d) => ({ domain: d.domain, models: d.models }));
  const soloCount = cat.domains.filter((d) => d.models === 1).length;

  // 출처 이탈 리스크
  const nameOf = new Map(cat.entities.map((e) => [e.id, e.name]));
  const support = new Map<string, number>();
  const perBrand = new Map<string, Map<string, number>>();
  for (const l of cat.links) {
    if (!nameOf.has(l.entity_id) || l.domain === "genrank.com") continue;
    support.set(l.entity_id, (support.get(l.entity_id) ?? 0) + l.answers);
    if (!perBrand.has(l.entity_id)) perBrand.set(l.entity_id, new Map());
    const m = perBrand.get(l.entity_id)!;
    m.set(l.domain, (m.get(l.domain) ?? 0) + l.answers);
  }
  const vulnAll = [...support.entries()]
    .map(([id, sum]) => {
      const topDom = [...(perBrand.get(id)?.entries() ?? [])].sort((a, b) => b[1] - a[1])[0];
      return {
        name: nameOf.get(id) ?? id,
        support: sum,
        topDomain: topDom?.[0] ?? "-",
        dependence: sum && topDom ? topDom[1] / sum : 0,
      };
    })
    .sort((a, b) => b.support - a.support);
  const vulnerability = vulnAll.slice(0, 5);
  const mostVulnerable =
    [...vulnAll.slice(0, 10)].sort((a, b) => b.dependence - a.dependence)[0] ?? null;

  // 편집국 메모: 실제 수치가 들어간 자동 문장
  const memo: string[] = [];
  if (top.length === 3) {
    memo.push(
      `${cat.label} AI 추천의 출처-브랜드 연결은 상위 3개 출처(${top.map((t) => t.domain).join(", ")})가 ${pct(top3Share)}를 차지합니다. 수집된 출처 ${domTotals.size}곳 중 3곳에 몰린 구조입니다.`
    );
  }
  if (minPair) {
    memo.push(
      `AI 6곳이 ${cat.label}에서 인용한 출처의 AI 간 공통 출처율은 평균 ${pct(avgOverlap)}뿐입니다. ${minPair.common === 0 ? `${minPair.a}와 ${minPair.b}는 겹치는 출처가 단 한 곳도 없습니다.` : `${minPair.a}와 ${minPair.b}의 공통 출처는 ${minPair.common}곳뿐입니다.`} AI마다 참고서가 다릅니다.`
    );
  }
  if (mostVulnerable) {
    memo.push(
      `${mostVulnerable.name}는 인용 출처 수의 ${pct(mostVulnerable.dependence)}를 ${mostVulnerable.topDomain} 하나에 기대고 있어 상위 10개 브랜드 중 출처 이탈 리스크가 가장 큽니다. 그 출처가 막히면 인용 출처 수의 ${pct(mostVulnerable.dependence)}가 한 번에 빠집니다.`
    );
  }

  return {
    key: cat.key,
    label: cat.label,
    answersPerAi,
    concentration: { top3Share, top, domainCount: domTotals.size, totalLinks },
    agreement: {
      avgOverlap,
      minPair,
      commonSources,
      soloCount,
      domainCount: cat.domains.length,
    },
    vulnerability,
    mostVulnerable: mostVulnerable
      ? {
          name: mostVulnerable.name,
          topDomain: mostVulnerable.topDomain,
          dependence: mostVulnerable.dependence,
        }
      : null,
    memo,
  };
}

export function categoryIntels(): CategoryIntel[] {
  return categories().map(categoryIntel);
}

/** 역전 상태(업종+꺼진 출처)의 훅 문장. OG·공유 문구·메타데이터에서 재사용한다. */
export function reversalState(key?: string | null, offId?: string | null) {
  const data = reversalData();
  const cat = data.find((d) => d.key === key) ?? data.find((d) => d.key === "services-restaurant-brands") ?? data[0];
  const source = cat.sources.find((s) => s.id === offId) ?? cat.sources[0] ?? null;
  if (!source) return null;
  const rows = cat.entities.map((e, i) => ({
    ...e,
    beforePos: i + 1,
    left: e.support - (source.cuts[e.id] ?? 0),
    cut: source.cuts[e.id] ?? 0,
  }));
  const after = [...rows].sort((a, b) => b.left - a.left);
  const pos = new Map(after.map((e, i) => [e.id, i + 1]));
  const withPos = rows.map((r) => ({ ...r, afterPos: pos.get(r.id) ?? r.beforePos }));
  const faller = [...withPos].sort(
    (a, b) => b.afterPos - b.beforePos - (a.afterPos - a.beforePos)
  )[0];
  const hook =
    faller && faller.afterPos > faller.beforePos
      ? `${cat.label} 인용 출처 수 ${faller.beforePos}위 ${faller.name}, ${source.label}를 끄면 ${faller.afterPos}위로 떨어집니다.`
      : `${cat.label} 브랜드 순위는 어떤 출처 위에 서 있을까요?`;
  return { cat, source, faller, hook, rows: withPos };
}

/* ---------- 지역 (부산·해운대) ---------- */

export type RegionalItem = {
  label: string;
  question: string;
  week: string;
  entityCount: number;
  /** AI 6곳 중 몇 곳이 언급했는지 */
  topEntities: { name: string; models: number }[];
  topDomains: { domain: string; count: number }[];
  consensus: string | null;
};

export function regional(): RegionalItem[] {
  return ((regionalData as any).items as any[]).map((it) => {
    const ent = new Map<string, number>();
    const dom = new Map<string, number>();
    for (const m of it.models) {
      for (const e of new Set<string>(m.entities)) ent.set(e, (ent.get(e) ?? 0) + 1);
      for (const c of m.citations as string[]) dom.set(c, (dom.get(c) ?? 0) + 1);
    }
    const topEntities = [...ent.entries()]
      .map(([name, models]) => ({ name, models }))
      .sort((a, b) => b.models - a.models)
      .slice(0, 5);
    return {
      label: it.label,
      question: it.question,
      week: it.week_start,
      entityCount: it.entity_count,
      topEntities,
      topDomains: [...dom.entries()]
        .map(([domain, count]) => ({ domain, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 4),
      consensus: topEntities[0]?.models === it.models.length ? topEntities[0].name : null,
    };
  });
}

/* ---------- 주간 변동 (스냅샷 2개 이상일 때 켜짐) ---------- */

export type WeeklyDiff = {
  week: string;
  prevWeek: string;
  risers: { domain: string; now: number; before: number; delta: number }[];
  fallers: { domain: string; now: number; before: number; delta: number }[];
} | null;

export function weeklyDiff(): WeeklyDiff {
  if (!previousSnapshot) return null;
  const now = new Map<string, number>(
    ((snapshot.sources as any).domains as any[]).map((d) => [d.domain, d.responses])
  );
  const before = new Map<string, number>(
    ((previousSnapshot.sources as any).domains as any[]).map((d) => [d.domain, d.responses])
  );
  const rows = [...now.entries()].map(([domain, n]) => ({
    domain,
    now: n,
    before: before.get(domain) ?? 0,
    delta: n - (before.get(domain) ?? 0),
  }));
  return {
    week: WEEK,
    prevWeek: previousSnapshot.week_start,
    risers: [...rows].sort((a, b) => b.delta - a.delta).slice(0, 5),
    fallers: [...rows].sort((a, b) => a.delta - b.delta).slice(0, 5),
  };
}

/* ---------- 참고서 색인 데이터 ---------- */


/**
 * 색인 조회용 압축 데이터. 스냅샷 전체를 클라이언트에 보내지 않고
 * 도메인 241곳·브랜드 300개의 등재 정보만 추린다.
 * - 도메인: 업종별 citations(이번 주) + 전체 지형(/sources 상위 50) + 연결 브랜드(graph links 최근 4주)
 * - 브랜드: 공식 순위 + 인용 출처 수(graph links 합) + 연결된 출처 + matrix 언급
 */
export function indexData(): IndexData {
  const cats = categories();
  const overall = new Map<string, { responses: number; questions: number }>(
    ((snapshot.sources as any).domains as any[]).map((d) => [
      d.domain,
      { responses: d.responses, questions: d.questions },
    ])
  );

  const domainMap = new Map<string, IndexDomain>();
  const ensureDomain = (domain: string, typeLabel: string): IndexDomain => {
    let e = domainMap.get(domain);
    if (!e) {
      const o = overall.get(domain);
      e = {
        domain,
        typeLabel,
        catResponses: 0,
        overallResponses: o?.responses ?? null,
        overallQuestions: o?.questions ?? null,
        hits: [],
        linkedBrands: [],
      };
      domainMap.set(domain, e);
    }
    return e;
  };

  const brands: IndexBrand[] = [];
  for (const cat of cats) {
    const nameOf = new Map(cat.entities.map((e) => [e.id, e.name]));
    for (const d of cat.domains) {
      const e = ensureDomain(d.domain, d.typeLabel);
      e.catResponses += d.responses;
      e.hits.push({
        catKey: cat.key,
        catLabel: cat.label,
        responses: d.responses,
        questions: d.questions,
        models: d.models,
        byModel: d.byModel.filter((m) => m.responses > 0),
      });
    }
    // 연결 브랜드: graph links를 도메인별로 모아 상위만 남긴다
    const byDomain = new Map<string, Map<string, number>>();
    const support = new Map<string, number>();
    const perBrand = new Map<string, Map<string, number>>();
    for (const l of cat.links) {
      const name = nameOf.get(l.entity_id);
      if (!name) continue;
      support.set(l.entity_id, (support.get(l.entity_id) ?? 0) + l.answers);
      if (!perBrand.has(l.entity_id)) perBrand.set(l.entity_id, new Map());
      const pb = perBrand.get(l.entity_id)!;
      pb.set(l.domain, (pb.get(l.domain) ?? 0) + l.answers);
      if (!byDomain.has(l.domain)) byDomain.set(l.domain, new Map());
      const bd = byDomain.get(l.domain)!;
      bd.set(name, (bd.get(name) ?? 0) + l.answers);
    }
    for (const [domain, m] of byDomain) {
      const e = domainMap.get(domain);
      if (!e) continue;
      for (const [name, answers] of [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4)) {
        e.linkedBrands.push({ catLabel: cat.label, name, answers });
      }
    }
    const matrixByName = new Map(cat.matrix.rows.map((r) => [r.name, r]));
    for (const ent of cat.entities) {
      const row = matrixByName.get(ent.name);
      brands.push({
        name: ent.name,
        catKey: cat.key,
        catLabel: cat.label,
        rank: ent.rank,
        support: support.get(ent.id) ?? 0,
        topSources: [...(perBrand.get(ent.id)?.entries() ?? [])]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([domain, answers]) => ({ domain, answers })),
        mentions: row
          ? row.cells.map((c, i) => ({
              ai: cat.matrix.surfaces[i] ?? `AI ${i + 1}`,
              mentions: c.mentions,
              trials: c.trials,
            }))
          : null,
      });
    }
  }
  // 전체 지형에만 있고 업종 패널에는 없는 도메인도 색인에 넣는다
  for (const d of (snapshot.sources as any).domains as any[]) {
    ensureDomain(d.domain, TYPE_NAMES[d.type] ?? d.type);
  }
  const domains = [...domainMap.values()]
    .map((e) => ({
      ...e,
      hits: e.hits.sort((a, b) => b.responses - a.responses),
      linkedBrands: e.linkedBrands.sort((a, b) => b.answers - a.answers).slice(0, 6),
    }))
    .sort((a, b) => b.catResponses - a.catResponses);

  return {
    week: WEEK,
    domains,
    brands,
    categories: cats.map((cat) => ({
      key: cat.key,
      label: cat.label,
      answersPerAi: Math.max(0, ...cat.domains.flatMap((d) => d.byModel.map((m) => m.answers))),
      topDomains: cat.domains
        .filter((d) => d.domain !== "genrank.com")
        .slice(0, 5)
        .map((d) => ({ domain: d.domain, responses: d.responses, models: d.models })),
    })),
    domainCount: domains.length,
    brandCount: brands.length,
  };
}
