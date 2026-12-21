import { SNAPSHOTS } from "@/data/snapshots";
import regionalData from "@/data/regional-2026-12-20.json";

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
  /** entityId -> 이 출처를 끄면 빠지는 지지량 */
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
 * 업종별 브랜드 지지량(최근 4주 graph links 인용 연결 합)과
 * 주요 출처를 껐을 때 빠지는 양. 화면에서 순위 역전을 애니메이션한다.
 * 지지량 순위는 GenRank 공식 순위가 아니라 인용 연결 기준 추정치다.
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

/* ---------- 업종별 처방 카드 ---------- */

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
};

const PRESCRIPTION_AIS = ["ChatGPT", "네이버 AI 브리핑", "Gemini"];

/**
 * 처방 산출: 이번 주 citations의 AI별 인용(by_model)에서
 * 각 AI가 가장 많이 인용한 도메인을 공략 1순위로 뽑는다.
 * 빈틈은 인용 상위권인데 인용하는 AI가 2곳 이하인 도메인.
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
  return {
    key: cat.key,
    label: cat.label,
    rows,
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
