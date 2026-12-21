import { ImageResponse } from "next/og";
import { gradeOf } from "@/lib/quiz";
import { WEEK } from "@/lib/data";

export const runtime = "edge";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const score = Math.max(0, Math.min(10, Number(searchParams.get("score")) || 0));
  const total = Math.max(1, Math.min(10, Number(searchParams.get("total")) || 5));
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
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ color: "#b91c1c", fontSize: 34, fontWeight: 700 }}>
          AI의 참고서 · 30초 출처 퀴즈
        </div>
        <div style={{ fontSize: 190, fontWeight: 900, marginTop: 24 }}>
          {score}/{total}
        </div>
        <div style={{ fontSize: 56, fontWeight: 800 }}>{gradeOf(score, total)}</div>
        <div style={{ fontSize: 34, color: "#57534e", marginTop: 28 }}>
          AI는 어디서 베껴서 추천할까?
        </div>
        <div style={{ fontSize: 28, color: "#57534e", marginTop: 64 }}>
          측정 주 {WEEK} · 출처: GenRank.com
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
