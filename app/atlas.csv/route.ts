import { atlasData } from "@/lib/atlas";

/** 데이터 지형도 집계 CSV 다운로드 (업종별 표, 주간 스냅샷에서 정적 생성) */
export const dynamic = "force-static";

const esc = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function GET() {
  const atlas = atlasData();
  const lines: string[] = [];
  lines.push(`# AI의 참고서 데이터 지형도 집계, 측정 주 ${atlas.week}, 출처 GenRank.com`);
  lines.push(
    `# AI ${atlas.aiCount}곳 답변 ${atlas.totalAnswers}건, 출처 인용 답변 ${atlas.citedAnswers}건, 업종 ${atlas.categoryCount}개`
  );
  lines.push(
    [
      "업종",
      "업종키",
      "AI 1곳당 답변 수",
      "업종 표본 답변 수(6곳 합산)",
      "인용 도메인 수",
      "브랜드 수",
      "출처-브랜드 연결 수(최근 4주)",
      "1위 출처",
      "출처 집중도(상위 3곳 점유율)",
      "AI 간 공통 출처율 평균",
      "단독 인용 도메인 수",
    ].join(",")
  );
  for (const c of atlas.cats) {
    lines.push(
      [
        c.label,
        c.key,
        c.answersPerAi,
        c.sampleAnswers,
        c.domainCount,
        c.brandCount,
        c.linkCount,
        c.topDomain,
        c.concentrationTop3.toFixed(4),
        c.agreementAvg.toFixed(4),
        c.soloCount,
      ]
        .map(esc)
        .join(",")
    );
  }
  lines.push("");
  lines.push(["AI", "답변 수", "출처 인용률", "포털 인용 비율", "주로 인용하는 타입", "그 비율"].join(","));
  for (const a of atlas.ais) {
    lines.push(
      [a.name, a.answers, a.citedRate.toFixed(4), a.portalShare.toFixed(4), a.topType, a.topShare.toFixed(4)]
        .map(esc)
        .join(",")
    );
  }
  return new Response("﻿" + lines.join("\n") + "\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ai-chamgosuh-atlas-${atlas.week}.csv"`,
    },
  });
}
