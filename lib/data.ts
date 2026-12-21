import snapshot from "@/data/snapshot-2026-12-20.json";

export const WEEK = snapshot.week_start;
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

export const TYPE_COLORS: Record<string, string> = {
  portal: "#03c75a",
  social: "#e1306c",
  community: "#f59e0b",
  directory: "#2563eb",
  shopping: "#7c3aed",
  media: "#0f766e",
  reference: "#64748b",
  public: "#0891b2",
  other: "#a8a29e",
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
