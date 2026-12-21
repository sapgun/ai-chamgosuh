import type { Metadata } from "next";
import Link from "next/link";
import { WEEK, prescriptions } from "@/lib/data";
import PrescriptionCard from "@/components/Prescription";
import Motion from "@/components/Motion";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string }>;
}): Promise<Metadata> {
  const { cat } = await searchParams;
  const items = prescriptions();
  const item = items.find((i) => i.key === cat) ?? items[0];
  const title = `${item.label} AI 출처 공략 노트 — AI의 참고서`;
  const description = `${item.label}에서 ChatGPT·네이버 AI·Gemini가 실제로 인용하는 출처와 공략 1순위를 정리했습니다. 측정 주 ${WEEK} · 출처: GenRank.com`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: [{ url: `/api/og?type=prescription&cat=${item.key}`, width: 1200, height: 630 }],
    },
  };
}

export default async function PrescriptionPage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string }>;
}) {
  const { cat } = await searchParams;
  const items = prescriptions();
  const item = items.find((i) => i.key === cat) ?? items[0];
  return (
    <>
      <Motion />
      <div className="hero hero-sub">
        <h1>
          {item.label}, 어디에 올려야
          <br />
          AI가 추천하나
        </h1>
        <p className="lede">
          업종마다 AI가 참고하는 출처가 다릅니다. 이번 주 실제 인용 데이터로 AI별 공략 1순위와
          미진입 핵심 출처를 뽑았습니다.
        </p>
        <p className="takeaway" style={{ marginTop: 18 }}>
          <span className="tk">핵심</span>
          이 업종에서 AI별로 어디에 올려야 추천에 닿는지, 미진입 핵심 출처까지 1장으로 가져갑니다.
        </p>
      </div>
      <PrescriptionCard items={items} week={WEEK} initialKey={item.key} />
      <section className="block">
        <h2>출처를 끄면 순위가 어떻게 흔들리나</h2>
        <p className="sub">홈에서 순위 역전 시뮬레이션을 직접 눌러볼 수 있습니다.</p>
        <Link className="btn" href="/">
          역전 시뮬레이션 보기
        </Link>
      </section>
    </>
  );
}
