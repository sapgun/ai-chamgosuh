"use client";

import { useLayoutEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * 홈 모션: 히어로 진입 타임라인 + 숫자 카운트업 + 섹션 스크롤 진입.
 * 절제가 원칙이다. 이동은 14px 이내, 한 번만 재생, 모션 축소 설정에서는 전부 끈다.
 * 요소는 기본 상태가 보이는 상태라 JS가 없어도 레이아웃 이동이 없다.
 */
export default function Motion() {
  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // 히어로: 메타 행 → 제목 → 리드/CTA → 숫자 표 순서로 짧게
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from(".hero-meta-row", { autoAlpha: 0, y: 8, duration: 0.45 })
        .from(".hero h1", { autoAlpha: 0, y: 18, duration: 0.65 }, "-=0.25")
        .from(".hero-side", { autoAlpha: 0, y: 14, duration: 0.55 }, "-=0.4")
        .from(".takeaway-index", { autoAlpha: 0, y: 12, duration: 0.5 }, "-=0.3")
        .from(".ti-item", { autoAlpha: 0, y: 10, duration: 0.45, stagger: 0.07 }, "-=0.35")
        .from(".stat", { autoAlpha: 0, y: 12, duration: 0.5, stagger: 0.08 }, "-=0.3");

      // 숫자 카운트업: data-count가 있는 값만, 자리수는 콤마 유지
      document.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
        const target = Number(el.dataset.count);
        if (!Number.isFinite(target)) return;
        const obj = { v: 0 };
        gsap.to(obj, {
          v: target,
          duration: 1.1,
          delay: 0.35,
          ease: "power2.out",
          onUpdate: () => {
            el.textContent = Math.round(obj.v).toLocaleString("ko-KR");
          },
        });
      });

      // 섹션 진입: 한 번만, 살짝 떠오르며
      gsap.utils.toArray<HTMLElement>("section.block, .reversal").forEach((sec) => {
        gsap.from(sec, {
          autoAlpha: 0,
          y: 16,
          duration: 0.6,
          ease: "power2.out",
          scrollTrigger: { trigger: sec, start: "top 88%", once: true },
        });
      });
    });

    return () => mm.revert();
  }, []);

  return null;
}
