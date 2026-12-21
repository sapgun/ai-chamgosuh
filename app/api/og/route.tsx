import { ImageResponse } from "next/og";
import { gradeOf } from "@/lib/quiz";
import { WEEK, prescriptions } from "@/lib/data";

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
  if (searchParams.get("type") === "prescription") {
    return prescriptionCard(searchParams.get("cat"));
  }
  const score = Math.max(0, Math.min(10, Number(searchParams.get("score")) || 0));
  const total = Math.max(1, Math.min(10, Number(searchParams.get("total")) || 5));
  const grade = gradeOf(score, total);
  const text = `AI의 참고서 30초 출처 퀴즈 ${score}/${total} ${grade} AI는 어디서 베껴서 추천할까? 측정 주 ${WEEK} 출처: GenRank.com`;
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
          AI는 어디서 베껴서 추천할까?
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
      ? [{ label: "빈틈 출처", domain: item.gap.domain, note: item.gap.note }]
      : []),
  ];
  const text =
    `AI의 참고서 ${item.label} AI 출처 처방전 측정 주 ${WEEK} 출처: GenRank.com ` +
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
          padding: "56px 72px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <div style={{ display: "flex", fontSize: 52, fontWeight: 900 }}>
            {item.label} AI 출처 처방전
          </div>
          <div style={{ display: "flex", color: "#b91c1c", fontSize: 30, fontWeight: 700 }}>
            AI의 참고서
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 36, gap: 22 }}>
          {lines.map((l) => (
            <div
              key={l.label}
              style={{
                display: "flex",
                flexDirection: "column",
                background: "#fffdf8",
                border: "2px solid #e3d9c6",
                borderRadius: 18,
                padding: "18px 28px",
              }}
            >
              <div style={{ display: "flex", gap: 20, alignItems: "baseline" }}>
                <span style={{ display: "flex", color: "#b91c1c", fontSize: 28, fontWeight: 700 }}>
                  {l.label}
                </span>
                <span style={{ display: "flex", fontSize: 40, fontWeight: 900 }}>{l.domain}</span>
              </div>
              <div style={{ display: "flex", color: "#57534e", fontSize: 25, marginTop: 4 }}>
                {l.note}
              </div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", color: "#57534e", fontSize: 27, marginTop: 36 }}>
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
