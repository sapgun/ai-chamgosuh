import { NextResponse } from "next/server";
import snapshot from "@/data/snapshot-2026-12-20.json";

/**
 * 실시간 갱신 시도 엔드포인트.
 * GENRANK_API_KEY(서버 전용 환경변수)가 있으면 GenRank.com API를 직접 호출해
 * 최신 측정 주를 확인하고, 없거나 실패하면 번들 스냅샷 정보를 돌려준다.
 * 키는 서버에서만 읽으며 응답에 포함하지 않는다.
 */
export async function GET() {
  const key = process.env.GENRANK_API_KEY;
  if (!key) {
    return NextResponse.json({
      mode: "snapshot",
      week_start: snapshot.week_start,
      collected_at: snapshot.collected_at,
      note: "GENRANK_API_KEY가 없어 주간 스냅샷으로 서비스 중입니다.",
    });
  }
  try {
    const res = await fetch("https://www.genrank.com/api/v2/sources?language=ko", {
      headers: { Authorization: `Bearer ${key}` },
      next: { revalidate: 3600 },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return NextResponse.json({
      mode: "live",
      week_start: data.week_start,
      snapshot_week: snapshot.week_start,
      up_to_date: data.week_start === snapshot.week_start,
    });
  } catch {
    return NextResponse.json({
      mode: "snapshot",
      week_start: snapshot.week_start,
      collected_at: snapshot.collected_at,
      note: "실시간 호출에 실패해 주간 스냅샷으로 폴백했습니다.",
    });
  }
}
