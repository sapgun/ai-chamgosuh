import { atlasData, trackingState } from "@/lib/atlas";

/** 데이터 지형도 집계 JSON 다운로드 (주간 스냅샷에서 정적 생성) */
export const dynamic = "force-static";

export function GET() {
  const atlas = atlasData();
  const body = {
    title: "AI의 참고서 데이터 지형도 집계",
    source: "GenRank.com",
    week_start: atlas.week,
    tracking: trackingState(),
    note: "AI 6곳 답변 전수 집계의 요약입니다. 지표 정의와 계산식은 /paper 방법론 페이퍼를 보세요.",
    totals: {
      total_answers: atlas.totalAnswers,
      cited_answers: atlas.citedAnswers,
      cited_rate: atlas.citedRate,
      ai_count: atlas.aiCount,
      category_count: atlas.categoryCount,
      domain_pool: atlas.domainPool,
      brand_pool: atlas.brandPool,
      category_link_total_recent_4w: atlas.linkTotal,
      top50_domain_responses: atlas.top50Responses,
      top1_share_of_top50: atlas.top1ShareOfTop50,
      top3_share_of_top50: atlas.top3ShareOfTop50,
      top10_share_of_top50: atlas.top10ShareOfTop50,
    },
    ais: atlas.ais,
    source_types: atlas.typeTotals,
    categories: atlas.cats,
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="ai-chamgosuh-atlas-${atlas.week}.json"`,
    },
  });
}
