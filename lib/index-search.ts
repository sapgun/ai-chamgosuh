/**
 * 참고서 색인: 도메인·브랜드가 AI 인용 출처로 등재됐는지 찾는 조회 구조.
 * 데이터는 서버(lib/data.ts indexData)가 스냅샷에서 만들어 props로 넘기고,
 * 매칭 규칙은 이 파일 한곳에 둔다. 방법론 페이퍼(/paper)에 규칙을 공개한다.
 */

export type IndexDomainHit = {
  catKey: string;
  catLabel: string;
  responses: number;
  questions: number;
  models: number;
  byModel: { name: string; responses: number; answers: number }[];
};

export type IndexDomain = {
  domain: string;
  typeLabel: string;
  /** 10개 업종 citations 합산 인용 횟수 (이번 주) */
  catResponses: number;
  /** 전체 출처 지형(/sources) 인용 횟수. 상위 50곳 밖이면 null */
  overallResponses: number | null;
  overallQuestions: number | null;
  hits: IndexDomainHit[];
  /** 최근 4주 graph links에서 이 출처와 연결된 브랜드 상위 */
  linkedBrands: { catLabel: string; name: string; answers: number }[];
};

export type IndexBrand = {
  name: string;
  catKey: string;
  catLabel: string;
  /** GenRank 공식 순위 (업종 내) */
  rank: number;
  /** 최근 4주 인용 연결 합 (인용 출처 수 추정치) */
  support: number;
  topSources: { domain: string; answers: number }[];
  /** matrix에 있으면 AI별 언급 횟수 (최근 4주) */
  mentions: { ai: string; mentions: number; trials: number }[] | null;
};

export type IndexCategory = {
  key: string;
  label: string;
  answersPerAi: number;
  topDomains: { domain: string; responses: number; models: number }[];
};

export type IndexData = {
  week: string;
  domains: IndexDomain[];
  brands: IndexBrand[];
  categories: IndexCategory[];
  /** 색인 수록 범위 표기용 */
  domainCount: number;
  brandCount: number;
};

/** 입력 정규화: URL이면 호스트만, www. 접두사는 떼고 소문자로. */
export function normalizeQuery(raw: string): string {
  let q = raw.trim().toLowerCase();
  q = q.replace(/^https?:\/\//, "").replace(/^\/\//, "");
  q = q.split(/[/?#]/)[0];
  q = q.replace(/:\d+$/, "");
  q = q.replace(/^www\./, "");
  return q.trim();
}

const normName = (s: string) => s.toLowerCase().replace(/[\s·\-_]/g, "");

export type IndexResult =
  | { kind: "domain"; query: string; entry: IndexDomain; related: IndexDomain[] }
  | { kind: "brand"; query: string; entry: IndexBrand; others: IndexBrand[] }
  | { kind: "suggestions"; query: string; domains: IndexDomain[]; brands: IndexBrand[] }
  | { kind: "not-listed"; query: string; looksLikeDomain: boolean };

/**
 * 색인 매칭 규칙
 * 1) 점(.)을 포함하고 공백이 없으면 도메인으로 본다. 정확히 일치하면 등재.
 *    상위 도메인 입력(예: naver.com)이면 하위 도메인 등재 항목을 모아 보여준다.
 * 2) 그 외에는 브랜드명으로 본다. 공백·기호를 지운 이름이 정확히 일치하면 등재.
 * 3) 정확히 일치하지 않으면 부분 일치 후보를 제시하고, 후보도 없으면 미등재.
 */
export function searchIndex(data: IndexData, raw: string): IndexResult {
  const query = normalizeQuery(raw);
  if (!query) return { kind: "not-listed", query, looksLikeDomain: false };
  const looksLikeDomain = query.includes(".") && !/\s/.test(raw.trim());

  if (looksLikeDomain) {
    const exact = data.domains.find((d) => d.domain === query);
    if (exact) {
      const related = data.domains
        .filter((d) => d.domain !== query && d.domain.endsWith(`.${query}`))
        .sort((a, b) => b.catResponses - a.catResponses)
        .slice(0, 6);
      return { kind: "domain", query, entry: exact, related };
    }
    const subs = data.domains
      .filter((d) => d.domain.endsWith(`.${query}`))
      .sort((a, b) => b.catResponses - a.catResponses);
    if (subs.length > 0) {
      return { kind: "domain", query, entry: subs[0], related: subs.slice(1, 7) };
    }
  }

  const nq = normName(raw.trim());
  const exactBrands = data.brands.filter((b) => normName(b.name) === nq);
  if (exactBrands.length > 0 && !looksLikeDomain) {
    const sorted = [...exactBrands].sort((a, b) => a.rank - b.rank);
    return { kind: "brand", query: raw.trim(), entry: sorted[0], others: sorted.slice(1, 5) };
  }

  const domainHits = data.domains
    .filter((d) => d.domain.includes(query))
    .sort((a, b) => b.catResponses - a.catResponses)
    .slice(0, 6);
  const brandHits = data.brands
    .filter((b) => normName(b.name).includes(nq) && nq.length >= 2)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 6);
  if (domainHits.length > 0 || brandHits.length > 0) {
    return { kind: "suggestions", query: raw.trim(), domains: domainHits, brands: brandHits };
  }
  return { kind: "not-listed", query: raw.trim(), looksLikeDomain };
}

/** 결과 한 줄 요약. 공유 문구·OG·메타데이터에서 재사용한다. */
export function indexHeadline(data: IndexData, raw: string): string {
  const r = searchIndex(data, raw);
  switch (r.kind) {
    case "domain": {
      const e = r.entry;
      const cats = e.hits.map((h) => h.catLabel).join(", ");
      return `${e.domain}, AI의 참고서에 등재됐습니다. 이번 주 ${cats} 업종에서 총 ${e.catResponses}회 인용됐습니다.`;
    }
    case "brand": {
      const e = r.entry;
      return `${e.name}, ${e.catLabel} 업종 GenRank 순위 ${e.rank}위. 최근 4주 인용 연결 ${e.support}건이 이 브랜드와 연결돼 있습니다.`;
    }
    case "suggestions":
      return `"${r.query}"와 가까운 색인 항목이 있습니다. AI의 참고서에서 찾아보세요.`;
    default:
      return `"${r.query}", 현재 AI의 참고서 밖에 있습니다. 10개 업종 상위 인용 출처에 등재되지 않았습니다.`;
  }
}
