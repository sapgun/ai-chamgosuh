import Explore from "@/components/Explore";
import { WEEK, categories } from "@/lib/data";

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string }>;
}) {
  const { cat } = await searchParams;
  const cats = categories();
  const initial = cats.some((c) => c.key === cat) ? (cat as string) : cats[0].key;
  return <Explore cats={cats} initialKey={initial} week={WEEK} />;
}
