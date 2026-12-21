"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import type { QuizQuestion } from "@/lib/quiz";
import { gradeOf } from "@/lib/quiz";

export default function Quiz({ questions, week }: { questions: QuizQuestion[]; week: string }) {
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scoreCardRef = useRef<HTMLDivElement>(null);
  const done = step >= questions.length;
  const q = questions[step];

  // 결과 카드: 실물 성적표처럼 뒤집혀 등장하고, 포인터를 따라 4도 이내로 기운다.
  // 페이지 전체가 평면 신문이라 마지막 보상만 손에 잡히는 대비를 만든다.
  useEffect(() => {
    if (!done) return;
    const el = scoreCardRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      el,
      { rotationY: -88, autoAlpha: 0, transformPerspective: 900 },
      { rotationY: 0, autoAlpha: 1, duration: 0.75, ease: "back.out(1.3)" }
    );
  }, [done]);

  const tiltCard = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = scoreCardRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    gsap.to(el, {
      rotationY: px * 8,
      rotationX: py * -8,
      transformPerspective: 900,
      duration: 0.35,
      ease: "power2.out",
      overwrite: "auto",
    });
  };

  const untiltCard = () => {
    const el = scoreCardRef.current;
    if (!el) return;
    gsap.to(el, { rotationY: 0, rotationX: 0, duration: 0.6, ease: "elastic.out(1, 0.55)", overwrite: "auto" });
  };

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
    const text = `AI 출처 퀴즈 ${score}/${questions.length}점, 등급 "${gradeOf(score, questions.length)}". AI는 뭘 보고 우리 브랜드를 추천할까?`;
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
    ctx.fillText("AI는 뭘 보고 우리 브랜드를 추천할까?", W / 2, 850);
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
        <div
          className="score-card"
          ref={scoreCardRef}
          onPointerMove={tiltCard}
          onPointerLeave={untiltCard}
        >
          <div className="score-card-head">
            <span>30초 출처 퀴즈 성적표</span>
            <span className="num">{week} 주</span>
          </div>
          <div className="score num">
            {score}
            <span className="total">/{questions.length}</span>
          </div>
          <div className="grade">{gradeOf(score, questions.length)}</div>
          <p className="score-note">
            AI 추천 뒤에는 참고서가 있습니다. 우리 업종 순위를 만든 출처를 확인해보세요.
          </p>
        </div>
        <div className="share-row">
          <button className="btn" onClick={shareNative}>결과 공유하기</button>
          <a
            className="btn ghost"
            href={`https://x.com/intent/post?text=${encodeURIComponent(
              `AI 출처 퀴즈 ${score}/${questions.length}점, 등급 "${gradeOf(score, questions.length)}". AI는 뭘 보고 우리 브랜드를 추천할까?`
            )}&url=${encodeURIComponent(
              `https://ai-chamgosuh.vercel.app/quiz?score=${score}&total=${questions.length}`
            )}`}
            target="_blank"
            rel="noreferrer"
          >
            X에 공유
          </a>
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
      <div className="hero hero-sub" style={{ paddingBottom: 0 }}>
        <h1>AI는 어디서 베꼈을까?</h1>
        <p className="takeaway" style={{ marginTop: 16 }}>
          <span className="tk">핵심</span>
          30초면 AI가 뭘 보고 추천하는지 감이 잡힙니다. 결과 성적표는 카드로 공유할 수 있습니다.
        </p>
      </div>
      <div className="quiz-progress">
        <div style={{ transform: `scaleX(${step / questions.length})` }} />
      </div>
      <p className="quiz-step num">
        {step + 1} / {questions.length} · {week} 주 데이터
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
            <span className="opt-key" aria-hidden="true">{"ABCD"[i]}</span>
            <span>{opt}</span>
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
