import type { Metadata } from "next";
import Quiz from "@/components/Quiz";
import { WEEK } from "@/lib/data";
import { gradeOf, quizQuestions } from "@/lib/quiz";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ score?: string; total?: string }>;
}): Promise<Metadata> {
  const { score, total } = await searchParams;
  if (score !== undefined) {
    const s = Number(score) || 0;
    const t = Number(total) || 5;
    const grade = gradeOf(s, t);
    return {
      title: `AI 출처 퀴즈 ${s}/${t}점 · ${grade} — AI의 참고서`,
      description: "AI는 뭘 보고 우리 브랜드를 추천할까? 30초 퀴즈로 확인해보세요. 출처: GenRank.com",
      openGraph: {
        title: `AI 출처 퀴즈 ${s}/${t}점 · ${grade}`,
        description: "AI는 뭘 보고 우리 브랜드를 추천할까? 출처: GenRank.com",
        images: [`/api/og?score=${s}&total=${t}`],
      },
    };
  }
  return {
    title: "30초 출처 퀴즈 — AI의 참고서",
    description: "AI가 브랜드를 추천할 때 뭘 보고 추천하는지 맞혀보세요. 출처: GenRank.com",
  };
}

export default function QuizPage() {
  return <Quiz questions={quizQuestions()} week={WEEK} />;
}
