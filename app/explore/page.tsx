import type { Metadata } from "next";
import Explore from "@/components/Explore";
import PrescriptionCard from "@/components/Prescription";
import Motion from "@/components/Motion";
import { WEEK, categories, categoryIntels, prescriptions } from "@/lib/data";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string }>;
}): Promise<Metadata> {
  const { cat } = await searchParams;
  const cats = categories();
  const item = cats.find((c) => c.key === cat) ?? cats[0];
  const intel = categoryIntels().find((i) => i.key === item.key);
  const title = `${item.label} 인텔리전스 — AI의 참고서`;
  const description = intel?.memo[0]
    ? `${intel.memo[0]} 측정 주 ${WEEK} · 출처: GenRank.com`
    : `${item.label}에서 AI가 인용하는 출처와 브랜드 연결을 봅니다. 측정 주 ${WEEK} · 출처: GenRank.com`;
  const og = `/api/og?type=intel&cat=${item.key}`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: [{ url: og, width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image", title, description, images: [og] },
  };
}

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string }>;
}) {
  const { cat } = await searchParams;
  const cats = categories();
  const initial = cats.some((c) => c.key === cat) ? (cat as string) : cats[0].key;
  return (
    <>
      <Motion />
      <Explore cats={cats} intels={categoryIntels()} initialKey={initial} week={WEEK} />
      <section className="block">
        <h2>이 업종 공략 노트</h2>
        <p className="takeaway">
          <span className="tk">핵심</span>
          AI별로 어디에 올려야 추천에 닿는지, 미진입 핵심 출처까지 1장으로 가져갑니다.
        </p>
        <p className="sub">AI별 공략 1순위 출처와 미진입 핵심 출처를 1장 카드로 뽑았습니다.</p>
        <PrescriptionCard items={prescriptions()} week={WEEK} initialKey={initial} />
      </section>
    </>
  );
}
