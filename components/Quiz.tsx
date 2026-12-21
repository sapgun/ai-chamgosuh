"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import type { QuizQuestion } from "@/lib/quiz";
import { gradeOf } from "@/lib/quiz";

export default function Quiz({ questions, week }: { questions: QuizQuestion[]; week: string }) {
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const done = step >= questions.length;
  const q = questions[step];

  const pick = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    if (i === q.answer) setScore((s) => s + 1);
  };

  const next = () => {
    setPicked(null);
    setStep((s) => s + 1);
  };

  const shareUrl = () =>
    `${window.location.origin}/quiz?score=${score}&total=${questions.length}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("링크를 복사하세요", shareUrl());
    }
  };

  const shareNative = async () => {
    const text = `AI 출처 퀴즈 ${score}/${questions.length}점, 등급 "${gradeOf(score, questions.length)}". AI는 어디서 베껴서 추천할까?`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "AI의 참고서 퀴즈", text, url: shareUrl() });
        return;
      } catch {}
    }
    copyLink();
  };

  const downloadCard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = 1080, H = 1350;
    canvas.width = W; canvas.height = H;
    ctx.fillStyle = "#faf6ee"; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#e3d9c6"; ctx.lineWidth = 4; ctx.strokeRect(48, 48, W - 96, H - 96);
    ctx.fillStyle = "#b91c1c"; ctx.font = "700 40px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("AI의 참고서 · 30초 출처 퀴즈", W / 2, 190);
    ctx.fillStyle = "#1c1917"; ctx.font = "900 260px serif";
    ctx.fillText(`${score}/${questions.length}`, W / 2, 560);
    ctx.font = "800 72px sans-serif";
    ctx.fillText(gradeOf(score, questions.length), W / 2, 720);
    ctx.fillStyle = "#57534e"; ctx.font = "500 42px sans-serif";
    ctx.fillText("AI는 어디서 베껴서 추천할까?", W / 2, 850);
    ctx.font = "500 36px sans-serif";
    ctx.fillText(`측정 주 ${week} · 출처: GenRank.com`, W / 2, 1180);
    const a = document.createElement("a");
    a.download = "ai-chamgosuh-quiz.png";
    a.href = canvas.toDataURL("image/png");
    a.click();
  };

  if (done) {
    return (
      <div className="score-hero">
        <div className="kicker" style={{ color: "var(--accent)", fontWeight: 700 }}>
          30초 출처 퀴즈 결과
        </div>
        <div className="score num">
          {score}
          <span style={{ fontSize: 36, color: "var(--ink-2)" }}>/{questions.length}</span>
        </div>
        <div className="grade">{gradeOf(score, questions.length)}</div>
        <p style={{ color: "var(--ink-2)" }}>
          AI 추천의 배후에는 참고서가 있습니다. 우리 업종은 누가 떠받치는지 확인해보세요.
        </p>
        <div className="share-row">
          <button className="btn" onClick={shareNative}>결과 공유하기</button>
          <button className="btn ghost" onClick={copyLink}>{copied ? "복사됐어요" : "링크 복사"}</button>
          <button className="btn ghost" onClick={downloadCard}>카드 이미지 저장</button>
        </div>
        <div className="share-row">
          <Link className="btn ghost" href="/explore">업종별 출처 보기</Link>
          <button
            className="btn ghost"
            onClick={() => { setStep(0); setScore(0); setPicked(null); }}
          >
            다시 풀기
          </button>
        </div>
        <canvas ref={canvasRef} style={{ display: "none" }} />
        <p className="source-note">측정 주 {week} · 출처: GenRank.com</p>
      </div>
    );
  }

  return (
    <div>
      <div className="hero" style={{ paddingTop: 36, paddingBottom: 0 }}>
        <div className="kicker">30초 출처 퀴즈 · {week} 주 데이터</div>
        <h1 style={{ fontSize: "clamp(26px,6vw,38px)" }}>AI는 어디서 베꼈을까?</h1>
      </div>
      <div className="quiz-progress">
        <div style={{ width: `${(step / questions.length) * 100}%` }} />
      </div>
      <p style={{ color: "var(--ink-2)", fontWeight: 700, margin: "0 0 8px" }}>
        {step + 1} / {questions.length}
      </p>
      <p className="quiz-q">{q.q}</p>
      <div className="quiz-opts">
        {q.options.map((opt, i) => (
          <button
            key={opt}
            className={`quiz-opt ${picked !== null && i === q.answer ? "correct" : ""} ${
              picked === i && i !== q.answer ? "wrong" : ""
            }`}
            onClick={() => pick(i)}
            disabled={picked !== null}
          >
            {opt}
          </button>
        ))}
      </div>
      {picked !== null && (
        <>
          <div className="quiz-why">
            <b>{picked === q.answer ? "정답입니다." : "아쉽네요."}</b> {q.why}
          </div>
          <div style={{ marginTop: 18 }}>
            <button className="btn" onClick={next}>
              {step + 1 === questions.length ? "결과 보기" : "다음 문제"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
