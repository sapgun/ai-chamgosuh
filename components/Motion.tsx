"use client";

import { useLayoutEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * 모션 마감: 히어로 진입 + 숫자 카운트업 + 섹션 머리 stagger +
 * 그림이 그려지는 등장(도넛·벤·게이지·와플·연결선·지도 핀).
 * 절제가 원칙이다. 이동은 14px 이내, 한 번만 재생, 모션 축소 설정에서는 전부 끈다.
 * 요소는 기본 상태가 보이는 상태라 JS가 없어도 레이아웃 이동이 없다.
 * 리듬 통일: 진입 0.45~0.65초 power2/3.out, stagger 0.07초, 그리기 0.7~0.8초.
 */
export default function Motion() {
  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const once = (trigger: Element, start = "top 86%") => ({
        trigger,
        start,
        once: true,
      });

      // 히어로: 메타 행 → 제목 → 리드/CTA → 목차 → 숫자 표 순서로 짧게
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

      // 섹션 머리: 인덱스·제목·takeaway·설명이 순서대로 살짝 떠오른다
      gsap.utils.toArray<HTMLElement>("section.block, .reversal").forEach((sec) => {
        const head = sec.querySelectorAll(
          ":scope > h2, :scope > .sec-index, :scope > .reversal-hook, :scope > .takeaway, :scope > .sub"
        );
        if (head.length) {
          gsap.from(head, {
            autoAlpha: 0,
            y: 12,
            duration: 0.5,
            ease: "power2.out",
            stagger: 0.07,
            scrollTrigger: once(sec, "top 88%"),
          });
        }
      });

      // 카드·목록 행 stagger 진입
      [".cat-card", ".region-card", ".diet-waffle"].forEach((sel) => {
        const items = gsap.utils.toArray<HTMLElement>(sel);
        if (!items.length) return;
        gsap.from(items, {
          autoAlpha: 0,
          y: 12,
          duration: 0.5,
          ease: "power2.out",
          stagger: 0.06,
          scrollTrigger: once(items[0].parentElement ?? items[0]),
        });
      });

      // 편집국 메모: 지표 3개가 순서대로, 그림은 그려지듯 등장
      gsap.utils.toArray<HTMLElement>(".intel-memo").forEach((memo) => {
        gsap.from(memo.querySelectorAll(".intel-metric"), {
          autoAlpha: 0,
          y: 14,
          duration: 0.55,
          ease: "power2.out",
          stagger: 0.09,
          scrollTrigger: once(memo),
        });
      });
      gsap.utils.toArray<SVGSVGElement>(".intel-donut").forEach((el) => {
        gsap.from(el, {
          autoAlpha: 0,
          scale: 0.9,
          rotate: -8,
          duration: 0.7,
          ease: "power2.out",
          scrollTrigger: once(el),
        });
      });
      gsap.utils.toArray<SVGSVGElement>(".intel-venn").forEach((el) => {
        gsap.from(el, {
          autoAlpha: 0,
          scale: 0.94,
          duration: 0.7,
          ease: "power2.out",
          scrollTrigger: once(el),
        });
      });

      // 막대·게이지: 왼쪽에서 차오른다
      gsap.utils
        .toArray<HTMLElement>(".gauge-fill, .vuln-list .vbar > span, .domain-bar > span")
        .forEach((el) => {
          gsap.from(el, {
            scaleX: 0,
            duration: 0.8,
            ease: "power2.out",
            scrollTrigger: once(el),
          });
        });
      gsap.utils.toArray<HTMLElement>(".stack").forEach((stack) => {
        gsap.from(stack.querySelectorAll(".stack-seg"), {
          scaleX: 0,
          duration: 0.55,
          ease: "power2.out",
          stagger: 0.05,
          scrollTrigger: once(stack),
        });
      });

      // 와플: 점이 왼쪽 위부터 차례로 찍힌다
      gsap.utils.toArray<SVGSVGElement>(".waffle").forEach((el) => {
        gsap.from(el.querySelectorAll("circle"), {
          scale: 0,
          autoAlpha: 0,
          duration: 0.25,
          ease: "back.out(2)",
          stagger: 0.004,
          scrollTrigger: once(el),
        });
      });

      // 지도 핀: 번호 순서대로 살짝 튀며 앉는다
      const map = document.querySelector(".region-map");
      if (map) {
        gsap.from(map.querySelectorAll(".map-pin-g"), {
          autoAlpha: 0,
          y: 8,
          scale: 0.92,
          duration: 0.45,
          ease: "back.out(1.7)",
          stagger: 0.09,
          scrollTrigger: once(map),
        });
      }

      // 연결 다이어그램: 선이 출처에서 브랜드로 그어진다
      const diagram = document.querySelector(".link-diagram");
      if (diagram) {
        const lines = gsap.utils.toArray<SVGPathElement>(".link-line");
        lines.forEach((line) => {
          const len = line.getTotalLength();
          line.style.strokeDasharray = `${len}`;
          line.style.strokeDashoffset = `${len}`;
        });
        gsap.to(lines, {
          strokeDashoffset: 0,
          duration: 0.7,
          ease: "power2.out",
          stagger: 0.03,
          scrollTrigger: once(diagram),
          onComplete: () => {
            lines.forEach((line) => {
              line.style.strokeDasharray = "";
              line.style.strokeDashoffset = "";
            });
          },
        });
      }
    });

    return () => mm.revert();
  }, []);

  return null;
}
