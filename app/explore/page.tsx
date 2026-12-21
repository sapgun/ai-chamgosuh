import Explore from "@/components/Explore";
import PrescriptionCard from "@/components/Prescription";
import { WEEK, categories, prescriptions } from "@/lib/data";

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
      <Explore cats={cats} initialKey={initial} week={WEEK} />
      <section className="block">
        <h2>이 업종 처방전</h2>
        <p className="takeaway">
          <span className="tk">얻는 것</span>
          AI별로 어디에 올려야 추천에 닿는지, 빈틈 출처까지 1장으로 가져갑니다.
        </p>
        <p className="sub">AI별 공략 1순위 출처와 빈틈 출처를 1장 카드로 뽑았습니다.</p>
        <PrescriptionCard items={prescriptions()} week={WEEK} initialKey={initial} />
      </section>
    </>
  );
}
