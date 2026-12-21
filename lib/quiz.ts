import { WEEK, categories, dietRows, fmt, pct, topDomains } from "@/lib/data";

export type QuizQuestion = {
  q: string;
  options: string[];
  answer: number;
  why: string;
};

function shuffled<T>(arr: T[], seed: number): T[] {
  const a = [...arr];
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) % 2147483648;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function make(q: string, correct: string, wrongs: string[], why: string, seed: number): QuizQuestion {
  const options = shuffled([correct, ...wrongs.slice(0, 3)], seed);
  return { q, options, answer: options.indexOf(correct), why };
}

export function quizQuestions(): QuizQuestion[] {
  const diet = dietRows();
  const domains = topDomains(10);
  const cats = categories();
  const naver = diet.find((d) => d.name === "네이버 AI 브리핑")!;
  const chatgpt = diet.find((d) => d.name === "ChatGPT")!;
  const gemini = diet.find((d) => d.name === "Gemini")!;
  const interior = cats.find((c) => c.key === "services-home-remodeling")!;
  const daangnIdx = domains.findIndex((d) => d.domain === "daangn.com");
  const seedBase = WEEK.replaceAll("-", "").split("").reduce((a, c) => a + c.charCodeAt(0), 0);

  const qs: QuizQuestion[] = [
    make(
      "네이버 AI 브리핑이 브랜드를 추천할 때 가장 많이 베끼는 출처는?",
      `${naver.topType} (${pct(naver.topShare)})`,
      diet.filter((d) => d !== naver).slice(0, 3).map((d) => `${d.topType} (${pct(d.topShare)})`),
      `네이버 AI 브리핑 답변의 ${pct(naver.topShare)}가 포털(네이버 블로그 등)을 인용했습니다. 측정 주 ${WEEK}, 출처: GenRank.com`,
      seedBase + 1
    ),
    make(
      "ChatGPT 답변 중 네이버 블로그 같은 포털을 인용한 비율은?",
      pct(chatgpt.shares.find((s) => s.type === "portal")?.share ?? 0),
      ["87%", "36%", "51%"],
      `ChatGPT는 포털 인용이 ${pct(chatgpt.shares.find((s) => s.type === "portal")?.share ?? 0)}뿐입니다. 같은 질문에도 AI마다 참고서가 다릅니다.`,
      seedBase + 2
    ),
    make(
      "6개 AI 전체에서 가장 많이 인용된 도메인은?",
      domains[0].domain,
      domains.slice(2, 5).map((d) => d.domain),
      `${domains[0].domain}이 이번 주 ${fmt(domains[0].responses)}회 인용돼 1위입니다. 출처: GenRank.com`,
      seedBase + 3
    ),
    make(
      "인테리어 업체를 추천할 때 AI가 가장 많이 인용한 출처는?",
      interior.domains[0]?.domain ?? "-",
      interior.domains.slice(2, 5).map((d) => d.domain),
      `인테리어 카테고리 1위 출처는 ${interior.domains[0]?.domain}(${fmt(interior.domains[0]?.responses ?? 0)}회)입니다. 브랜드 1위 오늘의집보다 출처가 먼저입니다.`,
      seedBase + 4
    ),
    make(
      "당근(daangn.com)은 AI 인용 출처 순위 몇 위일까요?",
      daangnIdx >= 0 ? `${daangnIdx + 1}위` : "10위 밖",
      ["1위", "3위", "20위 밖"],
      `daangn.com은 이번 주 ${fmt(domains[daangnIdx]?.responses ?? 0)}회 인용돼 ${daangnIdx + 1}위입니다. 동네 커뮤니티가 AI 추천의 참고서입니다.`,
      seedBase + 5
    ),
    make(
      "Gemini가 유독 많이 인용하는 출처 타입은?",
      `${gemini.topType} (${pct(gemini.topShare)})`,
      ["포털 (87%)", "언론 (64%)", "공공 (45%)"],
      `Gemini 답변의 ${pct(gemini.topShare)}가 소셜(유튜브·인스타그램 등)을 인용합니다. 출처: GenRank.com`,
      seedBase + 6
    ),
  ];
  return shuffled(qs, seedBase).slice(0, 5);
}

export function gradeOf(score: number, total: number): string {
  const r = total ? score / total : 0;
  if (r === 1) return "AI 참고서 박사";
  if (r >= 0.8) return "출처 탐정";
  if (r >= 0.6) return "AI 눈치 9단";
  if (r >= 0.4) return "베끼기 입문자";
  return "AI한테 속는 중";
}
