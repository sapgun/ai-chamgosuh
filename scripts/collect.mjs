#!/usr/bin/env node
/**
 * AI의 참고서 — GenRank.com 주간 스냅샷 수집기
 *
 * GenRank.com API (https://www.genrank.com/data/api) 를 호출해
 * 전체 출처 지형(/sources)과 카테고리 패널 10개의
 * citations / graph / matrix / rankings 를 한 파일로 모은다.
 *
 * 사용법:
 *   GENRANK_API_KEY=grk_... node scripts/collect.mjs
 *   node scripts/collect.mjs --via-helper   # 로컬 Secure Vault 헬퍼 경유 (키를 다루지 않음)
 *
 * 키는 환경변수로만 읽는다. 코드·파일·로그에 키를 남기지 않는다.
 * 호출 수: 1 + 10*4 = 41건 (한도 분당 30 / 하루 1,000 / 한 달 10,000 안쪽).
 * 결과: data/snapshot-<week_start>.json
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const BASE = "https://www.genrank.com/api/v2";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const HELPER =
  process.env.GENRANK_HELPER ||
  join(process.env.HOME, "workspace/custom-connectors/custom.genrank/bin/genrank_get.py");

/** 카테고리 패널: 대중 관심 + 지역 질문이 있는 업종 우선 */
export const PANEL = [
  { key: "services-home-remodeling", label: "인테리어" },
  { key: "services-restaurant-brands", label: "외식 프랜차이즈" },
  { key: "places-cafes", label: "카페" },
  { key: "services-health-dental", label: "치과" },
  { key: "services-realestate", label: "부동산" },
  { key: "software-ecommerce", label: "이커머스" },
  { key: "digital-crypto", label: "암호화폐" },
  { key: "places-healthcare", label: "병원" },
  { key: "products-food-beer", label: "맥주" },
  { key: "services-pets-vets", label: "동물병원" },
];

let calls = 0;
const viaHelper = process.argv.includes("--via-helper");

async function get(path, attempt = 0) {
  calls += 1;
  try {
    return await getOnce(path);
  } catch (e) {
    const msg = String(e.message || e);
    if ((msg.includes("429") || msg.includes("Too Many")) && attempt < 4) {
      const wait = 20000 * (attempt + 1);
      console.log(`한도 대기 ${wait / 1000}초 후 재시도: ${path}`);
      await sleep(wait);
      return get(path, attempt + 1);
    }
    throw e;
  }
}

async function getOnce(path) {
  calls += 1;
  if (viaHelper) {
    const tmp = join(ROOT, "data", ".tmp-response.json");
    execFileSync("python3", [HELPER, path, tmp], { stdio: ["ignore", "ignore", "inherit"] });
    const { readFileSync, unlinkSync } = await import("node:fs");
    const data = JSON.parse(readFileSync(tmp, "utf8"));
    unlinkSync(tmp);
    return data;
  }
  const key = process.env.GENRANK_API_KEY;
  if (!key) {
    console.error("GENRANK_API_KEY 환경변수가 필요합니다. 키 발급: https://www.genrank.com/api-key");
    process.exit(1);
  }
  const res = await fetch(BASE + path, {
    headers: { Authorization: `Bearer ${key}` },
  });
  if (!res.ok) throw new Error(`${path} -> HTTP ${res.status}`);
  return res.json();
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  mkdirSync(join(ROOT, "data"), { recursive: true });
  const sources = await get("/sources?language=ko");
  const week = sources.week_start;
  console.log(`측정 주 ${week}, 전체 출처 수집 완료`);

  const categories = [];
  for (const { key, label } of PANEL) {
    const citations = await get(`/categories/${key}/citations?language=ko&limit=30&urls=3`);
    await sleep(2200);
    const graph = await get(`/categories/${key}/graph?language=ko&domains=20&nodes=50`);
    await sleep(2200);
    const matrix = await get(`/categories/${key}/matrix?language=ko&limit=15`);
    await sleep(2200);
    const rankings = await get(`/categories/${key}/rankings?language=ko&limit=20`);
    await sleep(2200);
    categories.push({ key, label, citations, graph, matrix, rankings });
    console.log(
      `${label} (${key}): 인용 도메인 ${citations.domains?.length ?? 0}, ` +
        `출처-브랜드 연결 ${graph.sources?.links?.length ?? 0}, 순위 ${rankings.rankings?.length ?? 0}`
    );
  }

  const snapshot = {
    collected_at: new Date().toISOString(),
    week_start: week,
    source: "GenRank.com",
    api_calls: calls,
    sources,
    categories,
  };
  const out = join(ROOT, "data", `snapshot-${week}.json`);
  writeFileSync(out, JSON.stringify(snapshot));
  console.log(`완료: ${out} (API 호출 ${calls}건)`);
}

main().catch((e) => {
  console.error("수집 실패:", e.message);
  process.exit(1);
});
